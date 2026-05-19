/* eslint-disable @typescript-eslint/no-unsafe-argument -- Nest getHttpServer() typing */
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createE2eApplication } from './bootstrap-e2e-app';

type PostureBody = {
  api?: { uriVersioning?: string };
  authentication?: { model?: string };
};

type GatesBody = { gates: Array<{ id: string }> };

type AuditEventsBody = { events: unknown[] };

describe('ComplianceHardening (e2e)', () => {
  let app: INestApplication;

  const auth = (role: string, userId = 'compliance-e2e') => ({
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

  it('returns security posture and release gates for compliance readers', async () => {
    const posture = await request(app.getHttpServer())
      .get('/api/v1/compliance/security-posture')
      .set(auth('executive'))
      .expect(200);

    const postureBody = posture.body as PostureBody;
    expect(postureBody.api?.uriVersioning).toBe('v1');
    expect(postureBody.authentication?.model).toBeDefined();

    const gates = await request(app.getHttpServer())
      .get('/api/v1/compliance/release-gates')
      .set(auth('finance_approver'))
      .expect(200);

    const gatesBody = gates.body as GatesBody;
    expect(Array.isArray(gatesBody.gates)).toBe(true);
    expect(gatesBody.gates).toHaveLength(4);
    expect(gatesBody.gates.map((g) => g.id).sort()).toEqual([
      'A',
      'B',
      'C',
      'D',
    ]);
  });

  it('rejects audit event query for non-privileged roles', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/compliance/audit-events')
      .set(auth('service_advisor'))
      .expect(403);
  });

  it('returns audit events for admin', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/compliance/audit-events?limit=5')
      .set(auth('admin'))
      .expect(200);

    const auditBody = res.body as AuditEventsBody;
    expect(auditBody.events).toBeDefined();
    expect(Array.isArray(auditBody.events)).toBe(true);
  });
});
