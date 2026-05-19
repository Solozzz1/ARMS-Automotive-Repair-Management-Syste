import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';
import { AuditGovernanceService } from '../audit-governance/audit-governance.service';
import { assertBranchAllowed } from '../auth-access/branch-scope.policy';
import { AuthContext } from '../auth-access/auth-types';
import type { WarrantyClaimStatus } from './billing-warranty.types';
import { JobPartIssueEntity } from '../job-cards/entities/job-part-issue.entity';
import { JobCardsService } from '../job-cards/job-cards.service';
import { TransitionWarrantyClaimDto } from './dto/transition-warranty-claim.dto';
import { InvoiceEntity } from './entities/invoice.entity';
import { InvoiceLineItemEntity } from './entities/invoice-line-item.entity';
import { WarrantyClaimEntity } from './entities/warranty-claim.entity';
import { WarrantyPackageEntity } from './entities/warranty-package.entity';
import PDFDocument from 'pdfkit';

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

/** Unique placeholder until `ARMS-INV-{id}` is assigned (column is varchar(32) UNIQUE). */
function provisionalInvoiceNumber(jobCardId: number): string {
  const token = `${jobCardId}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  return `TMP-${token}`.slice(0, 32);
}

function escapeHtml(value: unknown): string {
  let s: string;
  if (value == null) {
    s = '';
  } else if (
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean' ||
    typeof value === 'bigint'
  ) {
    s = String(value);
  } else {
    try {
      s = JSON.stringify(value);
    } catch {
      s = '';
    }
  }
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const WARRANTY_CLAIM_TRANSITIONS: Record<
  WarrantyClaimStatus,
  WarrantyClaimStatus[]
> = {
  submitted: ['under_review', 'withdrawn'],
  under_review: ['approved', 'rejected'],
  approved: [],
  rejected: [],
  withdrawn: [],
};

function canApproveOrRejectWarrantyClaim(auth: AuthContext): boolean {
  return ['finance', 'finance_approver', 'admin', 'system_supervisor'].includes(
    auth.role,
  );
}

function canAdvanceSubmittedWarrantyClaim(auth: AuthContext): boolean {
  return [
    'service_manager',
    'admin',
    'system_supervisor',
    'finance',
    'finance_approver',
  ].includes(auth.role);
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
    @InjectRepository(WarrantyClaimEntity)
    private readonly warrantyClaimRepository: Repository<WarrantyClaimEntity>,
    @InjectRepository(JobPartIssueEntity)
    private readonly jobPartIssueRepository: Repository<JobPartIssueEntity>,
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
      where: { jobCardId, status: Not('void') },
    });
    if (existing) {
      throw new ConflictException(
        `Invoice already exists for job card ${jobCardId}. Void the existing invoice before re-issuing.`,
      );
    }

    const laborRate = parseFloat(
      this.configService.get<string>('BILLING_LABOR_RATE_PER_HOUR') ?? '75',
    );
    const defaultLaborHours = parseFloat(
      this.configService.get<string>('BILLING_LABOR_HOURS_DEFAULT') ?? '1',
    );
    const markupPct = parseFloat(
      this.configService.get<string>('BILLING_PARTS_MARKUP_PERCENT') ?? '0',
    );
    const taxRate = parseFloat(
      this.configService.get<string>('BILLING_TAX_RATE_PERCENT') ?? '15',
    );

    const laborHours =
      jobCard.billedLaborHours != null && String(jobCard.billedLaborHours).trim() !== ''
        ? parseFloat(String(jobCard.billedLaborHours))
        : defaultLaborHours;
    const safeLaborHours =
      Number.isFinite(laborHours) && laborHours >= 0 ? laborHours : defaultLaborHours;

    const laborLineTotal = roundMoney(safeLaborHours * laborRate);

    const issues = await this.jobPartIssueRepository.find({
      where: { jobCardId: jobCard.id },
      relations: ['part'],
      order: { id: 'ASC' },
    });

    const partLines: {
      description: string;
      qty: number;
      unitPrice: number;
      lineTotal: number;
    }[] = [];
    for (const issue of issues) {
      const qty = parseFloat(String(issue.quantity));
      if (!Number.isFinite(qty) || qty <= 0) {
        continue;
      }
      const part = issue.part;
      if (!part) {
        continue;
      }
      const unitCost = parseFloat(String(part.unitCost));
      const unitSell = roundMoney(
        (Number.isFinite(unitCost) ? unitCost : 0) * (1 + markupPct / 100),
      );
      const lineTotal = roundMoney(qty * unitSell);
      const label = `${part.name} (${part.partNumber})`;
      partLines.push({
        description: label,
        qty,
        unitPrice: unitSell,
        lineTotal,
      });
    }

    const partsSum = roundMoney(partLines.reduce((a, p) => a + p.lineTotal, 0));
    const subtotal = roundMoney(laborLineTotal + partsSum);
    const taxAmount = roundMoney((subtotal * taxRate) / 100);
    const total = roundMoney(subtotal + taxAmount);

    let invoice = this.invoiceRepository.create({
      invoiceNumber: provisionalInvoiceNumber(jobCard.id),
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

    const lines: InvoiceLineItemEntity[] = [
      this.lineItemRepository.create({
        invoiceId: invoice.id,
        lineType: 'labor',
        description: 'Labor',
        quantity: String(safeLaborHours),
        unitPrice: String(laborRate),
        lineTotal: String(laborLineTotal),
      }),
    ];
    for (const pl of partLines) {
      lines.push(
        this.lineItemRepository.create({
          invoiceId: invoice.id,
          lineType: 'parts',
          description: pl.description,
          quantity: String(pl.qty),
          unitPrice: String(pl.unitPrice),
          lineTotal: String(pl.lineTotal),
        }),
      );
    }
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

  async approveInvoice(id: number, auth: AuthContext): Promise<InvoiceEntity> {
    const inv = await this.findInvoice(id, auth);
    if (inv.status === 'approved') {
      throw new BadRequestException('Invoice is already approved.');
    }
    if (inv.status === 'void') {
      throw new BadRequestException('Cannot approve a void invoice.');
    }
    inv.status = 'approved';
    await this.invoiceRepository.save(inv);
    await this.auditGovernanceService.recordEvent({
      eventType: 'invoice_approved',
      actorRole: auth.role,
      actorId: auth.userId,
      resource: `billing-warranty/invoices/${inv.id}`,
      details: JSON.stringify({
        invoiceNumber: inv.invoiceNumber,
        jobCardId: inv.jobCardId,
      }),
    });
    return this.findInvoice(id, auth);
  }

  async voidInvoice(id: number, auth: AuthContext): Promise<InvoiceEntity> {
    const inv = await this.findInvoice(id, auth);
    if (inv.status === 'void') {
      throw new BadRequestException('Invoice is already void.');
    }
    if (inv.status !== 'issued' && inv.status !== 'approved') {
      throw new BadRequestException(
        `Cannot void invoice in status ${inv.status}.`,
      );
    }
    const pack = await this.warrantyRepository.findOne({
      where: { invoiceId: inv.id },
      relations: ['claims'],
    });
    if (pack?.claims?.length) {
      const blocking = pack.claims.some(
        (c) => c.status === 'submitted' || c.status === 'under_review',
      );
      if (blocking) {
        throw new BadRequestException(
          'Cannot void invoice while a warranty claim is submitted or under review. Withdraw or resolve the claim first.',
        );
      }
    }
    inv.status = 'void';
    await this.invoiceRepository.save(inv);
    await this.auditGovernanceService.recordEvent({
      eventType: 'invoice_voided',
      actorRole: auth.role,
      actorId: auth.userId,
      resource: `billing-warranty/invoices/${inv.id}`,
      details: JSON.stringify({
        invoiceNumber: inv.invoiceNumber,
        jobCardId: inv.jobCardId,
      }),
    });
    return this.findInvoice(id, auth);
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
      where: { jobCardId, status: Not('void') },
      relations: ['lineItems', 'customer', 'vehicle', 'branch', 'jobCard'],
      order: { id: 'DESC' },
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
    if (invoice.status === 'void') {
      throw new BadRequestException(
        'Cannot generate a warranty pack for a void invoice.',
      );
    }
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
      relations: ['invoice', 'jobCard', 'claims'],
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
      relations: ['invoice', 'jobCard', 'claims'],
    });
    if (!row) {
      return null;
    }
    assertBranchAllowed(auth, row.invoice.branchId, 'billing');
    return row;
  }

  async createWarrantyClaimFromPackage(
    warrantyPackageId: number,
    auth: AuthContext,
  ): Promise<WarrantyClaimEntity> {
    const pack = await this.findWarrantyPackage(warrantyPackageId, auth);
    const existing = await this.warrantyClaimRepository.findOne({
      where: { warrantyPackageId: pack.id },
    });
    if (existing) {
      throw new ConflictException(
        `Warranty claim already exists for package ${pack.id}.`,
      );
    }
    let claim = this.warrantyClaimRepository.create({
      warrantyPackageId: pack.id,
      status: 'submitted',
      rejectionReason: null,
      resolvedAt: null,
    });
    claim = await this.warrantyClaimRepository.save(claim);
    await this.auditGovernanceService.recordEvent({
      eventType: 'warranty_claim_created',
      actorRole: auth.role,
      actorId: auth.userId,
      resource: `billing-warranty/warranty-claims/${claim.id}`,
      details: JSON.stringify({
        warrantyPackageId: pack.id,
        packageReference: pack.packageReference,
      }),
    });
    return this.findWarrantyClaim(claim.id, auth);
  }

  async findWarrantyClaim(
    id: number,
    auth: AuthContext,
  ): Promise<WarrantyClaimEntity> {
    const row = await this.warrantyClaimRepository.findOne({
      where: { id },
      relations: ['warrantyPackage', 'warrantyPackage.invoice'],
    });
    if (!row) {
      throw new NotFoundException(`Warranty claim ${id} not found.`);
    }
    assertBranchAllowed(
      auth,
      row.warrantyPackage.invoice.branchId,
      'billing',
    );
    return row;
  }

  async transitionWarrantyClaim(
    id: number,
    dto: TransitionWarrantyClaimDto,
    auth: AuthContext,
  ): Promise<WarrantyClaimEntity> {
    const claim = await this.findWarrantyClaim(id, auth);
    const current = claim.status;
    const next = dto.toStatus as WarrantyClaimStatus;
    const allowed = WARRANTY_CLAIM_TRANSITIONS[current];
    if (!allowed.includes(next)) {
      throw new BadRequestException(
        `Cannot transition warranty claim from ${current} to ${next}.`,
      );
    }
    if (next === 'approved' || next === 'rejected') {
      if (!canApproveOrRejectWarrantyClaim(auth)) {
        throw new ForbiddenException(
          'Only finance or administrator roles may approve or reject a warranty claim.',
        );
      }
    }
    if (next === 'under_review' || next === 'withdrawn') {
      if (!canAdvanceSubmittedWarrantyClaim(auth)) {
        throw new ForbiddenException(
          'You are not allowed to change this warranty claim status.',
        );
      }
    }
    if (next === 'rejected') {
      const reason = dto.rejectionReason?.trim() ?? '';
      if (!reason) {
        throw new BadRequestException(
          'rejectionReason is required when rejecting a warranty claim.',
        );
      }
      claim.rejectionReason = reason;
    } else {
      claim.rejectionReason = null;
    }
    claim.status = next;
    if (next === 'approved' || next === 'rejected') {
      claim.resolvedAt = new Date();
    } else {
      claim.resolvedAt = null;
    }
    await this.warrantyClaimRepository.save(claim);
    await this.auditGovernanceService.recordEvent({
      eventType: 'warranty_claim_transition',
      actorRole: auth.role,
      actorId: auth.userId,
      resource: `billing-warranty/warranty-claims/${id}`,
      details: JSON.stringify({ from: current, to: next }),
    });
    return this.findWarrantyClaim(id, auth);
  }

  async getInvoiceDocumentHtml(id: number, auth: AuthContext): Promise<string> {
    const inv = await this.findInvoice(id, auth);
    const jobRef = inv.jobCard?.cardNumber ?? `JC-${inv.jobCardId}`;
    const lines = (inv.lineItems ?? [])
      .map(
        (l) =>
          `<tr><td>${escapeHtml(l.lineType)}</td><td>${escapeHtml(l.description)}</td><td>${escapeHtml(l.quantity)}</td><td>${escapeHtml(l.unitPrice)}</td><td>${escapeHtml(l.lineTotal)}</td></tr>`,
      )
      .join('');
    return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${escapeHtml(inv.invoiceNumber)}</title>
<style>body{font-family:system-ui,sans-serif;max-width:720px;margin:2rem auto}table{border-collapse:collapse;width:100%}th,td{border:1px solid #ccc;padding:6px;text-align:left}h1{font-size:1.25rem}</style></head><body>
<h1>Invoice ${escapeHtml(inv.invoiceNumber)}</h1>
<p><strong>Branch:</strong> ${escapeHtml(inv.branch.code)} — ${escapeHtml(inv.branch.name)}<br/>
<strong>Customer:</strong> ${escapeHtml(inv.customer.fullName)} (${escapeHtml(inv.customer.phone)})<br/>
<strong>Vehicle:</strong> ${escapeHtml(inv.vehicle.registrationPlate)} — ${escapeHtml(inv.vehicle.make)} ${escapeHtml(inv.vehicle.model)}<br/>
<strong>Job card:</strong> ${escapeHtml(jobRef)}</p>
<table><thead><tr><th>Type</th><th>Description</th><th>Qty</th><th>Unit</th><th>Total</th></tr></thead><tbody>${lines}</tbody></table>
<p><strong>Subtotal:</strong> ${escapeHtml(inv.subtotal)}<br/>
<strong>Tax (${escapeHtml(inv.taxRatePercent)}%):</strong> ${escapeHtml(inv.taxAmount)}<br/>
<strong>Total:</strong> ${escapeHtml(inv.total)}</p>
<p style="color:#666;font-size:0.85rem">Generated by ARMS — ${escapeHtml(new Date().toISOString())}</p>
</body></html>`;
  }

  async getInvoiceDocumentPdf(id: number, auth: AuthContext): Promise<Buffer> {
    const inv = await this.findInvoice(id, auth);
    const jobRef = inv.jobCard?.cardNumber ?? `JC-${inv.jobCardId}`;
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ margin: 50 });
      const chunks: Buffer[] = [];
      doc.on('data', (c) => chunks.push(c as Buffer));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);
      doc
        .fontSize(18)
        .text(`Invoice ${inv.invoiceNumber}`, { underline: true });
      doc.moveDown(0.5);
      doc.fontSize(10);
      doc.text(`Branch: ${inv.branch.code} — ${inv.branch.name}`);
      doc.text(`Customer: ${inv.customer.fullName} (${inv.customer.phone})`);
      doc.text(
        `Vehicle: ${inv.vehicle.registrationPlate} — ${inv.vehicle.make} ${inv.vehicle.model}`,
      );
      doc.text(`Job card: ${jobRef}`);
      doc.moveDown();
      for (const line of inv.lineItems ?? []) {
        doc.text(
          `${line.description} [${line.lineType}] qty ${line.quantity} @ ${line.unitPrice} = ${line.lineTotal}`,
        );
      }
      doc.moveDown();
      doc.text(`Subtotal: ${inv.subtotal}`);
      doc.text(`Tax (${inv.taxRatePercent}%): ${inv.taxAmount}`);
      doc.fontSize(12).text(`Total: ${inv.total}`);
      doc.moveDown();
      doc
        .fontSize(8)
        .fillColor('#666')
        .text(`Generated ${new Date().toISOString()}`);
      doc.end();
    });
  }

  async getWarrantyDocumentHtml(
    id: number,
    auth: AuthContext,
  ): Promise<string> {
    const pack = await this.findWarrantyPackage(id, auth);
    const inv = await this.findInvoice(pack.invoiceId, auth);
    let checklist: string[] = [];
    try {
      const ev = JSON.parse(pack.evidenceJson) as { checklist?: string[] };
      checklist = Array.isArray(ev.checklist) ? ev.checklist : [];
    } catch {
      checklist = [];
    }
    const items = checklist.map((c) => `<li>${escapeHtml(c)}</li>`).join('');
    const claim = pack.claims?.[0];
    const claimBlock = claim
      ? `<h2>Warranty claim</h2><p><strong>Claim id:</strong> ${escapeHtml(claim.id)}<br/><strong>Status:</strong> ${escapeHtml(claim.status)}${
          claim.resolvedAt
            ? `<br/><strong>Resolved:</strong> ${escapeHtml(claim.resolvedAt.toISOString())}`
            : ''
        }${
          claim.rejectionReason
            ? `<br/><strong>Rejection reason:</strong> ${escapeHtml(claim.rejectionReason)}`
            : ''
        }</p>`
      : '<p><em>No warranty claim on file yet.</em></p>';
    return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${escapeHtml(pack.packageReference)}</title>
<style>body{font-family:system-ui,sans-serif;max-width:720px;margin:2rem auto}h1{font-size:1.25rem}ul{line-height:1.5}</style></head><body>
<h1>Warranty evidence — ${escapeHtml(pack.packageReference)}</h1>
<p><strong>Invoice:</strong> ${escapeHtml(inv.invoiceNumber)}<br/>
<strong>Job card:</strong> ${escapeHtml(inv.jobCard?.cardNumber ?? String(pack.jobCardId))}<br/>
<strong>Customer:</strong> ${escapeHtml(inv.customer.fullName)}<br/>
<strong>Vehicle:</strong> ${escapeHtml(inv.vehicle.registrationPlate)}</p>
${claimBlock}
<h2>Checklist</h2><ul>${items}</ul>
<pre style="background:#f6f6f6;padding:12px;overflow:auto;font-size:12px">${escapeHtml(pack.evidenceJson)}</pre>
<p style="color:#666;font-size:0.85rem">Generated by ARMS — ${escapeHtml(new Date().toISOString())}</p>
</body></html>`;
  }

  async getWarrantyDocumentPdf(id: number, auth: AuthContext): Promise<Buffer> {
    const pack = await this.findWarrantyPackage(id, auth);
    const inv = await this.findInvoice(pack.invoiceId, auth);
    let checklist: string[] = [];
    try {
      const ev = JSON.parse(pack.evidenceJson) as { checklist?: string[] };
      checklist = Array.isArray(ev.checklist) ? ev.checklist : [];
    } catch {
      checklist = [];
    }
    const claim = pack.claims?.[0];
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ margin: 50 });
      const chunks: Buffer[] = [];
      doc.on('data', (c) => chunks.push(c as Buffer));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);
      doc
        .fontSize(18)
        .text(`Warranty ${pack.packageReference}`, { underline: true });
      doc.moveDown(0.5);
      doc.fontSize(10);
      doc.text(`Invoice: ${inv.invoiceNumber}`);
      doc.text(`Job card: ${inv.jobCard?.cardNumber ?? pack.jobCardId}`);
      doc.text(`Customer: ${inv.customer.fullName}`);
      doc.text(`Vehicle: ${inv.vehicle.registrationPlate}`);
      doc.moveDown();
      if (claim) {
        doc.fontSize(12).text('Warranty claim', { underline: true });
        doc.fontSize(10).text(`Claim id: ${claim.id}`);
        doc.text(`Status: ${claim.status}`);
        if (claim.resolvedAt) {
          doc.text(`Resolved: ${claim.resolvedAt.toISOString()}`);
        }
        if (claim.rejectionReason) {
          doc.text(`Rejection reason: ${claim.rejectionReason}`);
        }
        doc.moveDown();
      } else {
        doc.fontSize(10).fillColor('#666').text('No warranty claim on file yet.');
        doc.fillColor('#000');
        doc.moveDown();
      }
      doc.fontSize(12).text('Checklist', { underline: true });
      for (const line of checklist) {
        doc.fontSize(10).text(`• ${line}`);
      }
      doc.moveDown();
      doc.fontSize(8).fillColor('#444').text('Evidence JSON (truncated):', {
        continued: false,
      });
      doc.fontSize(7).text(pack.evidenceJson.slice(0, 3500), {
        width: 500,
      });
      doc.end();
    });
  }
}
