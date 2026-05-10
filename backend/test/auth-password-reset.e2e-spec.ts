import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { createE2eApplication } from './bootstrap-e2e-app';

describe('Auth password reset (e2e)', () => {
  let app: INestApplication<App>;

  const apiKeyAuth = (role: string, branchId: string, userId: string) => ({
    'x-arms-api-key': process.env.ARMS_API_KEY ?? 'test-arms-key',
    'x-arms-user-id': userId,
    'x-arms-role': role,
    'x-arms-branch-id': branchId,
  });

  beforeEach(async () => {
    app = await createE2eApplication();
  });

  afterEach(async () => {
    if (app) {
      await app.close();
    }
  });

  it('POST /auth/forgot-password returns generic message without leaking account state', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/auth/forgot-password')
      .send({ loginId: 'definitely-not-a-user-xyz' })
      .expect(200);
    expect(typeof res.body.message).toBe('string');
    expect(res.body.message.length).toBeGreaterThan(10);
  });

  it('POST /auth/reset-password rejects invalid token', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/auth/reset-password')
      .send({
        token: 'a'.repeat(64),
        newPassword: 'new-pass-99',
      })
      .expect(400);
  });

  it('admin can set explicit temp password and user can log in', async () => {
    const admin = apiKeyAuth('admin', '1', 'e2e-admin-temp-pw');
    const loginId = `e2e-temp-pw-${Date.now()}`;
    const created = await request(app.getHttpServer())
      .post('/api/v1/auth-access/admin/users')
      .set(admin)
      .send({
        loginId,
        password: 'e2e-initial-99',
        role: 'technician',
        branchId: 1,
      })
      .expect(201);
    const id = created.body.id as number;

    await request(app.getHttpServer())
      .post(`/api/v1/auth-access/admin/users/${id}/set-temp-password`)
      .set(admin)
      .send({ password: 'e2e-temp-replacement-99' })
      .expect(200);

    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ loginId, password: 'e2e-temp-replacement-99' })
      .expect(200);
  });

  it('admin send-password-reset requires SMTP configuration', async () => {
    const admin = apiKeyAuth('admin', '1', 'e2e-admin-send-reset');
    const loginId = `e2e-send-reset-${Date.now()}`;
    const created = await request(app.getHttpServer())
      .post('/api/v1/auth-access/admin/users')
      .set(admin)
      .send({
        loginId,
        password: 'e2e-pass-99',
        role: 'technician',
        branchId: 1,
        passwordResetEmail: 'e2e-recovery@example.com',
      })
      .expect(201);
    const id = created.body.id as number;

    await request(app.getHttpServer())
      .post(`/api/v1/auth-access/admin/users/${id}/send-password-reset`)
      .set(admin)
      .expect(400);
  });
});
