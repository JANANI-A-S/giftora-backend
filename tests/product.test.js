import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../app.js';

test('POST /api/v1/products blocks unauthenticated creation', async () => {
  const res = await request(app).post('/api/v1/products').send({ name: 'Test Gift' });
  assert.equal(res.status, 401);
});

test('DELETE /api/v1/products/:id blocks unauthenticated deletion', async () => {
  const res = await request(app).delete('/api/v1/products/65f000000000000000000001');
  assert.equal(res.status, 401);
});
