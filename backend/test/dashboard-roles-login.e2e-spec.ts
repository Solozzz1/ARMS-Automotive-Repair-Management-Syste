import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { ARMS_ROLE_VALUES, type ArmsRole } from '../src/auth-access/auth-types';
import { ANALYTICS_READ_ROLES } from '../src/analytics-reporting/analytics-reporting.roles';
import { BILLING_READ_ROLES } from '../src/billing-warranty/billing-warranty.roles';
import { COMPLIANCE_READ_ROLES } from '../src/compliance-hardening/compliance-hardening.roles';
import { CUSTOMER_VEHICLE_READ_ROLES } from '../src/customer-vehicle/customer-vehicle.roles';
import { JOB_CARD_READ_ROLES } from '../src/job-cards/job-card.roles';
import { INVENTORY_READ_ROLES } from '../src/inventory-parts/inventory-parts.roles';
import { WORKSHOP_OPS_READ_ROLES } from '../src/workshop-ops/workshop-ops.roles';
import { createE2eApplication } from './bootstrap-e2e-app';

/** Shared password for synthetic dashboard users (CreateArmsUserDto min length 8). */
const DASHBOARD_E2E_PASSWORD = 'Dash-e2e-99!';

function roleIn(list: readonly ArmsRole[], role: ArmsRole): boolean {
  return (list as readonly string[]).includes(role);
}

function apiKeyAuth(role: string, branchId: string, userId: string) {
  return {
    'x-arms-api-key': process.env.ARMS_API_KEY ?? 'test-arms-key',
    'x-arms-user-id': userId,
    'x-arms-role': role,
    'x-arms-branch-id': branchId,
  };
}

describe('Dashboard roles: JWT login and module access (e2e)', () => {
  let app: INestApplication<App>;
  /** loginId per role for this worker run */
  const loginIds: Partial<Record<ArmsRole, string>> = {};

  beforeAll(() => {
    const stamp = Date.now();
    for (const role of ARMS_ROLE_VALUES) {
      loginIds[role] = `e2e-dash-${role}-${stamp}`.replace(/_/g, '-');
    }
  });

  beforeEach(async () => {
    app = await createE2eApplication();
  });

  afterEach(async () => {
    if (app) {
      await app.close();
    }
  });

  it('seeds one arms_users row per role (system_supervisor)', async () => {
    const seedAuth = apiKeyAuth(
      'system_supervisor',
      '1',
      'e2e-dashboard-seed-super',
    );

    for (const role of ARMS_ROLE_VALUES) {
      const loginId = loginIds[role]!;
      const res = await request(app.getHttpServer())
        .post('/api/v1/auth-access/admin/users')
        .set(seedAuth)
        .send({
          loginId,
          password: DASHBOARD_E2E_PASSWORD,
          role,
          branchId: 1,
          active: true,
        })
        .expect(201);
      expect(res.body.role).toBe(role);
      expect(res.body.branchId).toBe(1);
    }
  });

  it.each([...ARMS_ROLE_VALUES])(
    'role %s: login returns JWT and dashboard API slices match RBAC',
    async (role) => {
      const loginId = loginIds[role]!;
      const loginRes = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ loginId, password: DASHBOARD_E2E_PASSWORD })
        .expect(200);

      expect(loginRes.body.access_token).toBeDefined();
      expect(loginRes.body.user?.role).toBe(role);
      expect(loginRes.body.user?.branchId).toBe('1');

      const authz = { Authorization: `Bearer ${loginRes.body.access_token}` };

      await request(app.getHttpServer())
        .get('/api/v1/auth-access/session')
        .set(authz)
        .expect(200);

      const branchesExpected = roleIn(CUSTOMER_VEHICLE_READ_ROLES, role)
        ? 200
        : 403;
      await request(app.getHttpServer())
        .get('/api/v1/branches')
        .set(authz)
        .expect(branchesExpected);

      const jobSearchExpected = roleIn(JOB_CARD_READ_ROLES, role) ? 200 : 403;
      await request(app.getHttpServer())
        .get('/api/v1/job-cards/search')
        .query({ q: 'e2e' })
        .set(authz)
        .expect(jobSearchExpected);

      const workshopExpected = roleIn(WORKSHOP_OPS_READ_ROLES, role)
        ? 200
        : 403;
      await request(app.getHttpServer())
        .get('/api/v1/workshop-ops/dashboard')
        .set(authz)
        .expect(workshopExpected);

      const inventoryExpected = roleIn(INVENTORY_READ_ROLES, role) ? 200 : 403;
      await request(app.getHttpServer())
        .get('/api/v1/inventory-parts/parts')
        .set(authz)
        .expect(inventoryExpected);

      const billingExpected = roleIn(BILLING_READ_ROLES, role) ? 404 : 403;
      await request(app.getHttpServer())
        .get('/api/v1/billing-warranty/invoices/999999')
        .set(authz)
        .expect(billingExpected);

      const analyticsExpected = roleIn(ANALYTICS_READ_ROLES, role) ? 200 : 403;
      await request(app.getHttpServer())
        .get('/api/v1/analytics-reporting/branches')
        .set(authz)
        .expect(analyticsExpected);

      const complianceExpected = roleIn(COMPLIANCE_READ_ROLES, role)
        ? 200
        : 403;
      await request(app.getHttpServer())
        .get('/api/v1/compliance/security-posture')
        .set(authz)
        .expect(complianceExpected);

      const staffAdminExpected =
        role === 'admin' || role === 'system_supervisor' ? 200 : 403;
      await request(app.getHttpServer())
        .get('/api/v1/auth-access/admin/users')
        .set(authz)
        .expect(staffAdminExpected);
    },
  );
});
