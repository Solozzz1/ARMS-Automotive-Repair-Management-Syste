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
import { VehiclesService } from './vehicles.service';

@Controller({ path: 'vehicles', version: '1' })
export class VehiclesController {
  constructor(private readonly vehiclesService: VehiclesService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @Roles(...CUSTOMER_VEHICLE_WRITE_ROLES)
  create(@Body() dto: CreateVehicleDto, @Req() req: RequestWithAuth) {
    return this.vehiclesService.create(dto, req.authContext!);
  }

  @Get('search')
  @Roles(...CUSTOMER_VEHICLE_READ_ROLES)
  search(@Query('q') q: string) {
    return this.vehiclesService.search(q ?? '');
  }

  @Get(':id')
  @Roles(...CUSTOMER_VEHICLE_READ_ROLES)
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.vehiclesService.findOne(id);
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
