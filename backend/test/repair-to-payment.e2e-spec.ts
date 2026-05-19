import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { createE2eApplication } from './bootstrap-e2e-app';

/**
 * End-to-end: intake → workshop → parts → billing → analytics.
 * Mirrors ARMS-038 core flow from the sprint backlog.
 */
describe('Repair to payment (e2e)', () => {
  let app: INestApplication<App>;

  const mgr = () => ({
    'x-arms-api-key': process.env.ARMS_API_KEY ?? 'test-arms-key',
    'x-arms-user-id': 'rtp-mgr',
    'x-arms-role': 'service_manager',
    'x-arms-branch-id': '1',
  });

  const tech = () => ({
    'x-arms-api-key': process.env.ARMS_API_KEY ?? 'test-arms-key',
    'x-arms-user-id': 'rtp-tech',
    'x-arms-role': 'technician',
    'x-arms-branch-id': '1',
  });

  const finance = () => ({
    'x-arms-api-key': process.env.ARMS_API_KEY ?? 'test-arms-key',
    'x-arms-user-id': 'rtp-fin',
    'x-arms-role': 'finance',
    'x-arms-branch-id': '1',
  });

  const exec = () => ({
    'x-arms-api-key': process.env.ARMS_API_KEY ?? 'test-arms-key',
    'x-arms-user-id': 'rtp-exec',
    'x-arms-role': 'executive',
    'x-arms-branch-id': '1',
  });

  beforeEach(async () => {
    app = await createE2eApplication();
  });

  afterEach(async () => {
    if (app) await app.close();
  });

  it('runs check-in through invoice, warranty, and KPI snapshot', async () => {
    const stamp = Date.now();

    const customer = await request(app.getHttpServer())
      .post('/api/v1/customers')
      .set(mgr())
      .send({
        branchId: 1,
        fullName: 'RTP Customer',
        phone: `+263770${String(stamp).slice(-6)}`,
      })
      .expect(201);

    const vehicle = await request(app.getHttpServer())
      .post('/api/v1/vehicles')
      .set(mgr())
      .send({
        customerId: customer.body.id,
        branchId: 1,
        registrationPlate: `rtp-${stamp}`,
        make: 'Honda',
        model: 'Fit',
      })
      .expect(201);

    const job = await request(app.getHttpServer())
      .post('/api/v1/job-cards')
      .set(mgr())
      .send({
        customerId: customer.body.id,
        vehicleId: vehicle.body.id,
        branchId: 1,
        complaint: 'Full repair-to-payment flow test.',
      })
      .expect(201);
    const jobId = job.body.id as number;

    const part = await request(app.getHttpServer())
      .post('/api/v1/inventory-parts/parts')
      .set(mgr())
      .send({
        partNumber: `rtp-part-${stamp}`,
        name: 'Brake pad set',
        unitCost: 20,
      })
      .expect(201);

    await request(app.getHttpServer())
      .post('/api/v1/inventory-parts/stock')
      .set(mgr())
      .send({
        branchId: 1,
        partId: part.body.id,
        quantityOnHand: 50,
        reorderLevel: 5,
      })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/api/v1/job-cards/${jobId}/assign`)
      .set(mgr())
      .send({ technicianId: 'rtp-tech', bayNumber: 'R1' })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/api/v1/job-cards/${jobId}/transition`)
      .set(tech())
      .send({ toStatus: 'in_progress' })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/api/v1/job-cards/${jobId}/part-issues`)
      .set(mgr())
      .send({ partId: part.body.id, quantity: 2 })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/api/v1/job-cards/${jobId}/transition`)
      .set(tech())
      .send({ toStatus: 'qc_pending' })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/api/v1/job-cards/${jobId}/transition`)
      .set(mgr())
      .send({ toStatus: 'completed', billedLaborHours: 1.5 })
      .expect(201);

    const invoiceRes = await request(app.getHttpServer())
      .post(`/api/v1/billing-warranty/invoices/from-job-card/${jobId}`)
      .set(finance())
      .expect(201);

    expect(invoiceRes.body.invoiceNumber).toContain('ARMS-INV-');
    const partLines = (invoiceRes.body.lineItems as Array<{ lineType: string }>).filter(
      (l) => l.lineType === 'parts',
    );
    expect(partLines.length).toBeGreaterThanOrEqual(1);

    await request(app.getHttpServer())
      .post(`/api/v1/billing-warranty/invoices/${invoiceRes.body.id}/approve`)
      .set(finance())
      .expect(200);

    const war = await request(app.getHttpServer())
      .post(
        `/api/v1/billing-warranty/warranty-packs/from-invoice/${invoiceRes.body.id}`,
      )
      .set(finance())
      .expect(201);
    expect(war.body.packageReference).toContain('ARMS-WAR-');

    const kpis = await request(app.getHttpServer())
      .get('/api/v1/analytics-reporting/kpis')
      .query({ branchId: 1, limit: 200 })
      .set(exec())
      .expect(200);

    expect(kpis.body.snapshot.invoicesIssued).toBeGreaterThanOrEqual(0);
    expect(kpis.body.kpis).toHaveProperty('invoiceTurnaroundTimeMinutes');

    const regCsv = await request(app.getHttpServer())
      .get('/api/v1/analytics-reporting/finance/invoices-register.csv')
      .query({ branchId: 1, limit: 50 })
      .set(finance())
      .expect(200);
    expect(regCsv.text).toContain(invoiceRes.body.invoiceNumber);
  });
});
