import { Controller, Get, Req } from '@nestjs/common';
import { AuditGovernanceService } from '../audit-governance/audit-governance.service';
import { Roles } from './roles.decorator';
import type { RequestWithAuth } from './request-with-auth';

@Controller({ path: 'auth-access', version: '1' })
export class AuthAccessController {
  constructor(
    private readonly auditGovernanceService: AuditGovernanceService,
  ) {}

  @Get('session')
  getSession(@Req() request: RequestWithAuth) {
    return {
      authenticated: true,
      context: request.authContext,
      message:
        'Session resolved from JWT (Authorization: Bearer) or legacy API key + RBAC headers.',
    };
  }

  @Get('admin/audit-check')
  @Roles('admin', 'finance_approver', 'system_supervisor')
  async runPrivilegedAuditCheck(@Req() request: RequestWithAuth) {
    const auth = request.authContext!;
    await this.auditGovernanceService.recordEvent({
      eventType: 'privileged_access_check',
      actorRole: auth.role,
      actorId: auth.userId,
      resource: 'auth-access/admin/audit-check',
      details: JSON.stringify({ branchId: auth.branchId }),
    });

    return {
      allowed: true,
      auditLogged: true,
      actor: auth,
    };
  }
}
