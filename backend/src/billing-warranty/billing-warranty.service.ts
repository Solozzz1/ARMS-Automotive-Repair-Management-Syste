import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditGovernanceService } from '../audit-governance/audit-governance.service';
import { assertBranchAllowed } from '../auth-access/branch-scope.policy';
import { AuthContext } from '../auth-access/auth-types';
import { JobCardsService } from '../job-cards/job-cards.service';
import { InvoiceEntity } from './entities/invoice.entity';
import { InvoiceLineItemEntity } from './entities/invoice-line-item.entity';
import { WarrantyPackageEntity } from './entities/warranty-package.entity';

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

@Injectable()
export class BillingWarrantyService {
  constructor(
    @InjectRepository(InvoiceEntity)
    private readonly invoiceRepository: Repository<InvoiceEntity>,
    @InjectRepository(InvoiceLineItemEntity)
    private readonly lineItemRepository: Repository<InvoiceLineItemEntity>,
    @InjectRepository(WarrantyPackageEntity)
    private readonly warrantyRepository: Repository<WarrantyPackageEntity>,
    private readonly jobCardsService: JobCardsService,
    private readonly auditGovernanceService: AuditGovernanceService,
    private readonly configService: ConfigService,
  ) {}

  async createInvoiceFromJobCard(
    jobCardId: number,
    auth: AuthContext,
  ): Promise<InvoiceEntity> {
    const jobCard = await this.jobCardsService.findOne(jobCardId, auth);
    if (jobCard.status !== 'completed') {
      throw new BadRequestException(
        'Invoice can only be generated from a completed job card.',
      );
    }
    const existing = await this.invoiceRepository.findOne({
      where: { jobCardId },
    });
    if (existing) {
      throw new ConflictException(
        `Invoice already exists for job card ${jobCardId}.`,
      );
    }

    const laborHours = parseFloat(
      this.configService.get<string>('BILLING_LABOR_HOURS_DEFAULT') ?? '1',
    );
    const laborRate = parseFloat(
      this.configService.get<string>('BILLING_LABOR_RATE_PER_HOUR') ?? '75',
    );
    const partsCharge = parseFloat(
      this.configService.get<string>('BILLING_DEFAULT_PARTS_CHARGE') ?? '0',
    );
    const taxRate = parseFloat(
      this.configService.get<string>('BILLING_TAX_RATE_PERCENT') ?? '15',
    );

    const laborLineTotal = roundMoney(laborHours * laborRate);
    const partsLineTotal = roundMoney(partsCharge);
    const subtotal = roundMoney(laborLineTotal + partsLineTotal);
    const taxAmount = roundMoney((subtotal * taxRate) / 100);
    const total = roundMoney(subtotal + taxAmount);

    let invoice = this.invoiceRepository.create({
      invoiceNumber: 'pending',
      jobCardId: jobCard.id,
      customerId: jobCard.customerId,
      vehicleId: jobCard.vehicleId,
      branchId: jobCard.branchId,
      status: 'issued',
      subtotal: String(subtotal),
      taxRatePercent: String(taxRate),
      taxAmount: String(taxAmount),
      total: String(total),
      issuedBy: auth.userId,
      issuedAt: new Date(),
    });
    invoice = await this.invoiceRepository.save(invoice);
    invoice.invoiceNumber = `ARMS-INV-${String(invoice.id).padStart(6, '0')}`;
    await this.invoiceRepository.save(invoice);

    const lines = [
      this.lineItemRepository.create({
        invoiceId: invoice.id,
        lineType: 'labor',
        description: 'Labor (standard service)',
        quantity: String(laborHours),
        unitPrice: String(laborRate),
        lineTotal: String(laborLineTotal),
      }),
      this.lineItemRepository.create({
        invoiceId: invoice.id,
        lineType: 'parts',
        description: 'Parts and materials',
        quantity: '1',
        unitPrice: String(partsLineTotal),
        lineTotal: String(partsLineTotal),
      }),
    ];
    await this.lineItemRepository.save(lines);

    await this.auditGovernanceService.recordEvent({
      eventType: 'invoice_issued',
      actorRole: auth.role,
      actorId: auth.userId,
      resource: `billing-warranty/invoices/${invoice.id}`,
      details: JSON.stringify({
        invoiceNumber: invoice.invoiceNumber,
        jobCardId: jobCard.id,
        total: invoice.total,
      }),
    });

    return this.findInvoice(invoice.id, auth);
  }

  async findInvoice(id: number, auth: AuthContext): Promise<InvoiceEntity> {
    const row = await this.invoiceRepository.findOne({
      where: { id },
      relations: ['lineItems', 'customer', 'vehicle', 'branch', 'jobCard'],
    });
    if (!row) {
      throw new NotFoundException(`Invoice ${id} not found.`);
    }
    assertBranchAllowed(auth, row.branchId, 'billing');
    return row;
  }

  async findInvoiceByJobCard(
    jobCardId: number,
    auth: AuthContext,
  ): Promise<InvoiceEntity | null> {
    const row = await this.invoiceRepository.findOne({
      where: { jobCardId },
      relations: ['lineItems', 'customer', 'vehicle', 'branch', 'jobCard'],
    });
    if (!row) {
      return null;
    }
    assertBranchAllowed(auth, row.branchId, 'billing');
    return row;
  }

  async generateWarrantyPackFromInvoice(
    invoiceId: number,
    auth: AuthContext,
  ): Promise<WarrantyPackageEntity> {
    const invoice = await this.findInvoice(invoiceId, auth);
    const jobCard = await this.jobCardsService.findOne(invoice.jobCardId, auth);
    if (jobCard.status !== 'completed') {
      throw new BadRequestException(
        'Warranty pack requires a completed job card.',
      );
    }
    const existing = await this.warrantyRepository.findOne({
      where: { invoiceId },
    });
    if (existing) {
      throw new ConflictException(
        `Warranty package already exists for invoice ${invoiceId}.`,
      );
    }

    const evidence = {
      version: '1',
      generatedAt: new Date().toISOString(),
      audit: {
        generatedByUserId: auth.userId,
        generatedByRole: auth.role,
      },
      invoice: {
        id: invoice.id,
        invoiceNumber: invoice.invoiceNumber,
        issuedAt: invoice.issuedAt,
        subtotal: invoice.subtotal,
        taxRatePercent: invoice.taxRatePercent,
        taxAmount: invoice.taxAmount,
        total: invoice.total,
        lineItems: invoice.lineItems.map((l) => ({
          lineType: l.lineType,
          description: l.description,
          quantity: l.quantity,
          unitPrice: l.unitPrice,
          lineTotal: l.lineTotal,
        })),
      },
      jobCard: {
        id: jobCard.id,
        cardNumber: jobCard.cardNumber,
        status: jobCard.status,
        completedAt: jobCard.completedAt,
        complaintSummary: jobCard.complaint.slice(0, 500),
      },
      customer: {
        id: invoice.customer.id,
        fullName: invoice.customer.fullName,
        phone: invoice.customer.phone,
      },
      vehicle: {
        id: invoice.vehicle.id,
        registrationPlate: invoice.vehicle.registrationPlate,
        vin: invoice.vehicle.vin,
        make: invoice.vehicle.make,
        model: invoice.vehicle.model,
        year: invoice.vehicle.year,
      },
      checklist: [
        'Job card marked completed',
        'Invoice issued with line-item rollup',
        'Customer and vehicle identifiers captured',
        'Evidence pack generated for warranty submission',
      ],
    };

    let pack = this.warrantyRepository.create({
      packageReference: 'pending',
      invoiceId: invoice.id,
      jobCardId: jobCard.id,
      status: 'generated',
      evidenceJson: JSON.stringify(evidence),
      generatedBy: auth.userId,
    });
    pack = await this.warrantyRepository.save(pack);
    pack.packageReference = `ARMS-WAR-${String(pack.id).padStart(6, '0')}`;
    await this.warrantyRepository.save(pack);

    await this.auditGovernanceService.recordEvent({
      eventType: 'warranty_package_generated',
      actorRole: auth.role,
      actorId: auth.userId,
      resource: `billing-warranty/warranty-packages/${pack.id}`,
      details: JSON.stringify({
        packageReference: pack.packageReference,
        invoiceId: invoice.id,
        jobCardId: jobCard.id,
      }),
    });

    return this.findWarrantyPackage(pack.id, auth);
  }

  async findWarrantyPackage(
    id: number,
    auth: AuthContext,
  ): Promise<WarrantyPackageEntity> {
    const row = await this.warrantyRepository.findOne({
      where: { id },
      relations: ['invoice', 'jobCard'],
    });
    if (!row) {
      throw new NotFoundException(`Warranty package ${id} not found.`);
    }
    assertBranchAllowed(auth, row.invoice.branchId, 'billing');
    return row;
  }

  async findWarrantyByInvoice(
    invoiceId: number,
    auth: AuthContext,
  ): Promise<WarrantyPackageEntity | null> {
    const row = await this.warrantyRepository.findOne({
      where: { invoiceId },
      relations: ['invoice', 'jobCard'],
    });
    if (!row) {
      return null;
    }
    assertBranchAllowed(auth, row.invoice.branchId, 'billing');
    return row;
  }
}
