import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { createE2eApplication } from './bootstrap-e2e-app';
import { readFirstNdjsonLine } from './first-ndjson-line';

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
    expect(kpis.body.kpis).toHaveProperty('partsBilledJobCoveragePercent');
    expect(kpis.body.kpis).toHaveProperty('invoiceTurnaroundTimeMinutes');
    expect(kpis.body).toHaveProperty('query');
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

  it('streams KPI snapshot as NDJSON', async () => {
    const first = (await readFirstNdjsonLine(
      app,
      '/api/v1/analytics-reporting/kpis/stream?limit=100',
      auth(),
    )) as {
      type?: string;
      payload?: { kpis?: { meanRepairCycleTimeMinutes?: number } };
    };
    expect(first.type).toBe('analytics');
    expect(first.payload?.kpis?.meanRepairCycleTimeMinutes).toBeDefined();
  });

  it('returns 400 for invalid from on KPI stream', async () => {
    await app.listen(0);
    const addr = app.getHttpServer().address();
    if (addr == null || typeof addr === 'string') throw new Error('address');
    const res = await fetch(
      `http://127.0.0.1:${addr.port}/api/v1/analytics-reporting/kpis/stream?from=not-a-date`,
      { headers: auth() },
    );
    expect(res.status).toBe(400);
  });
});
