import request from 'supertest';
import { createApp } from '../../../src/app';

describe('tenant isolation middleware', () => {
  const app = createApp();

  it('rejects requests without x-tenant-id header', async () => {
    const res = await request(app).get('/api/roles');
    expect(res.status).toBe(400);
  });

  it('rejects when body tenant differs from header', async () => {
    const res = await request(app)
      .post('/api/users')
      .set('x-tenant-id', 'tenant-a')
      .send({ tenantId: 'tenant-b', email: 'x@test.com', displayName: 'X' });
    expect(res.status).toBe(403);
  });
});
