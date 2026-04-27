import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { createE2eApplication } from './bootstrap-e2e-app';

describe('Auth staff users admin (e2e)', () => {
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

  it('rejects staff user list for non-admin roles', async () => {
    const tech = apiKeyAuth('technician', '1', 'e2e-tech-staff');
    await request(app.getHttpServer())
      .get('/api/v1/auth-access/admin/users')
      .set(tech)
      .expect(403);
  });

  it('allows admin to list, create, and update staff users', async () => {
    const admin = apiKeyAuth('admin', '1', 'e2e-admin-staff');
    const listBefore = await request(app.getHttpServer())
      .get('/api/v1/auth-access/admin/users')
      .set(admin)
      .expect(200);
    expect(Array.isArray(listBefore.body)).toBe(true);

    const loginId = `e2e-new-staff-${Date.now()}`;
    const created = await request(app.getHttpServer())
      .post('/api/v1/auth-access/admin/users')
      .set(admin)
      .send({
        loginId,
        password: 'e2e-pass-99',
        role: 'parts_team',
        branchId: 1,
        active: true,
      })
      .expect(201);
    expect(created.body.loginId).toBe(loginId);
    expect(created.body.role).toBe('parts_team');
    expect(created.body).not.toHaveProperty('passwordHash');

    const one = await request(app.getHttpServer())
      .get(`/api/v1/auth-access/admin/users/${created.body.id as number}`)
      .set(admin)
      .expect(200);
    expect(one.body.loginId).toBe(loginId);

    const updated = await request(app.getHttpServer())
      .patch(`/api/v1/auth-access/admin/users/${created.body.id as number}`)
      .set(admin)
      .send({ active: false })
      .expect(200);
    expect(updated.body.active).toBe(false);

    const filtered = await request(app.getHttpServer())
      .get('/api/v1/auth-access/admin/users')
      .query({ branchId: '1' })
      .set(admin)
      .expect(200);
    expect(
      filtered.body.some((u: { loginId: string }) => u.loginId === loginId),
    ).toBe(true);
  });

  it('rejects duplicate loginId and invalid branch', async () => {
    const admin = apiKeyAuth('admin', '1', 'e2e-admin-staff-dup');
    const loginId = `e2e-dup-staff-${Date.now()}`;
    await request(app.getHttpServer())
      .post('/api/v1/auth-access/admin/users')
      .set(admin)
      .send({
        loginId,
        password: 'e2e-pass-99',
        role: 'technician',
        branchId: 1,
      })
      .expect(201);

    await request(app.getHttpServer())
      .post('/api/v1/auth-access/admin/users')
      .set(admin)
      .send({
        loginId,
        password: 'other-pass-99',
        role: 'technician',
        branchId: 1,
      })
      .expect(409);

    await request(app.getHttpServer())
      .post('/api/v1/auth-access/admin/users')
      .set(admin)
      .send({
        loginId: `e2e-bad-branch-${Date.now()}`,
        password: 'e2e-pass-99',
        role: 'technician',
        branchId: 99999,
      })
      .expect(400);
  });

  it('limits branch admin staff management to home branch', async () => {
    const adminB1 = apiKeyAuth('admin', '1', 'e2e-admin-b1-scope');
    const superUser = apiKeyAuth('system_supervisor', '1', 'e2e-super-staff');

    await request(app.getHttpServer())
      .post('/api/v1/auth-access/admin/users')
      .set(adminB1)
      .send({
        loginId: `e2e-admin-no-b2-${Date.now()}`,
        password: 'e2e-pass-99',
        role: 'technician',
        branchId: 2,
      })
      .expect(403);

    await request(app.getHttpServer())
      .get('/api/v1/auth-access/admin/users')
      .query({ branchId: '2' })
      .set(adminB1)
      .expect(403);

    const loginB2 = `e2e-staff-b2-${Date.now()}`;
    const createdB2 = await request(app.getHttpServer())
      .post('/api/v1/auth-access/admin/users')
      .set(superUser)
      .send({
        loginId: loginB2,
        password: 'e2e-pass-99',
        role: 'technician',
        branchId: 2,
      })
      .expect(201);

    await request(app.getHttpServer())
      .get(`/api/v1/auth-access/admin/users/${createdB2.body.id as number}`)
      .set(adminB1)
      .expect(404);
  });
});
