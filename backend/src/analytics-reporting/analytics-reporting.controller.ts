import { Controller, Get, ParseIntPipe, Query } from '@nestjs/common';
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
    @Query('branchId', new ParseIntPipe({ optional: true })) branchId?: number,
  ) {
    return this.analyticsReportingService.getKpis(branchId);
  }

  @Get('branches')
  @Roles(...ANALYTICS_READ_ROLES)
  getBranchSummary() {
    return this.analyticsReportingService.getBranchSummary();
  }
}
