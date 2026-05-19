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
import {
  CUSTOMER_VEHICLE_READ_ROLES,
  CUSTOMER_VEHICLE_WRITE_ROLES,
} from './customer-vehicle.roles';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { UpdateVehicleDto } from './dto/update-vehicle.dto';
import { RequiredSearchQQueryDto } from '../common/dto/text-search.query.dto';
import { CustomersService } from './customers.service';
import { VehiclesService } from './vehicles.service';

@Controller({ path: 'vehicles', version: '1' })
export class VehiclesController {
  constructor(
    private readonly vehiclesService: VehiclesService,
    private readonly customersService: CustomersService,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @Roles(...CUSTOMER_VEHICLE_WRITE_ROLES)
  create(@Body() dto: CreateVehicleDto, @Req() req: RequestWithAuth) {
    return this.vehiclesService.create(dto, req.authContext!);
  }

  @Get('search')
  @Roles(...CUSTOMER_VEHICLE_READ_ROLES)
  search(@Query() query: RequiredSearchQQueryDto, @Req() req: RequestWithAuth) {
    return this.vehiclesService.search(query.q, req.authContext!);
  }

  @Get(':id/service-history')
  @Roles(...CUSTOMER_VEHICLE_READ_ROLES)
  serviceHistoryByVehicle(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: RequestWithAuth,
  ) {
    return this.customersService.getServiceHistoryForVehicle(
      id,
      req.authContext!,
    );
  }

  @Get(':id')
  @Roles(...CUSTOMER_VEHICLE_READ_ROLES)
  findOne(@Param('id', ParseIntPipe) id: number, @Req() req: RequestWithAuth) {
    return this.vehiclesService.findOne(id, req.authContext!);
  }

  @Patch(':id')
  @Roles(...CUSTOMER_VEHICLE_WRITE_ROLES)
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateVehicleDto,
    @Req() req: RequestWithAuth,
  ) {
    return this.vehiclesService.update(id, dto, req.authContext!);
  }
}
