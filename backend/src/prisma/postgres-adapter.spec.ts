// import: the postgresql adapter class, so the test can check what the helper builds.
import { PrismaPg } from '@prisma/adapter-pg';
// import: the helper and the setting under test.
import { createPostgresAdapter, DATABASE_SESSION_OPTIONS } from './postgres-adapter';

// "describe" groups the tests for one thing. here: the shared postgresql adapter helper.
// building the adapter does not open a connection, so this test needs no database.
describe('createPostgresAdapter', () => {
  // the setting must ask postgresql for utc, or stored times move by the server's time zone.
  it('asks postgresql to run every connection on utc', () => {
    expect(DATABASE_SESSION_OPTIONS).toBe('-c timezone=UTC');
  });

  // the helper gives back a real prisma adapter, ready to hand to a prisma client.
  // safety: the link here is a fake one for the test only.
  it('builds a prisma postgresql adapter', () => {
    const adapter = createPostgresAdapter('postgresql://user:password@localhost:5432/example');

    expect(adapter).toBeInstanceOf(PrismaPg);
  });
});
