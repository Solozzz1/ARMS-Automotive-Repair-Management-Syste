import { Controller, Get, ParseIntPipe, Query } from '@nestjs/common';
import { Roles } from '../auth-access/roles.decorator';
import { WORKSHOP_OPS_READ_ROLES } from './workshop-ops.roles';
import { WorkshopOpsService } from './workshop-ops.service';

@Controller({ path: 'workshop-ops', version: '1' })
export class WorkshopOpsController {
  constructor(private readonly workshopOpsService: WorkshopOpsService) {}

  @Get('dashboard')
  @Roles(...WORKSHOP_OPS_READ_ROLES)
  dashboard(
    @Query('branchId', new ParseIntPipe({ optional: true })) branchId?: number,
  ) {
    return this.workshopOpsService.getDashboard({ branchId });
  }
}
