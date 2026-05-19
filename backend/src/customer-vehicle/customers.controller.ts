import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import { Roles } from '../auth-access/roles.decorator';
import type { RequestWithAuth } from '../auth-access/request-with-auth';
import { CustomersService } from './customers.service';
import {
  CUSTOMER_VEHICLE_READ_ROLES,
  CUSTOMER_VEHICLE_WRITE_ROLES,
} from './customer-vehicle.roles';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { RequiredSearchQQueryDto } from '../common/dto/text-search.query.dto';

@Controller({ path: 'customers', version: '1' })
export class CustomersController {
  constructor(private readonly customersService: CustomersService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @Roles(...CUSTOMER_VEHICLE_WRITE_ROLES)
  create(@Body() dto: CreateCustomerDto, @Req() req: RequestWithAuth) {
    return this.customersService.create(dto, req.authContext!);
  }

  @Get('search')
  @Roles(...CUSTOMER_VEHICLE_READ_ROLES)
  search(@Query() query: RequiredSearchQQueryDto, @Req() req: RequestWithAuth) {
    return this.customersService.search(query.q, req.authContext!);
  }

  @Get('cross-branch/:id')
  @Roles(...CUSTOMER_VEHICLE_READ_ROLES)
  crossBranchProfile(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: RequestWithAuth,
  ) {
    return this.customersService.getCrossBranchProfile(id, req.authContext!);
  }

  @Get(':id/service-history')
  @Roles(...CUSTOMER_VEHICLE_READ_ROLES)
  serviceHistoryByCustomer(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: RequestWithAuth,
  ) {
    return this.customersService.getServiceHistoryForCustomer(
      id,
      req.authContext!,
    );
  }

  @Get(':id')
  @Roles(...CUSTOMER_VEHICLE_READ_ROLES)
  findOne(@Param('id', ParseIntPipe) id: number, @Req() req: RequestWithAuth) {
    return this.customersService.findOneWithVehicles(id, req.authContext!);
  }

  @Patch(':id')
  @Roles(...CUSTOMER_VEHICLE_WRITE_ROLES)
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateCustomerDto,
    @Req() req: RequestWithAuth,
  ) {
    return this.customersService.update(id, dto, req.authContext!);
  }
}
