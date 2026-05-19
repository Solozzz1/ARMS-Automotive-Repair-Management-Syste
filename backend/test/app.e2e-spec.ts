import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { createE2eApplication } from './bootstrap-e2e-app';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    app = await createE2eApplication();
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/api/v1')
      .expect(200)
      .expect('Hello World!');
  });

  it('/health (GET)', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/health')
      .expect(200);
    expect(res.body).toMatchObject({
      status: 'ok',
      service: 'arms-api',
      database: 'ok',
    });
  });

  it('/health/ready (GET) returns 200 when database is reachable', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/health/ready')
      .expect(200);
    expect(res.body).toMatchObject({
      status: 'ok',
      database: 'ok',
    });
  });

  it('/roadmap/modules (GET)', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/roadmap/modules')
      .expect(200);
    expect(Array.isArray(response.body)).toBe(true);
    expect(response.body.length).toBeGreaterThan(0);
  });

  it('/auth-access/session (GET) should enforce auth headers', async () => {
    const previousAllowHeaderAuth = process.env.ARMS_ALLOW_HEADER_AUTH;
    process.env.ARMS_ALLOW_HEADER_AUTH = 'true';
    await request(app.getHttpServer())
      .get('/api/v1/auth-access/session')
      .expect(401);

    try {
      const response = await request(app.getHttpServer())
        .get('/api/v1/auth-access/session')
        .set('x-arms-api-key', 'test-arms-key')
        .set('x-arms-user-id', 'u-100')
        .set('x-arms-role', 'service_manager')
        .set('x-arms-branch-id', 'branch-1')
        .expect(200);

      expect(response.body.authenticated).toBe(true);
      expect(response.body.context).toEqual({
        userId: 'u-100',
        role: 'service_manager',
        branchId: 'branch-1',
      });
    } finally {
      process.env.ARMS_ALLOW_HEADER_AUTH = previousAllowHeaderAuth;
    }
  });

  it('/auth-access/session (GET) should reject legacy header auth when disabled by env', async () => {
    const previousAllowHeaderAuth = process.env.ARMS_ALLOW_HEADER_AUTH;
    process.env.ARMS_ALLOW_HEADER_AUTH = 'false';
    try {
      await request(app.getHttpServer())
        .get('/api/v1/auth-access/session')
        .set('x-arms-api-key', 'test-arms-key')
        .set('x-arms-user-id', 'u-100')
        .set('x-arms-role', 'service_manager')
        .set('x-arms-branch-id', 'branch-1')
        .expect(401);
    } finally {
      process.env.ARMS_ALLOW_HEADER_AUTH = previousAllowHeaderAuth;
    }
  });

  it('/auth/login (POST) issues JWT and session works with Bearer', async () => {
    const login = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ loginId: 'e2e-user', password: 'e2e-pass' })
      .expect(200);

    expect(typeof login.body.access_token).toBe('string');
    expect(login.body.token_type).toBe('Bearer');

    const session = await request(app.getHttpServer())
      .get('/api/v1/auth-access/session')
      .set('Authorization', `Bearer ${login.body.access_token as string}`)
      .expect(200);

    expect(session.body.context).toEqual({
      userId: 'e2e-user',
      role: 'service_manager',
      branchId: '1',
    });
  });

  it('/auth/change-password (POST) updates password for any authenticated role', async () => {
    const login = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ loginId: 'e2e-user', password: 'e2e-pass' })
      .expect(200);
    const token = login.body.access_token as string;

    await request(app.getHttpServer())
      .post('/api/v1/auth/change-password')
      .set('Authorization', `Bearer ${token}`)
      .send({ currentPassword: 'wrong', newPassword: 'new-pass-99' })
      .expect(401);

    await request(app.getHttpServer())
      .post('/api/v1/auth/change-password')
      .set('Authorization', `Bearer ${token}`)
      .send({ currentPassword: 'e2e-pass', newPassword: 'e2e-pass-renewed' })
      .expect(200);

    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ loginId: 'e2e-user', password: 'e2e-pass' })
      .expect(401);

    const login2 = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ loginId: 'e2e-user', password: 'e2e-pass-renewed' })
      .expect(200);
    expect(login2.body.access_token).toBeDefined();

    await request(app.getHttpServer())
      .post('/api/v1/auth/change-password')
      .set('Authorization', `Bearer ${login2.body.access_token as string}`)
      .send({
        currentPassword: 'e2e-pass-renewed',
        newPassword: 'e2e-pass',
      })
      .expect(200);
  });

  it('/auth-access/admin/audit-check (GET) should enforce role policy', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/auth-access/admin/audit-check')
      .set('x-arms-api-key', 'test-arms-key')
      .set('x-arms-user-id', 'u-101')
      .set('x-arms-role', 'service_advisor')
      .set('x-arms-branch-id', 'branch-1')
      .expect(403);

    const response = await request(app.getHttpServer())
      .get('/api/v1/auth-access/admin/audit-check')
      .set('x-arms-api-key', 'test-arms-key')
      .set('x-arms-user-id', 'u-900')
      .set('x-arms-role', 'admin')
      .set('x-arms-branch-id', 'hq')
      .expect(200);

    expect(response.body.allowed).toBe(true);
    expect(response.body.auditLogged).toBe(true);
  });

  afterEach(async () => {
    if (app) {
      await app.close();
    }
  });
});
