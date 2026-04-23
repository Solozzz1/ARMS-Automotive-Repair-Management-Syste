import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import { Roles } from '../auth-access/roles.decorator';
import type { RequestWithAuth } from '../auth-access/request-with-auth';
import { CreatePartDto } from './dto/create-part.dto';
import { CreateTransferRequestDto } from './dto/create-transfer-request.dto';
import { TransitionTransferDto } from './dto/transition-transfer.dto';
import { UpsertStockDto } from './dto/upsert-stock.dto';
import {
  INVENTORY_READ_ROLES,
  INVENTORY_TRANSFER_APPROVER_ROLES,
  INVENTORY_WRITE_ROLES,
} from './inventory-parts.roles';
import { InventoryPartsService } from './inventory-parts.service';
import type { PartTransferStatus } from './inventory-parts.types';

@Controller({ path: 'inventory-parts', version: '1' })
export class InventoryPartsController {
  constructor(private readonly inventoryPartsService: InventoryPartsService) {}

  @Post('parts')
  @HttpCode(HttpStatus.CREATED)
  @Roles(...INVENTORY_WRITE_ROLES)
  createPart(@Body() dto: CreatePartDto, @Req() req: RequestWithAuth) {
    return this.inventoryPartsService.createPart(dto, req.authContext!);
  }

  @Get('parts')
  @Roles(...INVENTORY_READ_ROLES)
  listParts(@Query('q') q?: string) {
    return this.inventoryPartsService.listParts(q);
  }

  @Post('stock')
  @HttpCode(HttpStatus.CREATED)
  @Roles(...INVENTORY_WRITE_ROLES)
  upsertStock(@Body() dto: UpsertStockDto, @Req() req: RequestWithAuth) {
    return this.inventoryPartsService.upsertStock(dto, req.authContext!);
  }

  @Get('stock')
  @Roles(...INVENTORY_READ_ROLES)
  getStock(
    @Query('branchId', new ParseIntPipe({ optional: true })) branchId?: number,
  ) {
    return this.inventoryPartsService.getStock(branchId);
  }

  @Get('low-stock-alerts')
  @Roles(...INVENTORY_READ_ROLES)
  getLowStockAlerts(
    @Query('branchId', new ParseIntPipe({ optional: true })) branchId?: number,
  ) {
    return this.inventoryPartsService.getLowStockAlerts(branchId);
  }

  @Post('transfers')
  @HttpCode(HttpStatus.CREATED)
  @Roles(...INVENTORY_WRITE_ROLES)
  createTransferRequest(
    @Body() dto: CreateTransferRequestDto,
    @Req() req: RequestWithAuth,
  ) {
    return this.inventoryPartsService.createTransferRequest(
      dto,
      req.authContext!,
    );
  }

  @Post('transfers/:id/transition')
  @HttpCode(HttpStatus.CREATED)
  @Roles(...INVENTORY_TRANSFER_APPROVER_ROLES)
  transitionTransfer(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: TransitionTransferDto,
    @Req() req: RequestWithAuth,
  ) {
    return this.inventoryPartsService.transitionTransfer(
      id,
      dto,
      req.authContext!,
    );
  }

  @Get('transfers')
  @Roles(...INVENTORY_READ_ROLES)
  listTransferRequests(@Query('status') status?: PartTransferStatus) {
    return this.inventoryPartsService.listTransferRequests(status);
  }
}
