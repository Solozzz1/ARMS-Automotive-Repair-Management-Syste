import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { createE2eApplication } from './bootstrap-e2e-app';

describe('AnalyticsReporting (e2e)', () => {
  let app: INestApplication<App>;

  const auth = (role = 'executive', userId = 'analytics-e2e') => ({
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

  it('returns KPI payload and branch summaries', async () => {
    const kpis = await request(app.getHttpServer())
      .get('/api/v1/analytics-reporting/kpis')
      .set(auth())
      .expect(200);

    expect(kpis.body.kpis).toBeDefined();
    expect(kpis.body.kpis).toHaveProperty('meanRepairCycleTimeMinutes');
    expect(kpis.body.kpis).toHaveProperty('bayUtilizationPercentage');
    expect(kpis.body.kpis).toHaveProperty('partsStockOutIncidenceRate');
    expect(kpis.body.kpis).toHaveProperty('invoiceTurnaroundTimeMinutes');
    expect(kpis.body.kpis).toHaveProperty('userAdoptionByRole');

    const branches = await request(app.getHttpServer())
      .get('/api/v1/analytics-reporting/branches')
      .set(auth())
      .expect(200);

    expect(Array.isArray(branches.body)).toBe(true);
    expect(branches.body.length).toBeGreaterThan(0);
    expect(branches.body[0]).toHaveProperty('branchCode');
    expect(branches.body[0]).toHaveProperty('kpis');
  });
});

