import { Controller, Get, ParseIntPipe, Query, Req } from '@nestjs/common';
import type { RequestWithAuth } from '../auth-access/request-with-auth';
import { Roles } from '../auth-access/roles.decorator';
import { WORKSHOP_OPS_READ_ROLES } from './workshop-ops.roles';
import { WorkshopOpsService } from './workshop-ops.service';

@Controller({ path: 'workshop-ops', version: '1' })
export class WorkshopOpsController {
  constructor(private readonly workshopOpsService: WorkshopOpsService) {}

  @Get('dashboard')
  @Roles(...WORKSHOP_OPS_READ_ROLES)
  dashboard(
    @Req() req: RequestWithAuth,
    @Query('branchId', new ParseIntPipe({ optional: true })) branchId?: number,
  ) {
    return this.workshopOpsService.getDashboard({
      branchId,
      auth: req.authContext!,
    });
  }
}
