import { Controller, Get, Query } from '@nestjs/common';
import { Roles } from '../auth-access/roles.decorator';
import {
  COMPLIANCE_AUDIT_QUERY_ROLES,
  COMPLIANCE_READ_ROLES,
} from './compliance-hardening.roles';
import { ComplianceHardeningService } from './compliance-hardening.service';
import { AuditEventsQueryDto } from './dto/audit-events-query.dto';

@Controller({ path: 'compliance', version: '1' })
export class ComplianceHardeningController {
  constructor(
    private readonly complianceHardeningService: ComplianceHardeningService,
  ) {}

  @Get('security-posture')
  @Roles(...COMPLIANCE_READ_ROLES)
  getSecurityPosture() {
    return this.complianceHardeningService.getSecurityPosture();
  }

  @Get('release-gates')
  @Roles(...COMPLIANCE_READ_ROLES)
  getReleaseGates() {
    return this.complianceHardeningService.getReleaseGateEvidence();
  }

  @Get('audit-events')
  @Roles(...COMPLIANCE_AUDIT_QUERY_ROLES)
  getAuditEvents(@Query() query: AuditEventsQueryDto) {
    const capped = Math.min(Math.max(query.limit ?? 25, 1), 200);
    return this.complianceHardeningService.queryAuditEvents({
      limit: capped,
      eventType: query.eventType,
    });
  }
}
