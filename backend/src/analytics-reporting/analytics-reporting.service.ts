import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditEventEntity } from '../audit-governance/audit-event.entity';
import { BranchEntity } from '../customer-vehicle/entities/branch.entity';
import { InvoiceEntity } from '../billing-warranty/entities/invoice.entity';
import { WarrantyPackageEntity } from '../billing-warranty/entities/warranty-package.entity';
import { BranchPartStockEntity } from '../inventory-parts/entities/branch-part-stock.entity';
import { JobCardEntity } from '../job-cards/entities/job-card.entity';

@Injectable()
export class AnalyticsReportingService {
  constructor(
    @InjectRepository(JobCardEntity)
    private readonly jobCardRepository: Repository<JobCardEntity>,
    @InjectRepository(InvoiceEntity)
    private readonly invoiceRepository: Repository<InvoiceEntity>,
    @InjectRepository(BranchPartStockEntity)
    private readonly stockRepository: Repository<BranchPartStockEntity>,
    @InjectRepository(WarrantyPackageEntity)
    private readonly warrantyRepository: Repository<WarrantyPackageEntity>,
    @InjectRepository(AuditEventEntity)
    private readonly auditRepository: Repository<AuditEventEntity>,
    @InjectRepository(BranchEntity)
    private readonly branchRepository: Repository<BranchEntity>,
    private readonly configService: ConfigService,
  ) {}

  async getKpis(branchId?: number) {
    const where = branchId ? { branchId } : {};
    const jobCards = await this.jobCardRepository.find({ where, take: 1000 });
    const invoices = await this.invoiceRepository.find({
      where,
      relations: ['jobCard'],
      take: 1000,
    });
    const stocks = await this.stockRepository.find({ where, take: 1000 });
    const warrantyPacks = await this.warrantyRepository.find({ take: 1000 });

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

    const warrantyClaimRejectionRate = 0;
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
      branchId: branchId ?? null,
      kpis: {
        meanRepairCycleTimeMinutes,
        bayUtilizationPercentage,
        partsStockOutIncidenceRate,
        warrantyClaimRejectionRate,
        invoiceTurnaroundTimeMinutes,
        fleetBillingConsolidationCycleTimeMinutes,
        userAdoptionByRole,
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

  async getBranchSummary() {
    const branches = await this.branchRepository.find({
      order: { code: 'ASC' },
    });
    const summaries = [];
    for (const branch of branches) {
      const data = await this.getKpis(branch.id);
      summaries.push({
        branchCode: branch.code,
        branchName: branch.name,
        ...data,
      });
    }
    return summaries;
  }
}
