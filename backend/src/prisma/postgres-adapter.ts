// import: the postgresql adapter. prisma 7 needs an adapter to talk to postgresql.
import { PrismaPg } from '@prisma/adapter-pg';

// the extra setting sent to postgresql when a connection opens: "run this connection on utc time".
// "-c timezone=UTC" is the same as running "SET TIME ZONE 'UTC'" at the start of every connection.
// why it is needed:
// prisma sends every date and time to postgresql as plain text with no time zone, like "2026-12-17 08:46:39".
// postgresql reads such text in the time zone of the connection. without this setting, the connection uses
// the zone of the database server (Asia/Dhaka on a computer in bangladesh), so 08:46 utc was saved as 08:46 dhaka time,
// which is 6 hours too early. reading it back made the same mistake the other way, so the app looked right,
// but every stored time was wrong for every other tool (dbeaver, sql with now(), a server in another country).
// with the connection on utc, the text prisma sends and the stored moment always mean the same thing.
export const DATABASE_SESSION_OPTIONS = '-c timezone=UTC';

// builds the postgresql adapter for one database link, always with the utc setting above.
// every place that opens a database connection uses this one function (the app, the seed, and the e2e tests),
// so the time zone rule can never be forgotten in one of them.
// safety: the link holds the database password. it is passed straight in and never printed.
export function createPostgresAdapter(connectionString: string): PrismaPg {
  // "options" is a postgresql connection setting. the pg driver sends it to the server when the connection opens.
  return new PrismaPg({ connectionString, options: DATABASE_SESSION_OPTIONS });
}
