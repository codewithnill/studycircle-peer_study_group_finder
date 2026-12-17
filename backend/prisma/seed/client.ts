// this file builds the database connection used only by the seed script.
// the nest app has its own connection in src/prisma/prisma.service.ts. the seed runs outside
// nest, so it cannot borrow that one. this is the one allowed exception to the rule
// "only prismamodule creates a database connection".

// borrows the generated prisma client. it must come from src/generated/prisma, never from @prisma/client.
import { PrismaClient } from '../../src/generated/prisma/client';
// borrows the shared helper that builds the postgresql adapter with the utc setting, the same one the app uses.
import { createPostgresAdapter } from '../../src/prisma/postgres-adapter';

// creates one prisma client for the seed script and returns it.
// the caller must call $disconnect() on it when the script ends.
export function createSeedClient(): PrismaClient {
  // read the database link from the environment. seed.ts loads backend/.env before this runs.
  const databaseUrl = process.env['DATABASE_URL'];

  // a missing link means .env was not loaded. stop with a clear message.
  if (!databaseUrl) {
    // safety: the message never prints the link. the link contains the database password.
    throw new Error('DATABASE_URL is missing. check backend/.env.');
  }

  // build the adapter with the shared helper, so the seed saves times on utc, the same way the app does.
  // without it, every seeded time would move by the time zone of the database server.
  const adapter = createPostgresAdapter(databaseUrl);

  // hand the adapter to the client and return it.
  return new PrismaClient({ adapter });
}
