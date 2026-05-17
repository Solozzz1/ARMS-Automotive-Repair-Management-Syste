import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { AuditEventEntity } from '../audit-governance/audit-event.entity';
import { BranchEntity } from '../customer-vehicle/entities/branch.entity';
import { InvoiceEntity } from '../billing-warranty/entities/invoice.entity';
import { WarrantyClaimEntity } from '../billing-warranty/entities/warranty-claim.entity';
import { WarrantyPackageEntity } from '../billing-warranty/entities/warranty-package.entity';
import { BranchPartStockEntity } from '../inventory-parts/entities/branch-part-stock.entity';
import { JobCardEntity } from '../job-cards/entities/job-card.entity';
import { JobPartIssueEntity } from '../job-cards/entities/job-part-issue.entity';
import {
  homeBranchId,
  isOrgWideReader,
  resolveQueryBranchId,
} from '../auth-access/branch-scope.policy';
import type { AuthContext } from '../auth-access/auth-types';

export type AnalyticsKpiQuery = {
  branchId?: number;
  from?: Date;
  to?: Date;
  limit?: number;
  offset?: number;
};

@Injectable()
export class AnalyticsReportingService {
  constructor(
    @InjectRepository(JobCardEntity)
    private readonly jobCardRepository: Repository<JobCardEntity>,
    @InjectRepository(JobPartIssueEntity)
    private readonly jobPartIssueRepository: Repository<JobPartIssueEntity>,
    @InjectRepository(InvoiceEntity)
    private readonly invoiceRepository: Repository<InvoiceEntity>,
    @InjectRepository(BranchPartStockEntity)
    private readonly stockRepository: Repository<BranchPartStockEntity>,
    @InjectRepository(WarrantyPackageEntity)
    private readonly warrantyRepository: Repository<WarrantyPackageEntity>,
    @InjectRepository(WarrantyClaimEntity)
    private readonly warrantyClaimRepository: Repository<WarrantyClaimEntity>,
    @InjectRepository(AuditEventEntity)
    private readonly auditRepository: Repository<AuditEventEntity>,
    @InjectRepository(BranchEntity)
    private readonly branchRepository: Repository<BranchEntity>,
    private readonly configService: ConfigService,
  ) {}

  async getKpis(auth: AuthContext, query: AnalyticsKpiQuery | number = {}) {
    const opts: AnalyticsKpiQuery =
      typeof query === 'number' ? { branchId: query } : query;
    const branchId = opts.branchId;
    const from = opts.from;
    const to = opts.to;
    const limit = Math.min(Math.max(opts.limit ?? 1000, 1), 5000);
    const offset = Math.max(opts.offset ?? 0, 0);

    const effectiveBranch = resolveQueryBranchId(auth, branchId, 'analytics');
    const jobQb = this.jobCardRepository.createQueryBuilder('jc');
    if (effectiveBranch != null) {
      jobQb.where('jc.branchId = :bid', { bid: effectiveBranch });
    }
    if (from) {
      jobQb.andWhere('jc.createdAt >= :from', { from });
    }
    if (to) {
      jobQb.andWhere('jc.createdAt <= :to', { to });
    }
    jobQb.orderBy('jc.id', 'DESC').skip(offset).take(limit);
    const jobCards = await jobQb.getMany();

    const invQb = this.invoiceRepository
      .createQueryBuilder('inv')
      .leftJoinAndSelect('inv.jobCard', 'jc');
    if (effectiveBranch != null) {
      invQb.where('inv.branchId = :bid', { bid: effectiveBranch });
    }
    if (from) {
      invQb.andWhere('inv.issuedAt >= :from', { from });
    }
    if (to) {
      invQb.andWhere('inv.issuedAt <= :to', { to });
    }
    invQb.orderBy('inv.id', 'DESC').skip(offset).take(limit);
    const invoices = await invQb.getMany();

    const stockQb = this.stockRepository.createQueryBuilder('s');
    if (effectiveBranch != null) {
      stockQb.where('s.branchId = :bid', { bid: effectiveBranch });
    }
    stockQb.take(limit);
    const stocks = await stockQb.getMany();

    let warrantyPacks: WarrantyPackageEntity[];
    if (effectiveBranch != null) {
      const wqb = this.warrantyRepository
        .createQueryBuilder('w')
        .innerJoin('w.invoice', 'inv')
        .where('inv.branchId = :bid', { bid: effectiveBranch });
      if (from) {
        wqb.andWhere('w.generatedAt >= :from', { from });
      }
      if (to) {
        wqb.andWhere('w.generatedAt <= :to', { to });
      }
      wqb.orderBy('w.id', 'DESC').skip(offset).take(limit);
      warrantyPacks = await wqb.getMany();
    } else {
      const wqb = this.warrantyRepository.createQueryBuilder('w');
      if (from) {
        wqb.where('w.generatedAt >= :from', { from });
      }
      if (to) {
        wqb.andWhere('w.generatedAt <= :to', { to });
      }
      wqb.orderBy('w.id', 'DESC').skip(offset).take(limit);
      warrantyPacks = await wqb.getMany();
    }

    const completedJobs = jobCards.filter(
      (j) => j.status === 'completed' && j.completedAt,
    );
    const cycleMinutes = completedJobs.map((j) =>
      Math.max(
        0,
        Math.floor(
          (+new Date(j.completedAt as Date) - +new Date(j.createdAt)) / 60000,
        ),
      ),
    );
    const meanRepairCycleTimeMinutes = cycleMinutes.length
      ? Math.round(
          cycleMinutes.reduce((a, b) => a + b, 0) / cycleMinutes.length,
        )
      : 0;

    const activeStatuses = new Set([
      'open',
      'assigned',
      'in_progress',
      'on_hold',
      'qc_pending',
    ]);
    const activeJobs = jobCards.filter((j) => activeStatuses.has(j.status));
    const bayCapacity = parseInt(
      this.configService.get<string>('WORKSHOP_BAY_CAPACITY') ?? '10',
      10,
    );
    const baysInUse = new Set(
      activeJobs.map((j) => j.bayNumber).filter(Boolean),
    ).size;
    const bayUtilizationPercentage =
      bayCapacity > 0
        ? Math.min(100, Math.round((baysInUse / bayCapacity) * 100))
        : 0;

    const lowStockCount = stocks.filter(
      (s) => s.quantityOnHand <= s.reorderLevel,
    ).length;
    const partsStockOutIncidenceRate =
      stocks.length > 0
        ? Number(((lowStockCount / stocks.length) * 100).toFixed(2))
        : 0;

    const completedInSample = jobCards.filter(
      (j) => j.status === 'completed' && j.completedAt,
    );
    const completedIds = completedInSample.map((j) => j.id);
    let partsBilledJobCoveragePercent = 0;
    if (completedIds.length > 0) {
      const invoicesForJobs = await this.invoiceRepository.find({
        where: { jobCardId: In(completedIds) },
        relations: ['lineItems'],
      });
      let withParts = 0;
      for (const inv of invoicesForJobs) {
        const hasParts = (inv.lineItems ?? []).some(
          (l) => l.lineType === 'parts' && parseFloat(String(l.lineTotal)) > 0,
        );
        if (hasParts) withParts += 1;
      }
      partsBilledJobCoveragePercent = Number(
        ((withParts / completedIds.length) * 100).toFixed(2),
      );
    }

    const invoiceMinutes = invoices
      .filter((inv) => inv.jobCard?.completedAt)
      .map((inv) =>
        Math.max(
          0,
          Math.floor(
            (+new Date(inv.issuedAt) -
              +new Date(inv.jobCard.completedAt as Date)) /
              60000,
          ),
        ),
      );
    const invoiceTurnaroundTimeMinutes = invoiceMinutes.length
      ? Math.round(
          invoiceMinutes.reduce((a, b) => a + b, 0) / invoiceMinutes.length,
        )
      : 0;

    const wClaimQb = this.warrantyClaimRepository
      .createQueryBuilder('wc')
      .innerJoin('wc.warrantyPackage', 'wp')
      .innerJoin('wp.invoice', 'inv')
      .where('wc.status IN (:...st)', { st: ['approved', 'rejected'] })
      .andWhere('wc.resolvedAt IS NOT NULL');
    if (effectiveBranch != null) {
      wClaimQb.andWhere('inv.branchId = :bid', { bid: effectiveBranch });
    }
    if (from) {
      wClaimQb.andWhere('wc.resolvedAt >= :from', { from });
    }
    if (to) {
      wClaimQb.andWhere('wc.resolvedAt <= :to', { to });
    }
    const resolvedClaims = await wClaimQb.getMany();
    const rejectedClaims = resolvedClaims.filter((c) => c.status === 'rejected')
      .length;
    const warrantyClaimRejectionRate =
      resolvedClaims.length > 0
        ? Number(
            ((rejectedClaims / resolvedClaims.length) * 100).toFixed(2),
          )
        : 0;

    const jobIdsInSample = jobCards.map((j) => j.id);
    let partsQuantityIssuedToJobsInSample = 0;
    if (jobIdsInSample.length > 0) {
      const raw = await this.jobPartIssueRepository
        .createQueryBuilder('jpi')
        .select('COALESCE(SUM(jpi.quantity), 0)', 'sum')
        .where('jpi.jobCardId IN (:...jobIds)', { jobIds: jobIdsInSample })
        .getRawOne<{ sum: string | null }>();
      partsQuantityIssuedToJobsInSample = raw?.sum
        ? Number.parseFloat(String(raw.sum))
        : 0;
    }

    const fleetBillingConsolidationCycleTimeMinutes =
      invoiceTurnaroundTimeMinutes;

    const recentAudit = await this.auditRepository.find({
      order: { createdAt: 'DESC' },
      take: 2000,
    });
    const userAdoptionByRole: Record<string, number> = {};
    for (const row of recentAudit) {
      if (!userAdoptionByRole[row.actorRole]) {
        userAdoptionByRole[row.actorRole] = 0;
      }
    }
    const distinctByRole = new Map<string, Set<string>>();
    for (const row of recentAudit) {
      if (!distinctByRole.has(row.actorRole)) {
        distinctByRole.set(row.actorRole, new Set<string>());
      }
      distinctByRole.get(row.actorRole)!.add(row.actorId);
    }
    for (const [role, users] of distinctByRole.entries()) {
      userAdoptionByRole[role] = users.size;
    }

    return {
      branchId: effectiveBranch ?? null,
      kpis: {
        meanRepairCycleTimeMinutes,
        bayUtilizationPercentage,
        partsStockOutIncidenceRate,
        partsBilledJobCoveragePercent,
        partsQuantityIssuedToJobsInSample,
        warrantyClaimRejectionRate,
        invoiceTurnaroundTimeMinutes,
        fleetBillingConsolidationCycleTimeMinutes,
        userAdoptionByRole,
      },
      metricDefinitions: {
        meanRepairCycleTimeMinutes:
          'Average minutes from job card creation to completion for completed jobs in the sample.',
        bayUtilizationPercentage:
          'Share of configured workshop bays (WORKSHOP_BAY_CAPACITY) occupied by active job cards in the sample (unique bay numbers).',
        partsStockOutIncidenceRate:
          'Share of stock SKUs in the sample at or below reorder level (inventory stock-out risk).',
        partsBilledJobCoveragePercent:
          'Share of completed jobs in the sample whose issued invoice includes a parts line with positive total (billing-based parts usage proxy).',
        partsQuantityIssuedToJobsInSample:
          'Sum of quantities from job part issues linked to job cards in the current job sample (warehouse-issued parts to open work).',
        warrantyClaimRejectionRate:
          'Share of resolved warranty claims (approved or rejected) that were rejected, within the date filter on resolution time.',
        invoiceTurnaroundTimeMinutes:
          'Average minutes from linked job completion to invoice issue for invoices in the sample.',
        fleetBillingConsolidationCycleTimeMinutes:
          'Currently mirrors invoice turnaround (placeholder for fleet consolidation cycle).',
        userAdoptionByRole:
          'Distinct actor user ids per role in the recent audit sample (adoption proxy, not DAU).',
      },
      query: {
        from: from?.toISOString() ?? null,
        to: to?.toISOString() ?? null,
        limit,
        offset,
        jobsConsidered: jobCards.length,
      },
      snapshot: {
        completedJobs: completedJobs.length,
        activeJobs: activeJobs.length,
        lowStockItems: lowStockCount,
        invoicesIssued: invoices.length,
        warrantyPacksGenerated: warrantyPacks.length,
      },
    };
  }

  async buildKpisCsv(
    auth: AuthContext,
    query: AnalyticsKpiQuery,
  ): Promise<string> {
    const payload = await this.getKpis(auth, query);
    const esc = (v: unknown) => {
      const s = v == null ? '' : String(v);
      if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
      return s;
    };
    const { kpis, branchId, query: qmeta, snapshot } = payload;
    const rows: string[][] = [
      ['metric', 'value'],
      ['branchId', String(branchId ?? '')],
      ['from', qmeta.from ?? ''],
      ['to', qmeta.to ?? ''],
      ['limit', String(qmeta.limit)],
      ['offset', String(qmeta.offset)],
      ['jobsConsidered', String(qmeta.jobsConsidered)],
      ['meanRepairCycleTimeMinutes', String(kpis.meanRepairCycleTimeMinutes)],
      ['bayUtilizationPercentage', String(kpis.bayUtilizationPercentage)],
      ['partsStockOutIncidenceRate', String(kpis.partsStockOutIncidenceRate)],
      ['partsBilledJobCoveragePercent', String(kpis.partsBilledJobCoveragePercent)],
      [
        'partsQuantityIssuedToJobsInSample',
        String(kpis.partsQuantityIssuedToJobsInSample),
      ],
      ['warrantyClaimRejectionRate', String(kpis.warrantyClaimRejectionRate)],
      [
        'invoiceTurnaroundTimeMinutes',
        String(kpis.invoiceTurnaroundTimeMinutes),
      ],
      [
        'fleetBillingConsolidationCycleTimeMinutes',
        String(kpis.fleetBillingConsolidationCycleTimeMinutes),
      ],
      ['snapshot_completedJobs', String(snapshot.completedJobs)],
      ['snapshot_activeJobs', String(snapshot.activeJobs)],
      ['snapshot_lowStockItems', String(snapshot.lowStockItems)],
      ['snapshot_invoicesIssued', String(snapshot.invoicesIssued)],
      [
        'snapshot_warrantyPacksGenerated',
        String(snapshot.warrantyPacksGenerated),
      ],
      [
        'userAdoptionByRole_json',
        JSON.stringify(kpis.userAdoptionByRole ?? {}),
      ],
    ];
    return rows.map((r) => r.map(esc).join(',')).join('\n');
  }

  async getBranchSummary(auth: AuthContext) {
    if (!isOrgWideReader(auth.role, 'analytics')) {
      const home = homeBranchId(auth);
      const branch = await this.branchRepository.findOne({
        where: { id: home },
      });
      if (!branch) {
        return [];
      }
      const data = await this.getKpis(auth, { branchId: home });
      return [
        {
          branchCode: branch.code,
          branchName: branch.name,
          ...data,
        },
      ];
    }

    const branches = await this.branchRepository.find({
      order: { code: 'ASC' },
    });
    const summaries = [];
    for (const branch of branches) {
      const data = await this.getKpis(auth, { branchId: branch.id });
      summaries.push({
        branchCode: branch.code,
        branchName: branch.name,
        ...data,
      });
    }
    return summaries;
  }

  async listInvoicesForFinanceExport(
    auth: AuthContext,
    query: AnalyticsKpiQuery,
  ): Promise<InvoiceEntity[]> {
    const branchId = query.branchId;
    const from = query.from;
    const to = query.to;
    const limit = Math.min(Math.max(query.limit ?? 2000, 1), 5000);
    const offset = Math.max(query.offset ?? 0, 0);
    const effectiveBranch = resolveQueryBranchId(auth, branchId, 'analytics');
    const qb = this.invoiceRepository
      .createQueryBuilder('inv')
      .leftJoinAndSelect('inv.customer', 'customer')
      .leftJoinAndSelect('inv.lineItems', 'lines')
      .orderBy('inv.id', 'DESC')
      .skip(offset)
      .take(limit);
    if (effectiveBranch != null) {
      qb.where('inv.branchId = :bid', { bid: effectiveBranch });
    }
    if (from) {
      qb.andWhere('inv.issuedAt >= :from', { from });
    }
    if (to) {
      qb.andWhere('inv.issuedAt <= :to', { to });
    }
    return qb.getMany();
  }

  async buildInvoiceRegisterCsv(
    auth: AuthContext,
    query: AnalyticsKpiQuery,
  ): Promise<string> {
    const rows = await this.listInvoicesForFinanceExport(auth, query);
    const esc = (v: unknown) => {
      const s = v == null ? '' : String(v);
      if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
      return s;
    };
    const header = [
      'invoiceId',
      'invoiceNumber',
      'status',
      'jobCardId',
      'branchId',
      'issuedAt',
      'customerName',
      'subtotal',
      'taxRatePercent',
      'taxAmount',
      'total',
      'lineType',
      'lineDescription',
      'lineQty',
      'lineUnit',
      'lineTotal',
    ];
    const out: string[][] = [header];
    for (const inv of rows) {
      const li = inv.lineItems?.length ? inv.lineItems : [];
      if (li.length === 0) {
        out.push([
          String(inv.id),
          inv.invoiceNumber,
          inv.status,
          String(inv.jobCardId),
          String(inv.branchId),
          inv.issuedAt instanceof Date
            ? inv.issuedAt.toISOString()
            : String(inv.issuedAt ?? ''),
          inv.customer?.fullName ?? '',
          inv.subtotal,
          inv.taxRatePercent,
          inv.taxAmount,
          inv.total,
          '',
          '',
          '',
          '',
          '',
        ]);
        continue;
      }
      for (const line of li) {
        out.push([
          String(inv.id),
          inv.invoiceNumber,
          inv.status,
          String(inv.jobCardId),
          String(inv.branchId),
          inv.issuedAt instanceof Date
            ? inv.issuedAt.toISOString()
            : String(inv.issuedAt ?? ''),
          inv.customer?.fullName ?? '',
          inv.subtotal,
          inv.taxRatePercent,
          inv.taxAmount,
          inv.total,
          line.lineType,
          line.description,
          line.quantity,
          line.unitPrice,
          line.lineTotal,
        ]);
      }
    }
    return out.map((r) => r.map(esc).join(',')).join('\n');
  }

  async buildRevenueSummaryCsv(
    auth: AuthContext,
    query: AnalyticsKpiQuery,
  ): Promise<string> {
    const rows = await this.listInvoicesForFinanceExport(auth, {
      ...query,
      limit: 5000,
      offset: 0,
    });
    type Agg = {
      branchId: number;
      count: number;
      subtotal: number;
      tax: number;
      total: number;
    };
    const byBranch = new Map<number, Agg>();
    for (const inv of rows) {
      const bid = inv.branchId;
      if (!byBranch.has(bid)) {
        byBranch.set(bid, {
          branchId: bid,
          count: 0,
          subtotal: 0,
          tax: 0,
          total: 0,
        });
      }
      const a = byBranch.get(bid)!;
      a.count += 1;
      a.subtotal += parseFloat(String(inv.subtotal)) || 0;
      a.tax += parseFloat(String(inv.taxAmount)) || 0;
      a.total += parseFloat(String(inv.total)) || 0;
    }
    const esc = (v: unknown) => {
      const s = v == null ? '' : String(v);
      if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
      return s;
    };
    const lines: string[][] = [
      ['branchId', 'invoiceCount', 'sumSubtotal', 'sumTax', 'sumTotal'],
    ];
    const sorted = [...byBranch.values()].sort((x, y) => x.branchId - y.branchId);
    for (const a of sorted) {
      lines.push([
        String(a.branchId),
        String(a.count),
        Number(a.subtotal.toFixed(2)).toString(),
        Number(a.tax.toFixed(2)).toString(),
        Number(a.total.toFixed(2)).toString(),
      ]);
    }
    return lines.map((r) => r.map(esc).join(',')).join('\n');
  }
}
