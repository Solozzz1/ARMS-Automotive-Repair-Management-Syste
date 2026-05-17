import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { createE2eApplication } from './bootstrap-e2e-app';

/**
 * Traceability: objective-style acceptance checks mapping plan to routes.
 * UI coverage is manual or browser tests; here we assert API contracts used by the SPA.
 */
describe('Traceability objectives (e2e)', () => {
  let app: INestApplication<App>;

  const auth = (
    role = 'service_manager',
    userId = 'trace-e2e',
    branchId = '1',
  ) => ({
    'x-arms-api-key': process.env.ARMS_API_KEY ?? 'test-arms-key',
    'x-arms-user-id': userId,
    'x-arms-role': role,
    'x-arms-branch-id': branchId,
  });

  beforeEach(async () => {
    app = await createE2eApplication();
  });

  afterEach(async () => {
    if (app) await app.close();
  });

  async function seedCustomerVehicleJob(): Promise<{
    customerId: number;
    vehicleId: number;
    jobId: number;
  }> {
    const suffix = `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
    const customer = await request(app.getHttpServer())
      .post('/api/v1/customers')
      .set(auth())
      .send({
        branchId: 1,
        fullName: 'Trace Customer',
        phone: `+26377${suffix.replace(/\D/g, '').slice(0, 8)}`,
      })
      .expect(201);
    const vehicle = await request(app.getHttpServer())
      .post('/api/v1/vehicles')
      .set(auth())
      .send({
        customerId: customer.body.id,
        branchId: 1,
        registrationPlate: `tr-${suffix}`,
        make: 'Subaru',
        model: 'Outback',
      })
      .expect(201);
    const job = await request(app.getHttpServer())
      .post('/api/v1/job-cards')
      .set(auth())
      .send({
        customerId: customer.body.id,
        vehicleId: vehicle.body.id,
        branchId: 1,
        complaint: 'Traceability objective smoke job.',
      })
      .expect(201);
    return {
      customerId: customer.body.id as number,
      vehicleId: vehicle.body.id as number,
      jobId: job.body.id as number,
    };
  }

  it('Obj1: service-history + cross-branch profile routes', async () => {
    const { customerId, vehicleId } = await seedCustomerVehicleJob();
    const profile = await request(app.getHttpServer())
      .get(`/api/v1/customers/cross-branch/${customerId}`)
      .set(auth())
      .expect(200);
    expect(profile.body.registeredBranches).toBeDefined();
    expect(Array.isArray(profile.body.vehicles)).toBe(true);
    const histCust = await request(app.getHttpServer())
      .get(`/api/v1/customers/${customerId}/service-history`)
      .set(auth())
      .expect(200);
    expect(histCust.body.timeline).toBeDefined();
    expect(Array.isArray(histCust.body.timeline)).toBe(true);
    const histVeh = await request(app.getHttpServer())
      .get(`/api/v1/vehicles/${vehicleId}/service-history`)
      .set(auth())
      .expect(200);
    expect(histVeh.body.scope).toBe('vehicle');
  });

  it('Obj2: workshop dashboard exposes queue, bays, technicians', async () => {
    await seedCustomerVehicleJob();
    const dash = await request(app.getHttpServer())
      .get('/api/v1/workshop-ops/dashboard')
      .set(auth())
      .query({ branchId: 1, limit: 150 })
      .expect(200);
    expect(Array.isArray(dash.body.activeQueue)).toBe(true);
    expect(dash.body.meta?.jobSampleLimit).toBe(150);
    expect(dash.body.bayUtilization?.perBay).toBeDefined();
    expect(Array.isArray(dash.body.technicianWorkload)).toBe(true);
    expect(dash.body.statusCounts).toBeDefined();
    const dir = await request(app.getHttpServer())
      .get('/api/v1/workshop-ops/directory')
      .set(auth())
      .query({ branchId: 1, limit: 150 })
      .expect(200);
    expect(Array.isArray(dir.body.technicianIdsRecent)).toBe(true);
    expect(Array.isArray(dir.body.bayOptions)).toBe(true);
    expect(dir.body.bayCapacity).toBeGreaterThan(0);
  });

  it('Obj3: low-stock alerts and transfers list', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/inventory-parts/low-stock-alerts')
      .set(auth())
      .expect(200);
    await request(app.getHttpServer())
      .get('/api/v1/inventory-parts/transfers')
      .set(auth())
      .expect(200);
  });

  it('Obj4: invoice and warranty document endpoints', async () => {
    const { jobId } = await seedCustomerVehicleJob();
    await request(app.getHttpServer())
      .post(`/api/v1/job-cards/${jobId}/assign`)
      .set(auth())
      .send({ technicianId: 'trace-tech', bayNumber: 'T1' })
      .expect(201);
    await request(app.getHttpServer())
      .post(`/api/v1/job-cards/${jobId}/transition`)
      .set(auth('technician', 'trace-tech'))
      .send({ toStatus: 'in_progress' })
      .expect(201);
    await request(app.getHttpServer())
      .post(`/api/v1/job-cards/${jobId}/transition`)
      .set(auth('technician', 'trace-tech'))
      .send({ toStatus: 'qc_pending' })
      .expect(201);
    await request(app.getHttpServer())
      .post(`/api/v1/job-cards/${jobId}/transition`)
      .set(auth('service_manager', 'trace-mgr'))
      .send({ toStatus: 'completed', billedLaborHours: 1.5 })
      .expect(201);
    const invRes = await request(app.getHttpServer())
      .post(`/api/v1/billing-warranty/invoices/from-job-card/${jobId}`)
      .set(auth('finance', 'trace-fin'))
      .expect(201);
    const invoiceId = invRes.body.id as number;
    const htmlInv = await request(app.getHttpServer())
      .get(`/api/v1/billing-warranty/invoices/${invoiceId}/document`)
      .query({ format: 'html' })
      .set(auth('finance', 'trace-fin'))
      .expect(200);
    expect(htmlInv.text).toContain('Invoice');
    const pdfInv = await request(app.getHttpServer())
      .get(`/api/v1/billing-warranty/invoices/${invoiceId}/document`)
      .query({ format: 'pdf' })
      .set(auth('finance', 'trace-fin'))
      .expect(200);
    expect(pdfInv.headers['content-type']).toMatch(/pdf/i);
    const warRes = await request(app.getHttpServer())
      .post(`/api/v1/billing-warranty/warranty-packs/from-invoice/${invoiceId}`)
      .set(auth('finance', 'trace-fin'))
      .expect(201);
    const packId = warRes.body.id as number;
    const htmlWar = await request(app.getHttpServer())
      .get(`/api/v1/billing-warranty/warranty-packs/${packId}/document`)
      .query({ format: 'html' })
      .set(auth('finance', 'trace-fin'))
      .expect(200);
    expect(htmlWar.text).toContain('Warranty');
    const pdfWar = await request(app.getHttpServer())
      .get(`/api/v1/billing-warranty/warranty-packs/${packId}/document`)
      .query({ format: 'pdf' })
      .set(auth('finance', 'trace-fin'))
      .expect(200);
    expect(pdfWar.headers['content-type']).toMatch(/pdf/i);

    const claimRes = await request(app.getHttpServer())
      .post(`/api/v1/billing-warranty/warranty-packs/${packId}/claims`)
      .set(auth('finance', 'trace-fin'))
      .expect(201);
    const claimId = claimRes.body.id as number;
    await request(app.getHttpServer())
      .post(`/api/v1/billing-warranty/warranty-claims/${claimId}/transition`)
      .set(auth('service_manager', 'trace-mgr'))
      .send({ toStatus: 'under_review' })
      .expect(200);
    await request(app.getHttpServer())
      .post(`/api/v1/billing-warranty/warranty-claims/${claimId}/transition`)
      .set(auth('finance', 'trace-fin'))
      .send({
        toStatus: 'rejected',
        rejectionReason: 'E2E traceability rejection sample.',
      })
      .expect(200);
  });

  it('Obj5: analytics KPIs with filters and parts metrics', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/analytics-reporting/kpis')
      .query({ branchId: 1, limit: 50, offset: 0 })
      .set(auth('executive', 'trace-exec'))
      .expect(200);
    expect(res.body.kpis.partsBilledJobCoveragePercent).toBeDefined();
    expect(typeof res.body.kpis.warrantyClaimRejectionRate).toBe('number');
    expect(res.body.metricDefinitions).toBeDefined();
    expect(res.body.query?.limit).toBe(50);
  });
});
