import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { AuditGovernanceService } from '../audit-governance/audit-governance.service';
import { getMfaMode, parseMfaPrivilegedRoles } from '../auth-access/mfa-policy';

const PRODUCT_DOMAIN_MODULES = [
  'auth-access',
  'audit-governance',
  'customer-vehicle',
  'job-cards',
  'workshop-ops',
  'inventory-parts',
  'billing-warranty',
  'analytics-reporting',
] as const;

function parseTriState(raw: string | undefined): 'pass' | 'fail' | 'unknown' {
  if (raw === undefined || raw === '') return 'unknown';
  const v = raw.trim().toLowerCase();
  if (['pass', 'ok', 'green', 'true', '1', 'yes'].includes(v)) return 'pass';
  if (['fail', 'red', 'false', '0', 'no'].includes(v)) return 'fail';
  return 'unknown';
}

function parseSignoff(
  raw: string | undefined,
): 'signed' | 'pending' | 'not_applicable' | 'unknown' {
  if (raw === undefined || raw === '') return 'unknown';
  const v = raw.trim().toLowerCase();
  if (v === 'signed' || v === 'approved') return 'signed';
  if (v === 'pending' || v === 'in_progress') return 'pending';
  if (v === 'not_applicable' || v === 'na' || v === 'n/a') {
    return 'not_applicable';
  }
  return 'unknown';
}

function parseEnvBool(
  config: ConfigService,
  key: string,
  defaultValue: boolean,
): boolean {
  const raw = config.get<string>(key);
  if (raw === undefined || raw === '') return defaultValue;
  return ['true', '1', 'yes'].includes(raw.trim().toLowerCase());
}

@Injectable()
export class ComplianceHardeningService {
  constructor(
    private readonly config: ConfigService,
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly auditGovernance: AuditGovernanceService,
  ) {}

  getSecurityPosture() {
    const nodeEnv = this.config.get<string>('NODE_ENV', 'development');
    const mfaMode = getMfaMode(this.config);
    const mfaRoles = parseMfaPrivilegedRoles(this.config);
    const httpsProd = parseEnvBool(
      this.config,
      'HTTPS_REQUIRED_IN_PRODUCTION',
      true,
    );

    return {
      generatedAt: new Date().toISOString(),
      disclosure:
        'Fields marked source=system are derived from runtime configuration. Policy and human-process items are labeled explicitly.',
      api: {
        source: 'system' as const,
        globalPrefix: 'api',
        uriVersioning: 'v1',
        corsOriginsConfigured: Boolean(
          this.config.get<string>('CORS_ORIGIN')?.trim(),
        ),
      },
      authentication: {
        source: 'system' as const,
        model: 'jwt_bearer_or_shared_api_key_plus_rbac_headers',
        headers: [
          'Authorization: Bearer <access_token>',
          'x-arms-api-key',
          'x-arms-user-id',
          'x-arms-role',
          'x-arms-branch-id',
          ...(mfaMode === 'enforce' ? (['x-arms-mfa-verified'] as const) : []),
        ],
      },
      mfa: {
        source: 'policy' as const,
        mode: mfaMode,
        requiredPrivilegedRoles: mfaRoles,
        note:
          mfaMode === 'enforce'
            ? 'ARMS_MFA_MODE=enforce: privileged roles must send x-arms-mfa-verified=true (set after IdP MFA in production).'
            : 'policy_only: MFA is expected at identity-provider / edge; set ARMS_MFA_MODE=enforce to require x-arms-mfa-verified for MFA_PRIVILEGED_ROLES.',
      },
      secrets: {
        source: 'policy' as const,
        storagePattern: 'environment_variables',
        referencedKeys: ['ARMS_API_KEY', 'SQLITE_PATH', 'PORT', 'CORS_ORIGIN'],
      },
      audit: {
        source: 'system' as const,
        persistenceTable: 'audit_events',
        appendOnlyApiSurface: true,
        privilegedQueryRoles: ['admin', 'system_supervisor'],
      },
      transport: {
        source: 'policy' as const,
        httpsExpectedInProduction: httpsProd,
        nodeEnv,
      },
      dataProtection: {
        source: 'policy' as const,
        piiMaskingNonProd: this.config.get<string>(
          'COMPLIANCE_PII_MASKING_NON_PROD',
          'unknown',
        ),
        dataRetentionNote:
          this.config.get<string>('COMPLIANCE_DATA_RETENTION_NOTE') ??
          'Configure COMPLIANCE_DATA_RETENTION_NOTE for release evidence.',
        backupCadenceNote:
          this.config.get<string>('COMPLIANCE_BACKUP_CADENCE_NOTE') ??
          'Configure COMPLIANCE_BACKUP_CADENCE_NOTE for release evidence.',
      },
      riskControls: {
        R4_securityPrivacy: {
          source: 'system' as const,
          failedLoginSpikeDetection: 'not_instrumented',
          suspiciousAuditPatternQuery: 'use_audit_events_endpoint',
        },
      },
    };
  }

  async getReleaseGateEvidence() {
    const migrationCount = await this.safeMigrationCount();
    const expectedMigrations = parseInt(
      this.config.get<string>('COMPLIANCE_EXPECTED_MIGRATION_COUNT') ?? '10',
      10,
    );
    const threatSignoff = parseSignoff(
      this.config.get<string>('COMPLIANCE_GATE_A_THREAT_MODEL_SIGNOFF'),
    );
    const unit = parseTriState(
      this.config.get<string>('COMPLIANCE_GATE_B_UNIT_STATUS'),
    );
    const e2e = parseTriState(
      this.config.get<string>('COMPLIANCE_GATE_B_E2E_STATUS'),
    );
    const gateC = {
      migrationRehearsed: parseEnvBool(
        this.config,
        'COMPLIANCE_GATE_C_MIGRATION_REHEARSED',
        false,
      ),
      rollbackTested: parseEnvBool(
        this.config,
        'COMPLIANCE_GATE_C_ROLLBACK_TESTED',
        false,
      ),
      supportRoster247: parseEnvBool(
        this.config,
        'COMPLIANCE_GATE_C_SUPPORT_ROSTER_24_7',
        false,
      ),
    };
    const gateD = {
      incidentTrendAcceptable: parseEnvBool(
        this.config,
        'COMPLIANCE_GATE_D_INCIDENT_TREND_ACCEPTABLE',
        false,
      ),
      kpiBaselineDocumented: parseEnvBool(
        this.config,
        'COMPLIANCE_GATE_D_KPI_BASELINE_DOCUMENTED',
        false,
      ),
    };

    const gateAStatus =
      threatSignoff === 'signed' && migrationCount >= expectedMigrations
        ? 'met'
        : migrationCount >= 1
          ? 'partial'
          : 'not_met';

    const gateBStatus =
      unit === 'pass' && e2e === 'pass'
        ? 'met'
        : unit === 'fail' || e2e === 'fail'
          ? 'not_met'
          : 'unknown';

    const gateCStatus =
      gateC.migrationRehearsed && gateC.rollbackTested && gateC.supportRoster247
        ? 'met'
        : 'unknown';

    const gateDStatus =
      gateD.incidentTrendAcceptable && gateD.kpiBaselineDocumented
        ? 'met'
        : 'unknown';

    return {
      generatedAt: new Date().toISOString(),
      guideReference: 'ARMS_Development_Guide §8.3 Release Gates',
      disclosure:
        'Human sign-offs and CI outcomes are supplied via COMPLIANCE_* environment variables for release packaging. Database counts are system-derived.',
      gates: [
        {
          id: 'A',
          name: 'Design Complete / M2',
          summary: 'Architecture + schema + threat model signed off.',
          status: gateAStatus,
          humanSignoff: {
            threatModel: threatSignoff,
            envKey: 'COMPLIANCE_GATE_A_THREAT_MODEL_SIGNOFF',
          },
          systemEvidence: {
            appliedMigrationsCount: migrationCount,
            expectedMigrationsBaseline: expectedMigrations,
            productDomainModules: [...PRODUCT_DOMAIN_MODULES],
          },
        },
        {
          id: 'B',
          name: 'Quality Complete / M3',
          summary: 'Unit + integration + system + security evidence complete.',
          status: gateBStatus,
          humanSignoff: {
            unitTests: unit,
            e2eTests: e2e,
            envKeys: [
              'COMPLIANCE_GATE_B_UNIT_STATUS',
              'COMPLIANCE_GATE_B_E2E_STATUS',
            ],
            note: 'Set to pass|fail when CI artifacts are available for the release candidate.',
          },
          systemEvidence: {
            note: 'Automated test execution is not invoked from this endpoint.',
          },
        },
        {
          id: 'C',
          name: 'Go-Live / M4',
          summary:
            'Migration rehearsed, rollback tested, support roster active.',
          status: gateCStatus,
          humanSignoff: {
            checklist: gateC,
            envKeys: [
              'COMPLIANCE_GATE_C_MIGRATION_REHEARSED',
              'COMPLIANCE_GATE_C_ROLLBACK_TESTED',
              'COMPLIANCE_GATE_C_SUPPORT_ROSTER_24_7',
            ],
          },
          systemEvidence: {},
        },
        {
          id: 'D',
          name: 'Stabilization / M5',
          summary: 'Incident trend below threshold, KPI baselines measured.',
          status: gateDStatus,
          humanSignoff: {
            checklist: gateD,
            envKeys: [
              'COMPLIANCE_GATE_D_INCIDENT_TREND_ACCEPTABLE',
              'COMPLIANCE_GATE_D_KPI_BASELINE_DOCUMENTED',
            ],
            relatedApiHint: 'GET /api/v1/analytics-reporting/kpis',
          },
          systemEvidence: {},
        },
      ],
    };
  }

  async queryAuditEvents(params: { limit: number; eventType?: string }) {
    const events = await this.auditGovernance.findRecent({
      limit: params.limit,
      eventType: params.eventType,
    });
    return {
      generatedAt: new Date().toISOString(),
      count: events.length,
      events: events.map((e) => ({
        id: e.id,
        eventType: e.eventType,
        actorRole: e.actorRole,
        actorId: e.actorId,
        resource: e.resource,
        details: e.details,
        createdAt: e.createdAt,
      })),
    };
  }

  private async safeMigrationCount(): Promise<number> {
    try {
      const rows = await this.dataSource.query<Array<{ cnt: number | string }>>(
        'SELECT COUNT(*) as cnt FROM migrations',
      );
      const n = rows[0]?.cnt;
      if (n === undefined) return 0;
      return typeof n === 'number' ? n : parseInt(String(n), 10) || 0;
    } catch {
      return 0;
    }
  }
}
