import {
  Controller,
  Get,
  ParseIntPipe,
  Query,
  Req,
  Res,
  BadRequestException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Response } from 'express';
import type { RequestWithAuth } from '../auth-access/request-with-auth';
import { Roles } from '../auth-access/roles.decorator';
import { ANALYTICS_READ_ROLES } from './analytics-reporting.roles';
import {
  AnalyticsReportingService,
  type AnalyticsKpiQuery,
} from './analytics-reporting.service';

function ndjsonStreamIntervalMs(config: ConfigService): number {
  const raw = config.get<string>('ARMS_NDJSON_STREAM_INTERVAL_MS', '30000');
  const n = Number.parseInt(String(raw).trim(), 10);
  if (!Number.isFinite(n)) return 30000;
  return Math.min(Math.max(n, 1000), 300_000);
}

@Controller({ path: 'analytics-reporting', version: '1' })
export class AnalyticsReportingController {
  constructor(
    private readonly analyticsReportingService: AnalyticsReportingService,
    private readonly configService: ConfigService,
  ) {}

  private buildKpiQuery(
    branchId: number | undefined,
    fromRaw: string | undefined,
    toRaw: string | undefined,
    limit: number | undefined,
    offset: number | undefined,
  ): AnalyticsKpiQuery {
    let from: Date | undefined;
    let to: Date | undefined;
    if (fromRaw != null && fromRaw.trim() !== '') {
      const d = new Date(fromRaw);
      if (Number.isNaN(+d)) {
        throw new BadRequestException('Invalid from date');
      }
      from = d;
    }
    if (toRaw != null && toRaw.trim() !== '') {
      const d = new Date(toRaw);
      if (Number.isNaN(+d)) {
        throw new BadRequestException('Invalid to date');
      }
      to = d;
    }
    return {
      branchId,
      from,
      to,
      limit: limit ?? 1000,
      offset: offset ?? 0,
    };
  }

  @Get('kpis')
  @Roles(...ANALYTICS_READ_ROLES)
  getKpis(
    @Req() req: RequestWithAuth,
    @Query('branchId', new ParseIntPipe({ optional: true })) branchId?: number,
    @Query('from') fromRaw?: string,
    @Query('to') toRaw?: string,
    @Query('limit', new ParseIntPipe({ optional: true })) limit?: number,
    @Query('offset', new ParseIntPipe({ optional: true })) offset?: number,
  ) {
    const query = this.buildKpiQuery(branchId, fromRaw, toRaw, limit, offset);
    return this.analyticsReportingService.getKpis(req.authContext!, query);
  }

  @Get('kpis/stream')
  @Roles(...ANALYTICS_READ_ROLES)
  streamKpis(
    @Req() req: RequestWithAuth,
    @Res({ passthrough: false }) res: Response,
    @Query('branchId', new ParseIntPipe({ optional: true })) branchId?: number,
    @Query('from') fromRaw?: string,
    @Query('to') toRaw?: string,
    @Query('limit', new ParseIntPipe({ optional: true })) limit?: number,
    @Query('offset', new ParseIntPipe({ optional: true })) offset?: number,
  ): void {
    const auth = req.authContext!;
    let query: AnalyticsKpiQuery;
    try {
      query = this.buildKpiQuery(branchId, fromRaw, toRaw, limit, offset);
    } catch (e) {
      if (e instanceof BadRequestException) {
        res.status(400).json({ statusCode: 400, message: e.message });
        return;
      }
      throw e;
    }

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
        const payload = await this.analyticsReportingService.getKpis(
          auth,
          query,
        );
        safeWrite(`${JSON.stringify({ type: 'analytics', payload })}\n`);
      } catch (e) {
        const message = e instanceof Error ? e.message : 'analytics_failed';
        safeWrite(
          `${JSON.stringify({ type: 'error', scope: 'analytics', message })}\n`,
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

  @Get('branches')
  @Roles(...ANALYTICS_READ_ROLES)
  getBranchSummary(@Req() req: RequestWithAuth) {
    return this.analyticsReportingService.getBranchSummary(req.authContext!);
  }
}
