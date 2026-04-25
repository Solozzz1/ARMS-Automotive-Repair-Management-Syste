import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { createE2eApplication } from './bootstrap-e2e-app';
import { readFirstNdjsonLine } from './first-ndjson-line';

describe('JobCards + WorkshopOps (e2e)', () => {
  let app: INestApplication<App>;

  const authHeaders = (overrides?: Record<string, string>) => ({
    'x-arms-api-key': process.env.ARMS_API_KEY ?? 'test-arms-key',
    'x-arms-user-id': 'e2e-manager',
    'x-arms-role': 'service_manager',
    'x-arms-branch-id': '1',
    ...(overrides ?? {}),
  });

  beforeEach(async () => {
    app = await createE2eApplication();
  });

  afterEach(async () => {
    if (app) {
      await app.close();
    }
  });

  it('should execute create -> assign -> in_progress flow', async () => {
    const customer = await request(app.getHttpServer())
      .post('/api/v1/customers')
      .set(authHeaders())
      .send({ branchId: 1, fullName: 'Card Flow', phone: '+263770123123' })
      .expect(201);

    const vehicle = await request(app.getHttpServer())
      .post('/api/v1/vehicles')
      .set(authHeaders())
      .send({
        customerId: customer.body.id,
        branchId: 1,
        registrationPlate: 'flow-123',
        make: 'Mazda',
        model: 'Demio',
      })
      .expect(201);

    const created = await request(app.getHttpServer())
      .post('/api/v1/job-cards')
      .set(authHeaders())
      .send({
        customerId: customer.body.id,
        vehicleId: vehicle.body.id,
        branchId: 1,
        priority: 'high',
        complaint: 'Engine warning light and intermittent stalling.',
      })
      .expect(201);

    expect(created.body.status).toBe('open');
    expect(created.body.cardNumber).toContain('ARMS-JC-');

    const assigned = await request(app.getHttpServer())
      .post(`/api/v1/job-cards/${created.body.id}/assign`)
      .set(authHeaders())
      .send({ technicianId: 'tech-1', bayNumber: 'b2' })
      .expect(201);

    expect(assigned.body.status).toBe('assigned');
    expect(assigned.body.technicianId).toBe('tech-1');
    expect(assigned.body.bayNumber).toBe('B2');

    const started = await request(app.getHttpServer())
      .post(`/api/v1/job-cards/${created.body.id}/transition`)
      .set(
        authHeaders({
          'x-arms-role': 'technician',
          'x-arms-user-id': 'tech-1',
        }),
      )
      .send({ toStatus: 'in_progress', comment: 'Diagnostics started' })
      .expect(201);

    expect(started.body.status).toBe('in_progress');

    await request(app.getHttpServer())
      .post(`/api/v1/job-cards/${created.body.id}/transition`)
      .set(
        authHeaders({
          'x-arms-role': 'technician',
          'x-arms-user-id': 'tech-1',
        }),
      )
      .send({ toStatus: 'completed' })
      .expect(400);

    const dashboard = await request(app.getHttpServer())
      .get('/api/v1/workshop-ops/dashboard')
      .set(authHeaders())
      .query({ branchId: 1, limit: 100 })
      .expect(200);

    expect(dashboard.body.statusCounts.in_progress).toBeGreaterThanOrEqual(1);
    expect(Array.isArray(dashboard.body.activeQueue)).toBe(true);
    expect(dashboard.body.meta?.jobSampleLimit).toBe(100);
    expect(dashboard.body.meta?.jobRowsLoaded).toBeGreaterThan(0);
  });

  it('streams workshop dashboard as NDJSON', async () => {
    const first = (await readFirstNdjsonLine(
      app,
      '/api/v1/workshop-ops/dashboard/stream?branchId=1&limit=50',
      authHeaders(),
    )) as { type?: string; payload?: { meta?: { jobSampleLimit?: number } } };
    expect(first.type).toBe('dashboard');
    expect(first.payload?.meta?.jobSampleLimit).toBe(50);
  });
});
