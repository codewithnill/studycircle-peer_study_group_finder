// these tests check the request id from the outside, on the same app setup as the real server.

// borrows the type of a built nestjs app.
import type { INestApplication } from '@nestjs/common';
// borrows supertest, which sends requests to the app in memory.
import request from 'supertest';
// borrows the server type that supertest expects.
import type { App } from 'supertest/types';
// borrows the helper that builds the test app.
import { createTestApp } from './support/create-test-app';

// the shape of a random id.
const ID_SHAPE = /^[0-9a-f-]{36}$/;

describe('request id (e2e)', () => {
  let app: INestApplication<App>;

  // one app is enough, because these tests change no data.
  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  // success and error replies both carry an id, and each one is new.
  it('sends a new id on every reply, errors too', async () => {
    const ok = await request(app.getHttpServer()).get('/api/v1').expect(200);
    const missing = await request(app.getHttpServer()).get('/api/v1/nothing-here').expect(404);

    // header names are all lowercase in the test reply.
    expect(ok.headers['x-request-id']).toMatch(ID_SHAPE);
    expect(missing.headers['x-request-id']).toMatch(ID_SHAPE);
    expect(ok.headers['x-request-id']).not.toBe(missing.headers['x-request-id']);
  });

  // the frontend runs on another origin, so the browser must be told that it may read the header.
  it('lets the frontend read the header', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1')
      .set('Origin', String(process.env['FRONTEND_URL']).replace(/\/+$/, ''))
      .expect(200);

    expect(res.headers['access-control-expose-headers']).toContain('X-Request-Id');
  });
});
