import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  Req,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import { ParsePositiveIntPipe } from '../common/pipes/parse-positive-int.pipe';
import { Roles } from '../auth-access/roles.decorator';
import type { RequestWithAuth } from '../auth-access/request-with-auth';
import {
  BILLING_READ_ROLES,
  BILLING_WRITE_ROLES,
  INVOICE_APPROVE_ROLES,
  WARRANTY_CLAIM_TRANSITION_ROLES,
} from './billing-warranty.roles';
import { BillingWarrantyService } from './billing-warranty.service';
import { TransitionWarrantyClaimDto } from './dto/transition-warranty-claim.dto';

@Controller({ path: 'billing-warranty', version: '1' })
export class BillingWarrantyController {
  constructor(
    private readonly billingWarrantyService: BillingWarrantyService,
  ) {}

  @Post('invoices/from-job-card/:jobCardId')
  @HttpCode(HttpStatus.CREATED)
  @Roles(...BILLING_WRITE_ROLES)
  createInvoiceFromJobCard(
    @Param('jobCardId', ParsePositiveIntPipe) jobCardId: number,
    @Req() req: RequestWithAuth,
  ) {
    return this.billingWarrantyService.createInvoiceFromJobCard(
      jobCardId,
      req.authContext!,
    );
  }

  @Post('invoices/:id/approve')
  @HttpCode(HttpStatus.OK)
  @Roles(...INVOICE_APPROVE_ROLES)
  approveInvoice(
    @Param('id', ParsePositiveIntPipe) id: number,
    @Req() req: RequestWithAuth,
  ) {
    return this.billingWarrantyService.approveInvoice(id, req.authContext!);
  }

  @Post('invoices/:id/void')
  @HttpCode(HttpStatus.OK)
  @Roles(...INVOICE_APPROVE_ROLES)
  voidInvoice(
    @Param('id', ParsePositiveIntPipe) id: number,
    @Req() req: RequestWithAuth,
  ) {
    return this.billingWarrantyService.voidInvoice(id, req.authContext!);
  }

  @Get('invoices/:id')
  @Roles(...BILLING_READ_ROLES)
  getInvoice(
    @Param('id', ParsePositiveIntPipe) id: number,
    @Req() req: RequestWithAuth,
  ) {
    return this.billingWarrantyService.findInvoice(id, req.authContext!);
  }

  @Get('invoices/:id/document')
  @Roles(...BILLING_READ_ROLES)
  async getInvoiceDocument(
    @Param('id', ParsePositiveIntPipe) id: number,
    @Query('format') format: string | undefined,
    @Req() req: RequestWithAuth,
    @Res() res: Response,
  ): Promise<void> {
    const fmt = (format ?? 'html').toLowerCase();
    if (fmt !== 'html' && fmt !== 'pdf') {
      throw new BadRequestException('format must be html or pdf');
    }
    if (fmt === 'pdf') {
      const buf = await this.billingWarrantyService.getInvoiceDocumentPdf(
        id,
        req.authContext!,
      );
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="invoice-${id}.pdf"`,
      );
      res.send(buf);
      return;
    }
    const html = await this.billingWarrantyService.getInvoiceDocumentHtml(
      id,
      req.authContext!,
    );
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
  }

  @Get('invoices/by-job-card/:jobCardId')
  @Roles(...BILLING_READ_ROLES)
  getInvoiceByJobCard(
    @Param('jobCardId', ParsePositiveIntPipe) jobCardId: number,
    @Req() req: RequestWithAuth,
  ) {
    return this.billingWarrantyService.findInvoiceByJobCard(
      jobCardId,
      req.authContext!,
    );
  }

  @Post('warranty-packs/from-invoice/:invoiceId')
  @HttpCode(HttpStatus.CREATED)
  @Roles(...BILLING_WRITE_ROLES)
  generateWarrantyPack(
    @Param('invoiceId', ParsePositiveIntPipe) invoiceId: number,
    @Req() req: RequestWithAuth,
  ) {
    return this.billingWarrantyService.generateWarrantyPackFromInvoice(
      invoiceId,
      req.authContext!,
    );
  }

  @Get('warranty-packs/by-invoice/:invoiceId')
  @Roles(...BILLING_READ_ROLES)
  getWarrantyByInvoice(
    @Param('invoiceId', ParsePositiveIntPipe) invoiceId: number,
    @Req() req: RequestWithAuth,
  ) {
    return this.billingWarrantyService.findWarrantyByInvoice(
      invoiceId,
      req.authContext!,
    );
  }

  @Get('warranty-packs/:id')
  @Roles(...BILLING_READ_ROLES)
  getWarrantyPack(
    @Param('id', ParsePositiveIntPipe) id: number,
    @Req() req: RequestWithAuth,
  ) {
    return this.billingWarrantyService.findWarrantyPackage(
      id,
      req.authContext!,
    );
  }

  @Get('warranty-packs/:id/document')
  @Roles(...BILLING_READ_ROLES)
  async getWarrantyDocument(
    @Param('id', ParsePositiveIntPipe) id: number,
    @Query('format') format: string | undefined,
    @Req() req: RequestWithAuth,
    @Res() res: Response,
  ): Promise<void> {
    const fmt = (format ?? 'html').toLowerCase();
    if (fmt !== 'html' && fmt !== 'pdf') {
      throw new BadRequestException('format must be html or pdf');
    }
    if (fmt === 'pdf') {
      const buf = await this.billingWarrantyService.getWarrantyDocumentPdf(
        id,
        req.authContext!,
      );
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="warranty-${id}.pdf"`,
      );
      res.send(buf);
      return;
    }
    const html = await this.billingWarrantyService.getWarrantyDocumentHtml(
      id,
      req.authContext!,
    );
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
  }

  @Post('warranty-packs/:packId/claims')
  @HttpCode(HttpStatus.CREATED)
  @Roles(...BILLING_WRITE_ROLES)
  createWarrantyClaim(
    @Param('packId', ParsePositiveIntPipe) packId: number,
    @Req() req: RequestWithAuth,
  ) {
    return this.billingWarrantyService.createWarrantyClaimFromPackage(
      packId,
      req.authContext!,
    );
  }

  @Post('warranty-claims/:id/transition')
  @HttpCode(HttpStatus.OK)
  @Roles(...WARRANTY_CLAIM_TRANSITION_ROLES)
  transitionWarrantyClaim(
    @Param('id', ParsePositiveIntPipe) id: number,
    @Body() dto: TransitionWarrantyClaimDto,
    @Req() req: RequestWithAuth,
  ) {
    return this.billingWarrantyService.transitionWarrantyClaim(
      id,
      dto,
      req.authContext!,
    );
  }
}
