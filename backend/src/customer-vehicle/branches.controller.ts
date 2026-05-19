import { Controller, Get } from '@nestjs/common';
import { Roles } from '../auth-access/roles.decorator';
import { BranchesService } from './branches.service';
import { CUSTOMER_VEHICLE_READ_ROLES } from './customer-vehicle.roles';

@Controller({ path: 'branches', version: '1' })
export class BranchesController {
  constructor(private readonly branchesService: BranchesService) {}

  @Get()
  @Roles(...CUSTOMER_VEHICLE_READ_ROLES)
  list() {
    return this.branchesService.findAll();
  }
}
