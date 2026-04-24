import { Controller, Get, ParseIntPipe, Query, Req } from '@nestjs/common';
import type { RequestWithAuth } from '../auth-access/request-with-auth';
import { Roles } from '../auth-access/roles.decorator';
import { ANALYTICS_READ_ROLES } from './analytics-reporting.roles';
import { AnalyticsReportingService } from './analytics-reporting.service';

@Controller({ path: 'analytics-reporting', version: '1' })
export class AnalyticsReportingController {
  constructor(
    private readonly analyticsReportingService: AnalyticsReportingService,
  ) {}

  @Get('kpis')
  @Roles(...ANALYTICS_READ_ROLES)
  getKpis(
    @Req() req: RequestWithAuth,
    @Query('branchId', new ParseIntPipe({ optional: true })) branchId?: number,
  ) {
    return this.analyticsReportingService.getKpis(req.authContext!, branchId);
  }

  @Get('branches')
  @Roles(...ANALYTICS_READ_ROLES)
  getBranchSummary(@Req() req: RequestWithAuth) {
    return this.analyticsReportingService.getBranchSummary(req.authContext!);
  }
}
