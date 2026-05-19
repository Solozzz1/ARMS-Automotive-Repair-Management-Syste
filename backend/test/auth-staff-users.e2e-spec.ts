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

  it('allows admin to hard-delete another staff user in home branch', async () => {
    const admin = apiKeyAuth('admin', '1', 'e2e-admin-delete');
    const loginId = `e2e-hard-delete-${Date.now()}`;
    const created = await request(app.getHttpServer())
      .post('/api/v1/auth-access/admin/users')
      .set(admin)
      .send({
        loginId,
        password: 'e2e-pass-99',
        role: 'technician',
        branchId: 1,
      })
      .expect(201);
    const id = created.body.id as number;

    await request(app.getHttpServer())
      .delete(`/api/v1/auth-access/admin/users/${id}`)
      .set(admin)
      .expect(200);

    await request(app.getHttpServer())
      .get(`/api/v1/auth-access/admin/users/${id}`)
      .set(admin)
      .expect(404);
  });

  it('rejects branch admin creating or promoting elevated roles', async () => {
    const admin = apiKeyAuth('admin', '1', 'e2e-admin-no-elevated');
    const stamp = Date.now();
    await request(app.getHttpServer())
      .post('/api/v1/auth-access/admin/users')
      .set(admin)
      .send({
        loginId: `e2e-admin-cant-super-${stamp}`,
        password: 'e2e-pass-99',
        role: 'system_supervisor',
        branchId: 1,
      })
      .expect(403);

    await request(app.getHttpServer())
      .post('/api/v1/auth-access/admin/users')
      .set(admin)
      .send({
        loginId: `e2e-admin-cant-admin-${stamp}`,
        password: 'e2e-pass-99',
        role: 'admin',
        branchId: 1,
      })
      .expect(403);

    await request(app.getHttpServer())
      .post('/api/v1/auth-access/admin/users')
      .set(admin)
      .send({
        loginId: `e2e-admin-cant-fin-${stamp}`,
        password: 'e2e-pass-99',
        role: 'finance_approver',
        branchId: 1,
      })
      .expect(403);

    const superUser = apiKeyAuth('system_supervisor', '1', 'e2e-super-promo');
    const techLogin = `e2e-tech-promo-${Date.now()}`;
    const created = await request(app.getHttpServer())
      .post('/api/v1/auth-access/admin/users')
      .set(superUser)
      .send({
        loginId: techLogin,
        password: 'e2e-pass-99',
        role: 'technician',
        branchId: 1,
      })
      .expect(201);

    const techId = created.body.id as number;
    await request(app.getHttpServer())
      .patch(`/api/v1/auth-access/admin/users/${techId}`)
      .set(admin)
      .send({ role: 'system_supervisor' })
      .expect(403);

    await request(app.getHttpServer())
      .patch(`/api/v1/auth-access/admin/users/${techId}`)
      .set(admin)
      .send({ role: 'admin' })
      .expect(403);

    await request(app.getHttpServer())
      .patch(`/api/v1/auth-access/admin/users/${techId}`)
      .set(admin)
      .send({ role: 'finance_approver' })
      .expect(403);
  });

  it('rejects branch admin mutating elevated staff rows except recovery email', async () => {
    const superUser = apiKeyAuth(
      'system_supervisor',
      '1',
      'e2e-super-row-guard',
    );
    const branchAdmin = apiKeyAuth('admin', '1', 'e2e-admin-elevated-patch');

    const supLogin = `e2e-super-target-${Date.now()}`;
    const supRow = await request(app.getHttpServer())
      .post('/api/v1/auth-access/admin/users')
      .set(superUser)
      .send({
        loginId: supLogin,
        password: 'e2e-pass-99',
        role: 'system_supervisor',
        branchId: 1,
      })
      .expect(201);

    await request(app.getHttpServer())
      .patch(`/api/v1/auth-access/admin/users/${supRow.body.id as number}`)
      .set(branchAdmin)
      .send({ active: false })
      .expect(403);

    await request(app.getHttpServer())
      .patch(`/api/v1/auth-access/admin/users/${supRow.body.id as number}`)
      .set(branchAdmin)
      .send({ passwordResetEmail: 'recovery-super-e2e@example.com' })
      .expect(200);

    const adminLogin = `e2e-branch-admin-target-${Date.now()}`;
    const adminRow = await request(app.getHttpServer())
      .post('/api/v1/auth-access/admin/users')
      .set(superUser)
      .send({
        loginId: adminLogin,
        password: 'e2e-pass-99',
        role: 'admin',
        branchId: 1,
      })
      .expect(201);

    await request(app.getHttpServer())
      .patch(`/api/v1/auth-access/admin/users/${adminRow.body.id as number}`)
      .set(branchAdmin)
      .send({ password: 'e2e-new-pass-99999999' })
      .expect(403);

    await request(app.getHttpServer())
      .patch(`/api/v1/auth-access/admin/users/${adminRow.body.id as number}`)
      .set(branchAdmin)
      .send({ passwordResetEmail: 'recovery-admin-e2e@example.com' })
      .expect(200);

    const finLogin = `e2e-finance-approver-${Date.now()}`;
    const finRow = await request(app.getHttpServer())
      .post('/api/v1/auth-access/admin/users')
      .set(superUser)
      .send({
        loginId: finLogin,
        password: 'e2e-pass-99',
        role: 'finance_approver',
        branchId: 1,
      })
      .expect(201);

    await request(app.getHttpServer())
      .patch(`/api/v1/auth-access/admin/users/${finRow.body.id as number}`)
      .set(branchAdmin)
      .send({ active: false })
      .expect(403);

    await request(app.getHttpServer())
      .patch(`/api/v1/auth-access/admin/users/${finRow.body.id as number}`)
      .set(branchAdmin)
      .send({ passwordResetEmail: 'recovery-fin-e2e@example.com' })
      .expect(200);
  });

  it('rejects branch admin deleting elevated staff in home branch', async () => {
    const superUser = apiKeyAuth(
      'system_supervisor',
      '1',
      'e2e-super-del-guard',
    );
    const adminLogin = `e2e-admin-del-target-${Date.now()}`;
    const created = await request(app.getHttpServer())
      .post('/api/v1/auth-access/admin/users')
      .set(superUser)
      .send({
        loginId: adminLogin,
        password: 'e2e-pass-99',
        role: 'admin',
        branchId: 1,
      })
      .expect(201);

    const branchAdmin = apiKeyAuth('admin', '1', 'e2e-admin-cant-del-elevated');
    await request(app.getHttpServer())
      .delete(`/api/v1/auth-access/admin/users/${created.body.id as number}`)
      .set(branchAdmin)
      .expect(403);
  });

  it('rejects deleting your own staff record', async () => {
    const superUser = apiKeyAuth(
      'system_supervisor',
      '1',
      'e2e-super-no-self-del',
    );
    const loginId = `e2e-admin-self-del-${Date.now()}`;
    const created = await request(app.getHttpServer())
      .post('/api/v1/auth-access/admin/users')
      .set(superUser)
      .send({
        loginId,
        password: 'e2e-pass-99',
        role: 'admin',
        branchId: 1,
      })
      .expect(201);

    const loginRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ loginId, password: 'e2e-pass-99' })
      .expect(200);

    await request(app.getHttpServer())
      .delete(`/api/v1/auth-access/admin/users/${created.body.id as number}`)
      .set('Authorization', `Bearer ${loginRes.body.access_token as string}`)
      .expect(400);
  });
});
