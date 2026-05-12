import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { resolveQueryBranchId } from '../auth-access/branch-scope.policy';
import type { AuthContext } from '../auth-access/auth-types';
import { JobCardEntity } from '../job-cards/entities/job-card.entity';

type DashboardQuery = {
  branchId?: number;
  auth: AuthContext;
  /** Max job cards loaded for aggregation (clamped 50–1000, default 200). */
  sampleLimit?: number;
};

@Injectable()
export class WorkshopOpsService {
  constructor(
    @InjectRepository(JobCardEntity)
    private readonly jobCardRepository: Repository<JobCardEntity>,
    private readonly configService: ConfigService,
  ) {}

  async getDashboard(query: DashboardQuery) {
    const effectiveBranch = resolveQueryBranchId(
      query.auth,
      query.branchId,
      'master',
    );
    const sampleLimit = Math.min(Math.max(query.sampleLimit ?? 200, 50), 1000);
    const where = effectiveBranch != null ? { branchId: effectiveBranch } : {};
    const rows = await this.jobCardRepository.find({
      where,
      relations: ['customer', 'vehicle', 'branch'],
      order: { id: 'DESC' },
      take: sampleLimit,
    });

    const statusCounts = {
      open: 0,
      assigned: 0,
      in_progress: 0,
      on_hold: 0,
      qc_pending: 0,
      completed: 0,
      cancelled: 0,
    };

    const activeStatuses = new Set([
      'open',
      'assigned',
      'in_progress',
      'on_hold',
      'qc_pending',
    ]);
    const bayLoad = new Map<string, number>();
    const technicianLoad = new Map<string, number>();

    for (const row of rows) {
      statusCounts[row.status] += 1;
      if (activeStatuses.has(row.status)) {
        if (row.bayNumber) {
          bayLoad.set(row.bayNumber, (bayLoad.get(row.bayNumber) ?? 0) + 1);
        }
        if (row.technicianId) {
          technicianLoad.set(
            row.technicianId,
            (technicianLoad.get(row.technicianId) ?? 0) + 1,
          );
        }
      }
    }

    const queue = rows
      .filter((row) => activeStatuses.has(row.status))
      .map((row) => ({
        id: row.id,
        cardNumber: row.cardNumber,
        status: row.status,
        priority: row.priority,
        branchCode: row.branch.code,
        customerName: row.customer.fullName,
        vehiclePlate: row.vehicle.registrationPlate,
        technicianId: row.technicianId,
        bayNumber: row.bayNumber,
        ageMinutes: Math.max(
          0,
          Math.floor((Date.now() - +new Date(row.createdAt)) / 60000),
        ),
      }));

    const bayCapacity = parseInt(
      this.configService.get<string>('WORKSHOP_BAY_CAPACITY') ?? '10',
      10,
    );
    const baysInUse = bayLoad.size;
    const bayUtilizationPercent =
      bayCapacity > 0
        ? Math.min(100, Math.round((baysInUse / bayCapacity) * 100))
        : 0;

    return {
      branchId: effectiveBranch ?? null,
      meta: {
        jobSampleLimit: sampleLimit,
        jobRowsLoaded: rows.length,
        activeQueueDisplayCap: 50,
      },
      totals: {
        allCards: rows.length,
        activeCards: queue.length,
        completedCards: statusCounts.completed,
      },
      statusCounts,
      bayUtilization: {
        capacity: bayCapacity,
        baysInUse,
        percent: bayUtilizationPercent,
        perBay: [...bayLoad.entries()].map(([bay, load]) => ({ bay, load })),
      },
      technicianWorkload: [...technicianLoad.entries()].map(
        ([technicianId, activeCards]) => ({
          technicianId,
          activeCards,
        }),
      ),
      activeQueue: queue
        .sort((a, b) => b.ageMinutes - a.ageMinutes)
        .slice(0, 50),
    };
  }

  async getWorkshopDirectory(query: DashboardQuery) {
    const dashboard = await this.getDashboard(query);
    const techIds = dashboard.technicianWorkload.map((t) => t.technicianId);
    const bayCapacity = dashboard.bayUtilization.capacity;
    const fromJobs = new Set(
      dashboard.bayUtilization.perBay.map((p) => p.bay),
    );
    for (let i = 1; i <= bayCapacity; i++) {
      fromJobs.add(`B${i}`);
    }
    const bayOptions = [...fromJobs].sort().map((value) => ({
      label: value,
      value,
    }));
    return {
      branchId: dashboard.branchId,
      technicianIdsRecent: techIds,
      bayOptions,
      bayCapacity,
    };
  }
}
