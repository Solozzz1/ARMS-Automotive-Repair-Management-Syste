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
    const stamp = Date.now();
    const customer = await request(app.getHttpServer())
      .post('/api/v1/customers')
      .set(auth())
      .send({
        branchId: 1,
        fullName: 'Billing Customer',
        phone: `+263770${String(stamp).slice(-6)}`,
      })
      .expect(201);
    const vehicle = await request(app.getHttpServer())
      .post('/api/v1/vehicles')
      .set(auth())
      .send({
        customerId: customer.body.id,
        branchId: 1,
        registrationPlate: `bill-${stamp}`,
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
      .send({ toStatus: 'completed', billedLaborHours: 2 })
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
    expect(invoiceRes.body.lineItems.length).toBeGreaterThanOrEqual(1);
    expect(invoiceRes.body.lineItems[0].lineType).toBe('labor');
    expect(Number(invoiceRes.body.lineItems[0].quantity)).toBe(2);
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

  it('issues distinct invoice numbers for multiple completed jobs', async () => {
    const jobA = await completeJobCard();
    const jobB = await completeJobCard();
    const invA = await request(app.getHttpServer())
      .post(`/api/v1/billing-warranty/invoices/from-job-card/${jobA}`)
      .set(auth('finance', 'finance-e2e'))
      .expect(201);
    const invB = await request(app.getHttpServer())
      .post(`/api/v1/billing-warranty/invoices/from-job-card/${jobB}`)
      .set(auth('finance', 'finance-e2e'))
      .expect(201);
    expect(invA.body.invoiceNumber).toMatch(/^ARMS-INV-/);
    expect(invB.body.invoiceNumber).toMatch(/^ARMS-INV-/);
    expect(invA.body.invoiceNumber).not.toBe(invB.body.invoiceNumber);
    expect(invA.body.id).not.toBe(invB.body.id);
  });

  it('approves an issued invoice for finance roles', async () => {
    const jobCardId = await completeJobCard();
    const invoiceRes = await request(app.getHttpServer())
      .post(`/api/v1/billing-warranty/invoices/from-job-card/${jobCardId}`)
      .set(auth('finance', 'finance-e2e'))
      .expect(201);
    const invoiceId = invoiceRes.body.id as number;
    await request(app.getHttpServer())
      .post(`/api/v1/billing-warranty/invoices/${invoiceId}/approve`)
      .set(auth('finance', 'finance-e2e'))
      .expect(200);
    const inv = await request(app.getHttpServer())
      .get(`/api/v1/billing-warranty/invoices/${invoiceId}`)
      .set(auth('finance', 'finance-e2e'))
      .expect(200);
    expect(inv.body.status).toBe('approved');
  });

  it('adds invoice lines from issued parts', async () => {
    const customer = await request(app.getHttpServer())
      .post('/api/v1/customers')
      .set(auth())
      .send({
        branchId: 1,
        fullName: 'Parts Bill Customer',
        phone: '+263770999001',
      })
      .expect(201);
    const vehicle = await request(app.getHttpServer())
      .post('/api/v1/vehicles')
      .set(auth())
      .send({
        customerId: customer.body.id,
        branchId: 1,
        registrationPlate: `bill-p-${Date.now()}`,
        make: 'Toyota',
        model: 'Corolla',
      })
      .expect(201);
    const job = await request(app.getHttpServer())
      .post('/api/v1/job-cards')
      .set(auth())
      .send({
        customerId: customer.body.id,
        vehicleId: vehicle.body.id,
        branchId: 1,
        complaint: 'Parts billing line test.',
      })
      .expect(201);
    const jobId = job.body.id as number;

    const part = await request(app.getHttpServer())
      .post('/api/v1/inventory-parts/parts')
      .set(auth())
      .send({
        partNumber: `e2e-bill-part-${jobId}`,
        name: 'Test filter',
        unitCost: 10,
      })
      .expect(201);
    await request(app.getHttpServer())
      .post('/api/v1/inventory-parts/stock')
      .set(auth())
      .send({
        branchId: 1,
        partId: part.body.id,
        quantityOnHand: 20,
        reorderLevel: 2,
      })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/api/v1/job-cards/${jobId}/assign`)
      .set(auth())
      .send({ technicianId: 'tech-parts', bayNumber: 'P1' })
      .expect(201);
    await request(app.getHttpServer())
      .post(`/api/v1/job-cards/${jobId}/transition`)
      .set(auth('technician', 'tech-parts'))
      .send({ toStatus: 'in_progress' })
      .expect(201);
    await request(app.getHttpServer())
      .post(`/api/v1/job-cards/${jobId}/part-issues`)
      .set(auth())
      .send({ partId: part.body.id, quantity: 3 })
      .expect(201);
    await request(app.getHttpServer())
      .post(`/api/v1/job-cards/${jobId}/transition`)
      .set(auth('technician', 'tech-parts'))
      .send({ toStatus: 'qc_pending' })
      .expect(201);
    await request(app.getHttpServer())
      .post(`/api/v1/job-cards/${jobId}/transition`)
      .set(auth('service_manager', 'mgr-bill'))
      .send({ toStatus: 'completed', billedLaborHours: 1 })
      .expect(201);

    const invoiceRes = await request(app.getHttpServer())
      .post(`/api/v1/billing-warranty/invoices/from-job-card/${jobId}`)
      .set(auth('finance', 'finance-e2e'))
      .expect(201);
    const lines = invoiceRes.body.lineItems as Array<{
      lineType: string;
      lineTotal: string;
      quantity: string;
    }>;
    expect(lines.length).toBeGreaterThanOrEqual(2);
    const partLines = lines.filter((l) => l.lineType === 'parts');
    expect(partLines.length).toBeGreaterThanOrEqual(1);
    expect(Number(partLines[0].lineTotal)).toBe(30);
  });

  it('runs full billing UI pipeline: load by job, detail, approve, pack, documents, warranty claim', async () => {
    const jobCardId = await completeJobCard();
    const financeAuth = auth('finance', 'finance-e2e');

    await request(app.getHttpServer())
      .get(`/api/v1/billing-warranty/invoices/by-job-card/${jobCardId}`)
      .set(financeAuth)
      .expect(200)
      .expect((res) => {
        expect(res.body?.id ?? null).toBeNull();
      });

    const invoiceRes = await request(app.getHttpServer())
      .post(`/api/v1/billing-warranty/invoices/from-job-card/${jobCardId}`)
      .set(financeAuth)
      .expect(201);
    const invoiceId = invoiceRes.body.id as number;

    const byJob = await request(app.getHttpServer())
      .get(`/api/v1/billing-warranty/invoices/by-job-card/${jobCardId}`)
      .set(financeAuth)
      .expect(200);
    expect(byJob.body.id).toBe(invoiceId);

    const detail = await request(app.getHttpServer())
      .get(`/api/v1/billing-warranty/invoices/${invoiceId}`)
      .set(financeAuth)
      .expect(200);
    expect(detail.body.lineItems.length).toBeGreaterThanOrEqual(1);

    await request(app.getHttpServer())
      .post(`/api/v1/billing-warranty/invoices/${invoiceId}/approve`)
      .set(financeAuth)
      .expect(200);
    const approved = await request(app.getHttpServer())
      .get(`/api/v1/billing-warranty/invoices/${invoiceId}`)
      .set(financeAuth)
      .expect(200);
    expect(approved.body.status).toBe('approved');

    const war = await request(app.getHttpServer())
      .post(`/api/v1/billing-warranty/warranty-packs/from-invoice/${invoiceId}`)
      .set(financeAuth)
      .expect(201);
    const packId = war.body.id as number;

    const packByInv = await request(app.getHttpServer())
      .get(`/api/v1/billing-warranty/warranty-packs/by-invoice/${invoiceId}`)
      .set(financeAuth)
      .expect(200);
    expect(packByInv.body.id).toBe(packId);

    const htmlInv = await request(app.getHttpServer())
      .get(`/api/v1/billing-warranty/invoices/${invoiceId}/document`)
      .query({ format: 'html' })
      .set(financeAuth)
      .expect(200);
    expect(htmlInv.text).toContain('Invoice');

    const pdfInv = await request(app.getHttpServer())
      .get(`/api/v1/billing-warranty/invoices/${invoiceId}/document`)
      .query({ format: 'pdf' })
      .set(financeAuth)
      .expect(200);
    expect(pdfInv.headers['content-type']).toMatch(/pdf/i);

    const htmlWar = await request(app.getHttpServer())
      .get(`/api/v1/billing-warranty/warranty-packs/${packId}/document`)
      .query({ format: 'html' })
      .set(financeAuth)
      .expect(200);
    expect(htmlWar.text).toContain('Warranty');

    const pdfWar = await request(app.getHttpServer())
      .get(`/api/v1/billing-warranty/warranty-packs/${packId}/document`)
      .query({ format: 'pdf' })
      .set(financeAuth)
      .expect(200);
    expect(pdfWar.headers['content-type']).toMatch(/pdf/i);

    const claimRes = await request(app.getHttpServer())
      .post(`/api/v1/billing-warranty/warranty-packs/${packId}/claims`)
      .set(financeAuth)
      .expect(201);
    const claimId = claimRes.body.id as number;
    expect(claimRes.body.status).toBe('submitted');

    const packWithClaim = await request(app.getHttpServer())
      .get(`/api/v1/billing-warranty/warranty-packs/${packId}`)
      .set(financeAuth)
      .expect(200);
    expect(packWithClaim.body.claims?.[0]?.id).toBe(claimId);

    await request(app.getHttpServer())
      .post(`/api/v1/billing-warranty/warranty-claims/${claimId}/transition`)
      .set(auth('service_manager', 'mgr-bill'))
      .send({ toStatus: 'under_review' })
      .expect(200);

    const approvedClaim = await request(app.getHttpServer())
      .post(`/api/v1/billing-warranty/warranty-claims/${claimId}/transition`)
      .set(financeAuth)
      .send({ toStatus: 'approved' })
      .expect(200);
    expect(approvedClaim.body.status).toBe('approved');
  });

  it('rejects warranty claim without rejection reason', async () => {
    const jobCardId = await completeJobCard();
    const financeAuth = auth('finance', 'finance-e2e');
    const invoiceRes = await request(app.getHttpServer())
      .post(`/api/v1/billing-warranty/invoices/from-job-card/${jobCardId}`)
      .set(financeAuth)
      .expect(201);
    const war = await request(app.getHttpServer())
      .post(
        `/api/v1/billing-warranty/warranty-packs/from-invoice/${invoiceRes.body.id}`,
      )
      .set(financeAuth)
      .expect(201);
    const claimRes = await request(app.getHttpServer())
      .post(`/api/v1/billing-warranty/warranty-packs/${war.body.id}/claims`)
      .set(financeAuth)
      .expect(201);
    await request(app.getHttpServer())
      .post(`/api/v1/billing-warranty/warranty-claims/${claimRes.body.id}/transition`)
      .set(auth('service_manager', 'mgr-bill'))
      .send({ toStatus: 'under_review' })
      .expect(200);
    await request(app.getHttpServer())
      .post(`/api/v1/billing-warranty/warranty-claims/${claimRes.body.id}/transition`)
      .set(financeAuth)
      .send({ toStatus: 'rejected' })
      .expect(400);
  });

  it('voids invoice and allows re-issue for the same job card', async () => {
    const jobCardId = await completeJobCard();
    const finance = auth('finance', 'finance-e2e');
    const invoiceRes = await request(app.getHttpServer())
      .post(`/api/v1/billing-warranty/invoices/from-job-card/${jobCardId}`)
      .set(finance)
      .expect(201);
    const invoiceId = invoiceRes.body.id as number;

    await request(app.getHttpServer())
      .post(`/api/v1/billing-warranty/invoices/${invoiceId}/void`)
      .set(finance)
      .expect(200);

    const voided = await request(app.getHttpServer())
      .get(`/api/v1/billing-warranty/invoices/${invoiceId}`)
      .set(finance)
      .expect(200);
    expect(voided.body.status).toBe('void');

    await request(app.getHttpServer())
      .get(`/api/v1/billing-warranty/invoices/by-job-card/${jobCardId}`)
      .set(finance)
      .expect(200)
      .expect((res) => {
        expect(res.body?.id ?? null).toBeNull();
      });

    const reissue = await request(app.getHttpServer())
      .post(`/api/v1/billing-warranty/invoices/from-job-card/${jobCardId}`)
      .set(finance)
      .expect(201);
    expect(reissue.body.id).not.toBe(invoiceId);
    expect(reissue.body.status).toBe('issued');
  });

  it('rejects warranty pack for void invoice', async () => {
    const jobCardId = await completeJobCard();
    const finance = auth('finance', 'finance-e2e');
    const invoiceRes = await request(app.getHttpServer())
      .post(`/api/v1/billing-warranty/invoices/from-job-card/${jobCardId}`)
      .set(finance)
      .expect(201);
    const invoiceId = invoiceRes.body.id as number;
    await request(app.getHttpServer())
      .post(`/api/v1/billing-warranty/invoices/${invoiceId}/void`)
      .set(finance)
      .expect(200);
    await request(app.getHttpServer())
      .post(`/api/v1/billing-warranty/warranty-packs/from-invoice/${invoiceId}`)
      .set(finance)
      .expect(400);
  });

  it('blocks void when warranty claim is under review', async () => {
    const jobCardId = await completeJobCard();
    const finance = auth('finance', 'finance-e2e');
    const invoiceRes = await request(app.getHttpServer())
      .post(`/api/v1/billing-warranty/invoices/from-job-card/${jobCardId}`)
      .set(finance)
      .expect(201);
    const invoiceId = invoiceRes.body.id as number;
    const war = await request(app.getHttpServer())
      .post(`/api/v1/billing-warranty/warranty-packs/from-invoice/${invoiceId}`)
      .set(finance)
      .expect(201);
    const claimRes = await request(app.getHttpServer())
      .post(`/api/v1/billing-warranty/warranty-packs/${war.body.id}/claims`)
      .set(finance)
      .expect(201);
    await request(app.getHttpServer())
      .post(
        `/api/v1/billing-warranty/warranty-claims/${claimRes.body.id}/transition`,
      )
      .set(finance)
      .send({ toStatus: 'under_review' })
      .expect(200);
    await request(app.getHttpServer())
      .post(`/api/v1/billing-warranty/invoices/${invoiceId}/void`)
      .set(finance)
      .expect(400);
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
