import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { createE2eApplication } from './bootstrap-e2e-app';

describe('InventoryParts (e2e)', () => {
  let app: INestApplication<App>;

  /** Admin is org-wide so this flow can seed stock on multiple branches. */
  const authHeaders = () => ({
    'x-arms-api-key': process.env.ARMS_API_KEY ?? 'test-arms-key',
    'x-arms-user-id': 'parts-user-1',
    'x-arms-role': 'admin',
    'x-arms-branch-id': '1',
  });

  beforeEach(async () => {
    app = await createE2eApplication();
  });

  afterEach(async () => {
    if (app) await app.close();
  });

  it('part catalog, stock alert, and transfer workflow', async () => {
    const createdPart = await request(app.getHttpServer())
      .post('/api/v1/inventory-parts/parts')
      .set(authHeaders())
      .send({
        partNumber: 'oil-filter-001',
        name: 'Oil Filter',
        unitCost: 12.5,
      })
      .expect(201);
    expect(createdPart.body.partNumber).toBe('OIL-FILTER-001');

    await request(app.getHttpServer())
      .post('/api/v1/inventory-parts/stock')
      .set(authHeaders())
      .send({
        branchId: 1,
        partId: createdPart.body.id,
        quantityOnHand: 2,
        reorderLevel: 4,
      })
      .expect(201);

    await request(app.getHttpServer())
      .post('/api/v1/inventory-parts/stock')
      .set(authHeaders())
      .send({
        branchId: 2,
        partId: createdPart.body.id,
        quantityOnHand: 10,
        reorderLevel: 3,
      })
      .expect(201);

    const lowStock = await request(app.getHttpServer())
      .get('/api/v1/inventory-parts/low-stock-alerts')
      .set(authHeaders())
      .query({ branchId: 1 })
      .expect(200);
    expect(lowStock.body.length).toBeGreaterThanOrEqual(1);

    const transfer = await request(app.getHttpServer())
      .post('/api/v1/inventory-parts/transfers')
      .set(authHeaders())
      .send({
        partId: createdPart.body.id,
        sourceBranchId: 2,
        destinationBranchId: 1,
        quantity: 3,
      })
      .expect(201);
    expect(transfer.body.status).toBe('requested');

    await request(app.getHttpServer())
      .post(`/api/v1/inventory-parts/transfers/${transfer.body.id}/transition`)
      .set(authHeaders())
      .send({ toStatus: 'approved' })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/api/v1/inventory-parts/transfers/${transfer.body.id}/transition`)
      .set(authHeaders())
      .send({ toStatus: 'completed' })
      .expect(201);

    const stockAfter = await request(app.getHttpServer())
      .get('/api/v1/inventory-parts/stock')
      .set(authHeaders())
      .expect(200);

    const branch1 = stockAfter.body.find(
      (row: { branchId: number; partId: number }) =>
        row.branchId === 1 && row.partId === createdPart.body.id,
    );
    const branch2 = stockAfter.body.find(
      (row: { branchId: number; partId: number }) =>
        row.branchId === 2 && row.partId === createdPart.body.id,
    );
    expect(branch1.quantityOnHand).toBe(5);
    expect(branch2.quantityOnHand).toBe(7);
  });
});
