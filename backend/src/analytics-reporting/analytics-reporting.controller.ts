import {
  Controller,
  Get,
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
import { AnalyticsKpiQueryDto } from './dto/analytics-kpi-query.dto';

function ndjsonStreamIntervalMs(config: ConfigService): number {
  const raw = config.get<string>('ARMS_NDJSON_STREAM_INTERVAL_MS', '15000');
  const n = Number.parseInt(String(raw).trim(), 10);
  if (!Number.isFinite(n)) return 15000;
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
  async getKpis(
    @Req() req: RequestWithAuth,
    @Query() query: AnalyticsKpiQueryDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    let q: AnalyticsKpiQuery;
    try {
      q = this.buildKpiQuery(
        query.branchId,
        query.from,
        query.to,
        query.limit,
        query.offset,
      );
    } catch (e) {
      if (e instanceof BadRequestException) {
        res.status(400).json({ statusCode: 400, message: e.message });
        return;
      }
      throw e;
    }
    const fmt = (query.format ?? 'json').toLowerCase();
    if (fmt === 'csv') {
      const csv = await this.analyticsReportingService.buildKpisCsv(
        req.authContext!,
        q,
      );
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="arms-kpis-snapshot.csv"',
      );
      res.send(csv);
      return;
    }
    return this.analyticsReportingService.getKpis(req.authContext!, q);
  }

  @Get('kpis/stream')
  @Roles(...ANALYTICS_READ_ROLES)
  streamKpis(
    @Req() req: RequestWithAuth,
    @Res({ passthrough: false }) res: Response,
    @Query() query: AnalyticsKpiQueryDto,
  ): void {
    const auth = req.authContext!;
    let kpiQuery: AnalyticsKpiQuery;
    try {
      kpiQuery = this.buildKpiQuery(
        query.branchId,
        query.from,
        query.to,
        query.limit,
        query.offset,
      );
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
          kpiQuery,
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

  @Get('finance/invoices-register.csv')
  @Roles(...ANALYTICS_READ_ROLES)
  async getInvoiceRegisterCsv(
    @Req() req: RequestWithAuth,
    @Res({ passthrough: false }) res: Response,
    @Query() query: AnalyticsKpiQueryDto,
  ): Promise<void> {
    let q: AnalyticsKpiQuery;
    try {
      q = this.buildKpiQuery(
        query.branchId,
        query.from,
        query.to,
        query.limit,
        query.offset,
      );
    } catch (e) {
      if (e instanceof BadRequestException) {
        res.status(400).json({ statusCode: 400, message: e.message });
        return;
      }
      throw e;
    }
    const csv = await this.analyticsReportingService.buildInvoiceRegisterCsv(
      req.authContext!,
      q,
    );
    res.status(200);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="arms-invoice-register.csv"',
    );
    res.send(csv);
  }

  @Get('finance/revenue-summary.csv')
  @Roles(...ANALYTICS_READ_ROLES)
  async getRevenueSummaryCsv(
    @Req() req: RequestWithAuth,
    @Res({ passthrough: false }) res: Response,
    @Query() query: AnalyticsKpiQueryDto,
  ): Promise<void> {
    let q: AnalyticsKpiQuery;
    try {
      q = this.buildKpiQuery(
        query.branchId,
        query.from,
        query.to,
        query.limit,
        query.offset,
      );
    } catch (e) {
      if (e instanceof BadRequestException) {
        res.status(400).json({ statusCode: 400, message: e.message });
        return;
      }
      throw e;
    }
    const csv = await this.analyticsReportingService.buildRevenueSummaryCsv(
      req.authContext!,
      q,
    );
    res.status(200);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="arms-revenue-summary.csv"',
    );
    res.send(csv);
  }
}
