// this is the small seed. it adds a little demo data, enough to try the app on a fresh clone.
// run it from backend/ with: npm run seed:small
// it never deletes anything, and running it twice adds nothing new.
// safety: it refuses to run on a production or remote database.

// loads the settings of backend/.env before anything else reads them.
import 'dotenv/config';
// borrows "bcrypt", which turns a password into a hash (a scrambled form that cannot be read back).
import * as bcrypt from 'bcrypt';
// borrows the generated prisma client and the fixed words, so no word is typed by hand.
import { GroupMemberRole, Mode, PrismaClient, Role } from '../src/generated/prisma/client';
// borrows the helper that builds the database adapter with the utc setting, the same one the app uses.
import { createPostgresAdapter } from '../src/prisma/postgres-adapter';
// borrows the same hash strength the sign up route uses.
import { BCRYPT_ROUNDS } from '../src/auth/auth.service';

// one day in milliseconds.
const DAY_MS = 24 * 60 * 60 * 1000;
// these host names all mean "this computer".
const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]'];

// the three levels of a group.
const LEVELS = [
  { name: 'Beginner', description: 'New to the topic, starting from chapter 1.', sortOrder: 1 },
  { name: 'Intermediate', description: 'Knows the basics and wants to practise harder problems.', sortOrder: 2 },
  { name: 'Advanced', description: 'Comfortable with the topic and preparing for tough exam questions.', sortOrder: 3 },
];
// a few subjects to choose from.
const SUBJECTS = ['Data Structures', 'Algorithms', 'Calculus', 'Database Systems'];

// gives the database link, or stops when the database is not a local development one.
function localDatabaseUrl(): string {
  // safety: a production server must never receive demo accounts.
  if ((process.env['NODE_ENV'] ?? '').trim().toLowerCase() === 'production') {
    throw new Error('seed refused: NODE_ENV is "production".');
  }
  const url = process.env['DATABASE_URL'];
  if (!url) throw new Error('seed refused: DATABASE_URL is missing. check backend/.env.');
  // "URL" splits the link, so the host name can be checked.
  if (!LOCAL_HOSTS.includes(new URL(url).hostname.toLowerCase())) {
    throw new Error('seed refused: the database is not on this computer.');
  }
  return url;
}

// reads one account from backend/.env. the names are the same as the large seed uses.
function readAccount(prefix: 'SEED_ADMIN_1' | 'SEED_STUDENT_1' | 'SEED_STUDENT_2') {
  const name = (process.env[`${prefix}_NAME`] ?? '').trim();
  // emails are saved in small letters, exactly as the app saves them.
  const email = (process.env[`${prefix}_EMAIL`] ?? '').trim().toLowerCase();
  const password = process.env[`${prefix}_PASSWORD`] ?? '';
  // safety: passwords come only from .env, so none is written in the code. the message never prints a value.
  if (!name || !email.includes('@') || password.length < 8 || password === 'change_me_demo_only') {
    throw new Error(`seed refused: set ${prefix}_NAME, ${prefix}_EMAIL and ${prefix}_PASSWORD (8 characters or more) in backend/.env.`);
  }
  return { name, email, password };
}

// adds the data.
async function main(): Promise<void> {
  const url = localDatabaseUrl();
  // every account is read before anything is saved.
  const admin = readAccount('SEED_ADMIN_1');
  const leader = readAccount('SEED_STUDENT_1');
  const member = readAccount('SEED_STUDENT_2');
  const prisma = new PrismaClient({ adapter: createPostgresAdapter(url) });
  try {
    // "upsert" creates a row only when it is missing. "update: {}" leaves an existing row as it is.
    for (const level of LEVELS) await prisma.level.upsert({ where: { name: level.name }, update: {}, create: level });
    for (const name of SUBJECTS) await prisma.subject.upsert({ where: { name }, update: {}, create: { name } });

    // saves one account with a hashed password, unless the email is taken already.
    const saveUser = async (account: { name: string; email: string; password: string }, role: Role) =>
      prisma.user.upsert({
        where: { email: account.email },
        update: {},
        create: { name: account.name, email: account.email, role, passwordHash: await bcrypt.hash(account.password, BCRYPT_ROUNDS) },
        select: { id: true },
      });
    await saveUser(admin, Role.admin);
    const { id: leaderId } = await saveUser(leader, Role.student);
    const { id: memberId } = await saveUser(member, Role.student);

    const title = 'Data Structures Study Circle';
    if (await prisma.group.findFirst({ where: { title, leaderId } })) {
      console.log('seed: the demo group is already there. nothing else was added.');
      return;
    }
    const subject = await prisma.subject.findUniqueOrThrow({ where: { name: 'Data Structures' } });
    const level = await prisma.level.findUniqueOrThrow({ where: { name: 'Beginner' } });
    const now = Date.now();
    // one create makes the group, its two members, one coming session and two posts together.
    await prisma.group.create({
      data: {
        title,
        topic: 'Trees and graphs',
        description: 'A small demo group for trying the app.',
        subjectId: subject.id,
        levelId: level.id,
        leaderId,
        mode: Mode.online,
        maxSize: 10,
        membersCanPost: true,
        // a plain day 30 days from now.
        examDate: new Date(new Date(now + 30 * DAY_MS).toISOString().slice(0, 10)),
        members: {
          create: [
            { userId: leaderId, role: GroupMemberRole.leader },
            { userId: memberId, role: GroupMemberRole.member },
          ],
        },
        studySessions: {
          create: {
            createdBy: leaderId,
            title: 'First meeting',
            scheduledAt: new Date(now + 3 * DAY_MS),
            durationMinutes: 60,
            mode: Mode.online,
            // ".example.com" is reserved for examples, so the link leads nowhere.
            meetingLink: 'https://meet.example.com/demo',
          },
        },
        groupPosts: {
          create: [
            { authorId: leaderId, title: 'Welcome to the group', body: 'Say hello and share what you want to practise.', isPinned: true },
            { authorId: memberId, title: 'Plan for this week', body: 'Read the notes on trees before the first meeting.' },
          ],
        },
      },
    });
    console.log('seed: done. 1 admin, 2 students and 1 group are ready.');
  } finally {
    // always closes the database connection.
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  // safety: only the message is printed, so no password or database link can appear.
  console.error(error instanceof Error ? error.message.slice(-1500) : 'unknown error');
  process.exitCode = 1;
});
