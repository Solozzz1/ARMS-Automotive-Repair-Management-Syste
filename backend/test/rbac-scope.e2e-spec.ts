import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { createE2eApplication } from './bootstrap-e2e-app';

describe('RBAC data scope (e2e)', () => {
  let app: INestApplication<App>;

  const apiKeyAuth = (role: string, branchId: string, userId = 'e2e-rbac') => ({
    'x-arms-api-key': process.env.ARMS_API_KEY ?? 'test-arms-key',
    'x-arms-user-id': userId,
    'x-arms-role': role,
    'x-arms-branch-id': branchId,
  });

  beforeEach(async () => {
    app = await createE2eApplication();
  });

  afterEach(async () => {
    if (app) {
      await app.close();
    }
  });

  it('hides customer master data from other branches without touchpoint', async () => {
    const mgr = apiKeyAuth('service_manager', '1', 'mgr-b1');
    const techB2 = apiKeyAuth('technician', '2', 'tech-b2');

    const created = await request(app.getHttpServer())
      .post('/api/v1/customers')
      .set(mgr)
      .send({
        branchId: 1,
        fullName: 'RBAC Iso Customer',
        phone: '+263770000001',
      })
      .expect(201);
    const customerId = created.body.id as number;

    await request(app.getHttpServer())
      .get(`/api/v1/customers/${customerId}`)
      .set(techB2)
      .expect(403);

    const search = await request(app.getHttpServer())
      .get('/api/v1/customers/search')
      .query({ q: 'RBAC Iso' })
      .set(techB2)
      .expect(200);
    expect(Array.isArray(search.body)).toBe(true);
    expect(search.body.some((c: { id: number }) => c.id === customerId)).toBe(
      false,
    );
  });

  it('limits analytics branch summary to home branch for branch-scoped analytics role', async () => {
    const loginRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        loginId: process.env.ARMS_SEED_DEV_LOGIN_ID ?? 'e2e-user',
        password: process.env.ARMS_SEED_DEV_PASSWORD ?? 'e2e-pass',
      })
      .expect(200);

    const branchesRes = await request(app.getHttpServer())
      .get('/api/v1/analytics-reporting/branches')
      .set({ Authorization: `Bearer ${loginRes.body.access_token}` })
      .expect(200);

    expect(Array.isArray(branchesRes.body)).toBe(true);
    expect(branchesRes.body).toHaveLength(1);
    expect(branchesRes.body[0].branchCode).toBe('HQ');
  });

  it('returns org-wide analytics branch summary for executive', async () => {
    const exec = apiKeyAuth('executive', '1', 'exec-org');

    const branchesRes = await request(app.getHttpServer())
      .get('/api/v1/analytics-reporting/branches')
      .set(exec)
      .expect(200);

    expect(branchesRes.body.length).toBeGreaterThanOrEqual(2);
  });

  it('rejects inventory transfer that does not involve caller home branch', async () => {
    const partsB1 = apiKeyAuth('parts_team', '1', 'parts-b1');

    await request(app.getHttpServer())
      .post('/api/v1/inventory-parts/transfers')
      .set(partsB1)
      .send({
        partId: 1,
        sourceBranchId: 2,
        destinationBranchId: 3,
        quantity: 1,
      })
      .expect(403);
  });

  it('denies technician access to analytics KPIs (role gate)', async () => {
    const tech = apiKeyAuth('technician', '1', 'tech-only');

    await request(app.getHttpServer())
      .get('/api/v1/analytics-reporting/kpis')
      .set(tech)
      .expect(403);
  });

  it('allows finance and parts_team workshop dashboard reads (aligned with job-card visibility)', async () => {
    const finance = apiKeyAuth('finance', '1', 'finance-b1');
    const parts = apiKeyAuth('parts_team', '1', 'parts-dash');
    const manager = apiKeyAuth('service_manager', '1', 'manager-b1');

    await request(app.getHttpServer())
      .get('/api/v1/workshop-ops/dashboard')
      .set(finance)
      .expect(200);

    await request(app.getHttpServer())
      .get('/api/v1/workshop-ops/dashboard')
      .set(parts)
      .expect(200);

    await request(app.getHttpServer())
      .get('/api/v1/workshop-ops/dashboard')
      .set(manager)
      .expect(200);
  });

  it('denies technician billing endpoints while allowing finance role path', async () => {
    const technician = apiKeyAuth('technician', '1', 'tech-billing');
    const finance = apiKeyAuth('finance', '1', 'finance-billing');

    await request(app.getHttpServer())
      .get('/api/v1/billing-warranty/invoices/1')
      .set(technician)
      .expect(403);

    const financeRead = await request(app.getHttpServer())
      .get('/api/v1/billing-warranty/invoices/1')
      .set(finance);
    expect(financeRead.status).not.toBe(403);
    expect([200, 404]).toContain(financeRead.status);
  });
});
