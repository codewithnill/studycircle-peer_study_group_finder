// these tests check that the swagger page describes every route of the real app.

// borrows the type of a built nestjs app.
import type { INestApplication } from '@nestjs/common';
// borrows supertest, which sends requests to the app in memory.
import request from 'supertest';
// borrows the server type that supertest expects.
import type { App } from 'supertest/types';
// borrows the helper that builds the test app.
import { createTestApp } from './support/create-test-app';
// borrows the builder of the page and the written descriptions.
import { buildApiDocument, setupApiDocs } from '../src/docs/api-docs';
import { API_GROUPS } from '../src/docs/api-routes';

// one route as it appears on the page.
interface Operation {
  operationId: string;
  summary?: string;
  responses: Record<string, unknown>;
}

describe('api docs (e2e)', () => {
  let app: INestApplication<App>;
  let operations: Operation[];

  // one app is enough, because these tests change no data.
  beforeAll(async () => {
    app = await createTestApp();
    // every method of every address, in one flat list.
    operations = Object.values(buildApiDocument(app).paths).flatMap((item) => Object.values(item) as Operation[]);
  });

  afterAll(async () => {
    await app.close();
  });

  // a new route without an entry in api-routes.ts is caught here.
  it('describes every route', () => {
    expect(operations.filter((operation) => !operation.summary).map((operation) => operation.operationId)).toEqual([]);
  });

  // an entry for a route that no longer exists is caught here.
  it('has no description without a route', () => {
    const ids = new Set(operations.map((operation) => operation.operationId));
    const written = API_GROUPS.flatMap((group) => Object.keys(group.routes).map((name) => `${group.controller.name}_${name}`));

    expect(written.filter((id) => !ids.has(id))).toEqual([]);
  });

  // every route can be refused by the rate limit.
  it('lists 429 on every route', () => {
    expect(operations.every((operation) => '429' in operation.responses)).toBe(true);
  });

  // safety: the page exists only after setupapidocs, which main.ts calls only when the settings allow it.
  it('is not served until it is switched on', async () => {
    await request(app.getHttpServer()).get('/api/docs').expect(404);
  });

  it('is served after it is switched on', async () => {
    const other = await createTestApp();
    setupApiDocs(other);

    await request(other.getHttpServer()).get('/api/docs-json').expect(200);
    await other.close();
  });
});
