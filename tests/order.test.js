import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../app.js';

test('POST /api/v1/orders rejects unauthenticated requests', async () => {
  const res = await request(app).post('/api/v1/orders').send({});
  assert.equal(res.status, 401);
});

test('GET /api/v1/users rejects unauthenticated access to admin user list', async () => {
  const res = await request(app).get('/api/v1/users');
  assert.equal(res.status, 401);
});
