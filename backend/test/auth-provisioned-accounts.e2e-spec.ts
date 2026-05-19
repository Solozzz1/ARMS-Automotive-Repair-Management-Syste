import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { createE2eApplication } from './bootstrap-e2e-app';

/** Matches ensure-* scripts and CreateArmsUserDto minimum length. */
const PROVISIONED_E2E_PASSWORD = 'Provision-e2e-99!';

const SUPER_LOGIN = 'e2e-provisioned-super';
const BRANCH_ADMIN_LOGIN = 'e2e-provisioned-branch-admin';

function apiKeyAuth(role: string, branchId: string, userId: string) {
  return {
    'x-arms-api-key': process.env.ARMS_API_KEY ?? 'test-arms-key',
    'x-arms-user-id': userId,
    'x-arms-role': role,
    'x-arms-branch-id': branchId,
  };
}

describe('Provisioned accounts: JWT login (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    app = await createE2eApplication();
    const seedAuth = apiKeyAuth(
      'system_supervisor',
      '1',
      'e2e-provisioned-seed',
    );

    for (const body of [
      {
        loginId: SUPER_LOGIN,
        password: PROVISIONED_E2E_PASSWORD,
        role: 'system_supervisor',
        branchId: 1,
        active: true,
      },
      {
        loginId: BRANCH_ADMIN_LOGIN,
        password: PROVISIONED_E2E_PASSWORD,
        role: 'admin',
        branchId: 1,
        active: true,
      },
    ]) {
      const res = await request(app.getHttpServer())
        .post('/api/v1/auth-access/admin/users')
        .set(seedAuth)
        .send(body);
      if (res.status !== 201 && res.status !== 409) {
        throw new Error(
          `Failed to provision ${body.loginId}: HTTP ${res.status} ${res.text}`,
        );
      }
    }
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  it('super-admin pattern: login returns system_supervisor JWT and staff admin access', async () => {
    const loginRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ loginId: SUPER_LOGIN, password: PROVISIONED_E2E_PASSWORD })
      .expect(200);

    expect(loginRes.body.user?.role).toBe('system_supervisor');
    expect(loginRes.body.access_token).toBeDefined();

    const authz = { Authorization: `Bearer ${loginRes.body.access_token}` };

    await request(app.getHttpServer())
      .get('/api/v1/auth-access/session')
      .set(authz)
      .expect(200);

    await request(app.getHttpServer())
      .get('/api/v1/auth-access/admin/users')
      .set(authz)
      .expect(200);

    await request(app.getHttpServer())
      .get('/api/v1/compliance/audit-events')
      .query({ limit: 1 })
      .set(authz)
      .expect(200);
  });

  it('branch-admin pattern: login returns admin JWT and staff list (branch-scoped policy)', async () => {
    const loginRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        loginId: BRANCH_ADMIN_LOGIN,
        password: PROVISIONED_E2E_PASSWORD,
      })
      .expect(200);

    expect(loginRes.body.user?.role).toBe('admin');
    expect(loginRes.body.user?.branchId).toBe('1');

    const authz = { Authorization: `Bearer ${loginRes.body.access_token}` };

    await request(app.getHttpServer())
      .get('/api/v1/auth-access/admin/users')
      .set(authz)
      .expect(200);

    await request(app.getHttpServer())
      .get('/api/v1/branches')
      .set(authz)
      .expect(200);
  });
});
