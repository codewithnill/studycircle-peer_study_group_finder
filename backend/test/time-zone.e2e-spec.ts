// imports the type of a built nestjs app, so the variable below has a clear type.
import type { INestApplication } from '@nestjs/common';
// imports the server type that supertest expects, so the app type matches the other e2e files.
import type { App } from 'supertest/types';
// imports the prisma client type.
import { PrismaClient } from '../src/generated/prisma/client';
// imports the app's own database service, so the test can ask the app's real connection.
import { PrismaService } from '../src/prisma/prisma.service';
// imports the helpers that build the test database client and empty every table.
import { cleanDatabase, createTestPrisma } from './support/clean-database';
// imports the helper that builds the test app with the same setup as the real server.
import { createTestApp } from './support/create-test-app';

// the most a stored time may differ from the real time, in seconds. a few seconds pass between the write and the check.
// the old bug moved every time by 6 hours (21600 seconds), so 60 seconds is far enough to tell the two apart.
const ALLOWED_DRIFT_SECONDS = 60;

// these tests prove that every database connection runs on utc time, so a stored time is the true moment.
// before the fix, a database server on Dhaka time stored every time 6 hours too early. the app read it back
// 6 hours late, so the api looked right, but dbeaver and any sql that used now() saw the wrong time.
describe('database time zone (e2e)', () => {
  // the test database client. it reads rows back with plain sql.
  let prisma: PrismaClient;
  // a fresh app for every test.
  let app: INestApplication<App>;
  // the app's own database connection, taken from the running app.
  let appPrisma: PrismaService;

  // runs once before all tests. builds the test database client. the guard runs inside the helper.
  beforeAll(() => {
    prisma = createTestPrisma();
  });

  // runs once after all tests. closes the connection, so jest can exit cleanly.
  afterAll(async () => {
    await prisma.$disconnect();
  });

  // runs before each test: empty every table and build a fresh app.
  beforeEach(async () => {
    await cleanDatabase(prisma);
    app = await createTestApp();
    // app.get() asks nestjs for the one PrismaService it created, the same connection every route uses.
    appPrisma = app.get(PrismaService);
  });

  // runs after each test. closes the app and its own database connection.
  afterEach(async () => {
    await app.close();
  });

  // the setting itself: both the app's connection and the test client run on utc.
  it('runs the app connection and the test connection on utc', async () => {
    // current_setting('TimeZone') is a postgres function that gives the time zone of this connection.
    const appRows = await appPrisma.$queryRaw<{ tz: string }[]>`SELECT current_setting('TimeZone') AS tz`;
    const testRows = await prisma.$queryRaw<{ tz: string }[]>`SELECT current_setting('TimeZone') AS tz`;

    expect(appRows[0].tz).toBe('UTC');
    expect(testRows[0].tz).toBe('UTC');
  });

  // a time the app saves is the true moment: postgres's own clock agrees with it.
  it('stores a time saved by the app as the true moment', async () => {
    // created_at gets the time of the write from prisma.
    const subject = await appPrisma.subject.create({ data: { name: 'Time zone check' } });
    // a fixed moment, saved through the app connection.
    const fixed = new Date('2026-01-01T00:00:00.000Z');
    const user = await appPrisma.user.create({
      data: {
        name: 'Time Check',
        email: 'time-check@example.com',
        // safety: a made-up value. this account can never log in, and the test database is wiped before every test.
        passwordHash: 'not-a-real-hash',
        emailVerifiedAt: fixed,
      },
    });

    // ask postgres how far the stored created_at is from its own clock (now()), in seconds.
    // "::float8" makes postgres send a plain number instead of a decimal text.
    const drift = await prisma.$queryRaw<{ seconds: number }[]>`
      SELECT ABS(EXTRACT(EPOCH FROM (now() - created_at)))::float8 AS seconds FROM subjects WHERE id = ${subject.id}`;
    expect(drift[0].seconds).toBeLessThan(ALLOWED_DRIFT_SECONDS);

    // ask postgres whether the stored fixed moment is exactly midnight utc on 1 january 2026.
    const same = await prisma.$queryRaw<{ same: boolean }[]>`
      SELECT email_verified_at = '2026-01-01T00:00:00Z'::timestamptz AS same FROM users WHERE id = ${user.id}`;
    expect(same[0].same).toBe(true);
  });

  // a time written with plain sql (like a dbeaver change with now()) is read by the app as the true moment.
  // this is the case that broke "Mark as completed" in the manual tests before the fix.
  it('reads a time written with now() in sql as the true moment', async () => {
    const user = await appPrisma.user.create({
      data: { name: 'Time Check', email: 'time-check@example.com', passwordHash: 'not-a-real-hash' },
    });

    // write the time with postgres's own clock, the way a person would in dbeaver.
    await prisma.$executeRaw`UPDATE users SET email_verified_at = now() WHERE id = ${user.id}`;

    // read it back through the app connection and compare it with the clock of this test.
    const row = await appPrisma.user.findUniqueOrThrow({ where: { id: user.id }, select: { emailVerifiedAt: true } });
    const driftSeconds = Math.abs(Date.now() - (row.emailVerifiedAt as Date).getTime()) / 1000;
    expect(driftSeconds).toBeLessThan(ALLOWED_DRIFT_SECONDS);
  });
});
