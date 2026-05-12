import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { createE2eApplication } from './bootstrap-e2e-app';

describe('CustomerVehicle (e2e)', () => {
  let app: INestApplication<App>;

  const authHeaders = () => ({
    'x-arms-api-key': process.env.ARMS_API_KEY ?? 'test-arms-key',
    'x-arms-user-id': 'e2e-customer',
    'x-arms-role': 'service_manager',
    'x-arms-branch-id': '1',
  });

  beforeEach(async () => {
    app = await createE2eApplication();
  });

  afterEach(async () => {
    if (app) {
      await app.close();
    }
  });

  it('branches, customer CRUD, vehicle CRUD, search, cross-branch profile', async () => {
    const branchesRes = await request(app.getHttpServer())
      .get('/api/v1/branches')
      .set(authHeaders())
      .expect(200);
    expect(branchesRes.body.length).toBeGreaterThanOrEqual(2);
    const hqId = branchesRes.body.find(
      (b: { code: string }) => b.code === 'HQ',
    )?.id;
    expect(hqId).toBe(1);

    const createCustomer = await request(app.getHttpServer())
      .post('/api/v1/customers')
      .set(authHeaders())
      .send({
        branchId: 1,
        fullName: 'Jane Motorist',
        phone: '+263771234567',
        email: 'jane@example.com',
      })
      .expect(201);
    const customerId = createCustomer.body.id as number;
    expect(customerId).toBeGreaterThan(0);

    const getCustomer = await request(app.getHttpServer())
      .get(`/api/v1/customers/${customerId}`)
      .set(authHeaders())
      .expect(200);
    expect(getCustomer.body.fullName).toBe('Jane Motorist');
    expect(getCustomer.body.vehicles).toEqual([]);

    const createVehicle = await request(app.getHttpServer())
      .post('/api/v1/vehicles')
      .set(authHeaders())
      .send({
        customerId,
        branchId: 1,
        registrationPlate: 'abc-123',
        vin: '1HGBH41JXMN109186',
        make: 'Toyota',
        model: 'Corolla',
        year: 2020,
      })
      .expect(201);
    expect(createVehicle.body.registrationPlate).toBe('ABC-123');

    const searchCustomer = await request(app.getHttpServer())
      .get('/api/v1/customers/search')
      .query({ q: '771234' })
      .set(authHeaders())
      .expect(200);
    expect(
      searchCustomer.body.some((c: { id: number }) => c.id === customerId),
    ).toBe(true);

    const profile = await request(app.getHttpServer())
      .get(`/api/v1/customers/cross-branch/${customerId}`)
      .set(authHeaders())
      .expect(200);
    expect(profile.body.registeredBranches.length).toBeGreaterThanOrEqual(1);
    expect(profile.body.vehicles.length).toBe(1);

    const searchVehicle = await request(app.getHttpServer())
      .get('/api/v1/vehicles/search')
      .query({ q: 'abc' })
      .set(authHeaders())
      .expect(200);
    expect(
      searchVehicle.body.some(
        (v: { id: number }) => v.id === createVehicle.body.id,
      ),
    ).toBe(true);
  });

  it('rejects vehicle duplicate plate at same branch', async () => {
    const cust = await request(app.getHttpServer())
      .post('/api/v1/customers')
      .set(authHeaders())
      .send({ branchId: 1, fullName: 'Dup Test', phone: '+263770000001' })
      .expect(201);

    await request(app.getHttpServer())
      .post('/api/v1/vehicles')
      .set(authHeaders())
      .send({
        customerId: cust.body.id,
        branchId: 1,
        registrationPlate: 'dup-1',
        make: 'Ford',
        model: 'Ranger',
      })
      .expect(201);

    await request(app.getHttpServer())
      .post('/api/v1/vehicles')
      .set(authHeaders())
      .send({
        customerId: cust.body.id,
        branchId: 1,
        registrationPlate: 'dup-1',
        make: 'Ford',
        model: 'Ranger',
      })
      .expect(409);
  });

  const execHeaders = () => ({
    'x-arms-api-key': process.env.ARMS_API_KEY ?? 'test-arms-key',
    'x-arms-user-id': 'e2e-admin-cv',
    'x-arms-role': 'admin',
    'x-arms-branch-id': '1',
  });

  it('service history lists jobs across branches for branch user with touchpoint', async () => {
    const suffix = Date.now();
    const mgr = authHeaders();
    const custRes = await request(app.getHttpServer())
      .post('/api/v1/customers')
      .set(mgr)
      .send({
        branchId: 1,
        fullName: 'Cross-Branch History',
        phone: `+263778${String(suffix).slice(-8)}`,
      })
      .expect(201);
    const customerId = custRes.body.id as number;
    const vehRes = await request(app.getHttpServer())
      .post('/api/v1/vehicles')
      .set(mgr)
      .send({
        customerId,
        branchId: 1,
        registrationPlate: `xb-${suffix}`.slice(0, 24),
        make: 'Mazda',
        model: 'CX-5',
      })
      .expect(201);
    const vehicleId = vehRes.body.id as number;
    const job1 = await request(app.getHttpServer())
      .post('/api/v1/job-cards')
      .set(mgr)
      .send({
        customerId,
        vehicleId,
        branchId: 1,
        complaint: 'Job at HQ branch.',
      })
      .expect(201);

    await request(app.getHttpServer())
      .patch(`/api/v1/customers/${customerId}`)
      .set(execHeaders())
      .send({ branchId: 2 })
      .expect(200);
    await request(app.getHttpServer())
      .patch(`/api/v1/vehicles/${vehicleId}`)
      .set(execHeaders())
      .send({ branchId: 2 })
      .expect(200);

    const job2 = await request(app.getHttpServer())
      .post('/api/v1/job-cards')
      .set(execHeaders())
      .send({
        customerId,
        vehicleId,
        branchId: 2,
        complaint: 'Job at second branch.',
      })
      .expect(201);

    const hist = await request(app.getHttpServer())
      .get(`/api/v1/customers/${customerId}/service-history`)
      .set(mgr)
      .expect(200);
    expect(hist.body.jobBranchFilterApplied).toBeNull();
    const ids = hist.body.timeline.map((r: { jobCard: { id: number } }) => r.jobCard.id);
    expect(ids).toContain(job1.body.id);
    expect(ids).toContain(job2.body.id);
  });

  it('customer and vehicle service-history include job cards', async () => {
    const suffix = Date.now();
    const cust = await request(app.getHttpServer())
      .post('/api/v1/customers')
      .set(authHeaders())
      .send({
        branchId: 1,
        fullName: 'Service History E2E',
        phone: `+263779${String(suffix).slice(-8)}`,
      })
      .expect(201);
    const veh = await request(app.getHttpServer())
      .post('/api/v1/vehicles')
      .set(authHeaders())
      .send({
        customerId: cust.body.id,
        branchId: 1,
        registrationPlate: `sh-${suffix}`.slice(0, 24),
        make: 'Honda',
        model: 'Civic',
      })
      .expect(201);
    const job = await request(app.getHttpServer())
      .post('/api/v1/job-cards')
      .set(authHeaders())
      .send({
        customerId: cust.body.id,
        vehicleId: veh.body.id,
        branchId: 1,
        complaint: 'E2E unified service history.',
      })
      .expect(201);
    const byCustomer = await request(app.getHttpServer())
      .get(`/api/v1/customers/${cust.body.id}/service-history`)
      .set(authHeaders())
      .expect(200);
    expect(Array.isArray(byCustomer.body.timeline)).toBe(true);
    expect(
      byCustomer.body.timeline.some(
        (row: { jobCard: { id: number } }) => row.jobCard.id === job.body.id,
      ),
    ).toBe(true);
    const byVehicle = await request(app.getHttpServer())
      .get(`/api/v1/vehicles/${veh.body.id}/service-history`)
      .set(authHeaders())
      .expect(200);
    expect(byVehicle.body.scope).toBe('vehicle');
    expect(
      byVehicle.body.timeline.some(
        (row: { jobCard: { id: number } }) => row.jobCard.id === job.body.id,
      ),
    ).toBe(true);
  });
});
