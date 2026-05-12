import { Controller, Get, ParseIntPipe, Query, Req, Res } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Response } from 'express';
import type { RequestWithAuth } from '../auth-access/request-with-auth';
import { Roles } from '../auth-access/roles.decorator';
import { WORKSHOP_OPS_READ_ROLES } from './workshop-ops.roles';
import { WorkshopOpsService } from './workshop-ops.service';

function ndjsonStreamIntervalMs(config: ConfigService): number {
  const raw = config.get<string>('ARMS_NDJSON_STREAM_INTERVAL_MS', '15000');
  const n = Number.parseInt(String(raw).trim(), 10);
  if (!Number.isFinite(n)) return 15000;
  return Math.min(Math.max(n, 1000), 300_000);
}

@Controller({ path: 'workshop-ops', version: '1' })
export class WorkshopOpsController {
  constructor(
    private readonly workshopOpsService: WorkshopOpsService,
    private readonly configService: ConfigService,
  ) {}

  @Get('dashboard')
  @Roles(...WORKSHOP_OPS_READ_ROLES)
  dashboard(
    @Req() req: RequestWithAuth,
    @Query('branchId', new ParseIntPipe({ optional: true })) branchId?: number,
    @Query('limit', new ParseIntPipe({ optional: true })) limit?: number,
  ) {
    return this.workshopOpsService.getDashboard({
      branchId,
      auth: req.authContext!,
      sampleLimit: limit,
    });
  }

  @Get('directory')
  @Roles(...WORKSHOP_OPS_READ_ROLES)
  workshopDirectory(
    @Req() req: RequestWithAuth,
    @Query('branchId', new ParseIntPipe({ optional: true })) branchId?: number,
    @Query('limit', new ParseIntPipe({ optional: true })) limit?: number,
  ) {
    return this.workshopOpsService.getWorkshopDirectory({
      branchId,
      auth: req.authContext!,
      sampleLimit: limit,
    });
  }

  @Get('dashboard/stream')
  @Roles(...WORKSHOP_OPS_READ_ROLES)
  streamDashboard(
    @Req() req: RequestWithAuth,
    @Res({ passthrough: false }) res: Response,
    @Query('branchId', new ParseIntPipe({ optional: true })) branchId?: number,
    @Query('limit', new ParseIntPipe({ optional: true })) limit?: number,
  ): void {
    const auth = req.authContext!;
    const intervalMs = ndjsonStreamIntervalMs(this.configService);

    res.status(200);
    res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders();

    let closed = false;

    const safeWrite = (chunk: string) => {
      try {
        if (!closed && !res.writableEnded) res.write(chunk);
      } catch {
        cleanup();
      }
    };

    const push = async () => {
      if (closed) return;
      try {
        const payload = await this.workshopOpsService.getDashboard({
          branchId,
          auth,
          sampleLimit: limit,
        });
        safeWrite(`${JSON.stringify({ type: 'dashboard', payload })}\n`);
      } catch (e) {
        const message = e instanceof Error ? e.message : 'dashboard_failed';
        safeWrite(
          `${JSON.stringify({ type: 'error', scope: 'workshop', message })}\n`,
        );
      }
    };

    void push();
    const timer = setInterval(() => void push(), intervalMs);

    function cleanup() {
      if (closed) return;
      closed = true;
      clearInterval(timer);
      if (!res.writableEnded) {
        try {
          res.end();
        } catch {
          /* ignore */
        }
      }
    }

    req.on('close', cleanup);
    res.on('close', cleanup);
  }
}
