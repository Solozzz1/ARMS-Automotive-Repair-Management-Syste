import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { createE2eApplication } from './bootstrap-e2e-app';

describe('BillingWarranty (e2e)', () => {
  let app: INestApplication<App>;

  const auth = (role = 'service_manager', userId = 'billing-e2e') => ({
    'x-arms-api-key': process.env.ARMS_API_KEY ?? 'test-arms-key',
    'x-arms-user-id': userId,
    'x-arms-role': role,
    'x-arms-branch-id': '1',
  });

  beforeEach(async () => {
    app = await createE2eApplication();
  });

  afterEach(async () => {
    if (app) await app.close();
  });

  async function completeJobCard(): Promise<number> {
    const customer = await request(app.getHttpServer())
      .post('/api/v1/customers')
      .set(auth())
      .send({
        branchId: 1,
        fullName: 'Billing Customer',
        phone: '+263770999888',
      })
      .expect(201);
    const vehicle = await request(app.getHttpServer())
      .post('/api/v1/vehicles')
      .set(auth())
      .send({
        customerId: customer.body.id,
        branchId: 1,
        registrationPlate: 'bill-99',
        make: 'VW',
        model: 'Golf',
      })
      .expect(201);
    const job = await request(app.getHttpServer())
      .post('/api/v1/job-cards')
      .set(auth())
      .send({
        customerId: customer.body.id,
        vehicleId: vehicle.body.id,
        branchId: 1,
        complaint: 'Service and warranty documentation test.',
      })
      .expect(201);
    const jobId = job.body.id as number;
    await request(app.getHttpServer())
      .post(`/api/v1/job-cards/${jobId}/assign`)
      .set(auth())
      .send({ technicianId: 'tech-bill', bayNumber: 'B9' })
      .expect(201);
    await request(app.getHttpServer())
      .post(`/api/v1/job-cards/${jobId}/transition`)
      .set(auth('technician', 'tech-bill'))
      .send({ toStatus: 'in_progress' })
      .expect(201);
    await request(app.getHttpServer())
      .post(`/api/v1/job-cards/${jobId}/transition`)
      .set(auth('technician', 'tech-bill'))
      .send({ toStatus: 'qc_pending' })
      .expect(201);
    await request(app.getHttpServer())
      .post(`/api/v1/job-cards/${jobId}/transition`)
      .set(auth('service_manager', 'mgr-bill'))
      .send({ toStatus: 'completed' })
      .expect(201);
    return jobId;
  }

  it('creates invoice from completed job and generates warranty pack', async () => {
    const jobCardId = await completeJobCard();
    const invoiceRes = await request(app.getHttpServer())
      .post(`/api/v1/billing-warranty/invoices/from-job-card/${jobCardId}`)
      .set(auth('finance', 'finance-e2e'))
      .expect(201);
    expect(invoiceRes.body.invoiceNumber).toContain('ARMS-INV-');
    expect(invoiceRes.body.lineItems.length).toBe(2);
    const war = await request(app.getHttpServer())
      .post(
        `/api/v1/billing-warranty/warranty-packs/from-invoice/${invoiceRes.body.id}`,
      )
      .set(auth('finance', 'finance-e2e'))
      .expect(201);
    expect(war.body.packageReference).toContain('ARMS-WAR-');
    const evidenceJson = war.body.evidenceJson;
    if (typeof evidenceJson !== 'string') {
      throw new Error('Expected evidenceJson to be a string');
    }
    const parsed = JSON.parse(evidenceJson) as { checklist: string[] };
    expect(parsed.checklist.length).toBeGreaterThan(0);
  });

  it('rejects invoice when job is not completed', async () => {
    const customer = await request(app.getHttpServer())
      .post('/api/v1/customers')
      .set(auth())
      .send({ branchId: 1, fullName: 'Open Job', phone: '+263770999777' })
      .expect(201);
    const vehicle = await request(app.getHttpServer())
      .post('/api/v1/vehicles')
      .set(auth())
      .send({
        customerId: customer.body.id,
        branchId: 1,
        registrationPlate: 'open-1',
        make: 'Ford',
        model: 'Fiesta',
      })
      .expect(201);
    const job = await request(app.getHttpServer())
      .post('/api/v1/job-cards')
      .set(auth())
      .send({
        customerId: customer.body.id,
        vehicleId: vehicle.body.id,
        branchId: 1,
        complaint: 'Still open.',
      })
      .expect(201);
    await request(app.getHttpServer())
      .post(`/api/v1/billing-warranty/invoices/from-job-card/${job.body.id}`)
      .set(auth('finance', 'finance-e2e'))
      .expect(400);
  });
});
