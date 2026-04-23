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

  it('/health (GET)', () => {
    return request(app.getHttpServer())
      .get('/api/v1/health')
      .expect(200)
      .expect({ status: 'ok', service: 'arms-api' });
  });

  it('/roadmap/modules (GET)', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/roadmap/modules')
      .expect(200);
    expect(Array.isArray(response.body)).toBe(true);
    expect(response.body.length).toBeGreaterThan(0);
  });

  it('/auth-access/session (GET) should enforce auth headers', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/auth-access/session')
      .expect(401);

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
