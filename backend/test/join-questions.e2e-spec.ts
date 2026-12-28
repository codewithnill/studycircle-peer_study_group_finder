// imports the type of a built nestjs app.
import type { INestApplication } from '@nestjs/common';
// imports supertest. it sends http requests to the app in memory.
import request from 'supertest';
import type { App } from 'supertest/types';
// imports the database client type and the fixed words from the schema.
import {
  GroupMemberRole,
  GroupMemberStatus,
  GroupStatus,
  Mode,
  PrismaClient,
  Role,
} from '../src/generated/prisma/client';
// imports the test helpers.
import { cleanDatabase, createTestPrisma } from './support/clean-database';
import { createTestApp } from './support/create-test-app';
import { LoggedInAccount, registerAndLogin } from './support/login-helper';

// safety: made-up passwords for the empty test database only.
const PASSWORD = 'Correct-horse-9';
const account = (key: string) => ({ name: `${key} person`, email: `${key}@example.com`, password: PASSWORD });

// two questions used by most tests.
const QUESTIONS = ['Which topic is hard for you?', 'How often can you study?'];

// these tests check every rule of the join questions from the outside.
describe('join questions (e2e)', () => {
  let prisma: PrismaClient;
  let app: INestApplication<App>;
  let subjectId: number;
  let leader: LoggedInAccount;
  let student: LoggedInAccount;

  // sends one call as a person. "as" is the account, and "body" is optional.
  function call(method: 'get' | 'post' | 'patch', path: string, as: LoggedInAccount, body?: object) {
    const test = request(app.getHttpServer())[method](`/api/v1${path}`).set('Cookie', as.cookie);
    return body ? test.send(body) : test;
  }

  // makes a group through the real create route, and gives back its id.
  async function createGroup(extra: object = {}): Promise<number> {
    const res = await call('post', '/groups', leader, {
      title: 'Graph Theory Prep',
      subject_id: subjectId,
      description: 'Made by the test.',
      mode: Mode.online,
      max_size: 5,
      questions: QUESTIONS,
      ...extra,
    }).expect(201);
    return res.body.data.id as number;
  }

  // the group's questions as the leader reads them.
  async function readQuestions(groupId: number): Promise<{ id: number; question: string }[]> {
    const res = await call('get', `/groups/${groupId}/join-questions`, leader).expect(200);
    return res.body.data as { id: number; question: string }[];
  }

  // builds a full set of answers for the group's current questions.
  async function answersFor(groupId: number) {
    const questions = await readQuestions(groupId);
    return { answers: questions.map((q, index) => ({ question_id: q.id, answer: `Answer ${index + 1}` })) };
  }

  // the student asks to join with all answers, and gets back the new request.
  async function ask(groupId: number) {
    const body = await answersFor(groupId);
    const res = await call('post', `/groups/${groupId}/join-requests`, student, body).expect(201);
    return res.body.data as { id: number; answers: { id: number; question: string; answer: string }[] };
  }

  // adds a person to a group straight in the database.
  async function addMember(groupId: number, userId: number) {
    await prisma.groupMember.create({
      data: { groupId, userId, role: GroupMemberRole.member, status: GroupMemberStatus.active },
    });
  }

  beforeAll(() => {
    prisma = createTestPrisma();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  beforeEach(async () => {
    await cleanDatabase(prisma);
    app = await createTestApp();
    subjectId = (await prisma.subject.create({ data: { name: 'Data Structures' } })).id;
    leader = await registerAndLogin(app, account('leader'));
    student = await registerAndLogin(app, account('student'));
  });

  afterEach(async () => {
    await app.close();
  });

  // safety: all three new routes need a login.
  it('gives 401 without a cookie', async () => {
    const server = app.getHttpServer();
    await request(server).get('/api/v1/groups/1/join-questions').expect(401);
    await request(server).patch('/api/v1/join-requests/1/answers').send({}).expect(401);
    await request(server).get('/api/v1/admin/groups/1/join-questions').expect(401);
  });

  describe('create and edit', () => {
    it('saves the questions in order, trimmed, and allows a group with none', async () => {
      const groupId = await createGroup({ questions: ['  First question?  ', 'Second question?'] });
      expect((await readQuestions(groupId)).map((q) => q.question)).toEqual(['First question?', 'Second question?']);

      const emptyId = await createGroup({ questions: undefined });
      expect(await readQuestions(emptyId)).toEqual([]);
    });

    it('refuses more than 5 questions and bad lengths, on create and edit', async () => {
      const groupId = await createGroup();
      const six = Array.from({ length: 6 }, (_, index) => `Question ${index}`);
      for (const questions of [six, ['abcd'], ['a'.repeat(201)], null]) {
        const body = { title: 'T group', subject_id: subjectId, description: 'd', mode: 'online', max_size: 5 };
        const created = await call('post', '/groups', leader, { ...body, questions }).expect(400);
        expect(created.body.errors[0].field).toBe('questions');
        await call('patch', `/groups/${groupId}`, leader, { questions }).expect(400);
      }
      expect(await prisma.group.count()).toBe(1);
      expect(await readQuestions(groupId)).toHaveLength(2);
    });

    it('replaces, keeps, and removes the list', async () => {
      const groupId = await createGroup();
      const before = await readQuestions(groupId);

      // the same list, or no list, keeps the same ids.
      await call('patch', `/groups/${groupId}`, leader, { questions: QUESTIONS }).expect(200);
      await call('patch', `/groups/${groupId}`, leader, { title: 'New title' }).expect(200);
      expect(await readQuestions(groupId)).toEqual(before);

      await call('patch', `/groups/${groupId}`, leader, { questions: ['Only one now?'] }).expect(200);
      expect((await readQuestions(groupId)).map((q) => q.question)).toEqual(['Only one now?']);

      await call('patch', `/groups/${groupId}`, leader, { questions: [] }).expect(200);
      expect(await readQuestions(groupId)).toEqual([]);
    });

    it('refuses a member and a non-member who try to change the questions', async () => {
      const groupId = await createGroup();
      const member = await registerAndLogin(app, account('member'));
      await addMember(groupId, member.id);

      await call('patch', `/groups/${groupId}`, member, { questions: [] }).expect(403);
      await call('patch', `/groups/${groupId}`, student, { questions: [] }).expect(403);
      expect(await readQuestions(groupId)).toHaveLength(2);
    });
  });

  describe('who can read the questions', () => {
    it('lets a student who can join read them, and nobody else but the leader', async () => {
      const groupId = await createGroup();
      const member = await registerAndLogin(app, account('member'));
      await addMember(groupId, member.id);
      const path = `/groups/${groupId}/join-questions`;

      const res = await call('get', path, student).expect(200);
      expect(res.body.data.map((q: { question: string }) => q.question)).toEqual(QUESTIONS);
      await call('get', path, member).expect(403);

      // a waiting student sees their own answers elsewhere.
      await ask(groupId);
      await call('get', path, student).expect(409);
    });

    it('hides them for a full, closed, archived, removed, or unknown group', async () => {
      const fullId = await createGroup({ max_size: 2 });
      const member = await registerAndLogin(app, account('member'));
      await addMember(fullId, member.id);
      await call('get', `/groups/${fullId}/join-questions`, student).expect(409);

      for (const status of [GroupStatus.closed, GroupStatus.archived, GroupStatus.removed]) {
        const id = await createGroup();
        await prisma.group.update({ where: { id }, data: { status } });
        await call('get', `/groups/${id}/join-questions`, student).expect(404);
      }
      await call('get', '/groups/99999/join-questions', student).expect(404);
    });
  });

  describe('sending a request', () => {
    it('saves the answers, and shows them to the student and the leader', async () => {
      const groupId = await createGroup();
      const sent = await ask(groupId);
      expect(sent.answers.map((a) => [a.question, a.answer])).toEqual([
        [QUESTIONS[0], 'Answer 1'],
        [QUESTIONS[1], 'Answer 2'],
      ]);

      const mine = await call('get', '/users/me/join-requests', student).expect(200);
      expect(mine.body.data[0].answers).toEqual(sent.answers);
      const list = await call('get', `/groups/${groupId}/join-requests`, leader).expect(200);
      expect(list.body.data[0].answers).toEqual(sent.answers);
    });

    it('needs every answer, refuses old questions, and saves nothing then', async () => {
      const groupId = await createGroup();
      const full = await answersFor(groupId);
      const path = `/groups/${groupId}/join-requests`;

      await call('post', path, student, {}).expect(400);
      await call('post', path, student, { answers: [full.answers[0]] }).expect(400);
      await call('post', path, student, {
        answers: [full.answers[0], { ...full.answers[1], answer: '   ' }],
      }).expect(400);

      // the leader changes the questions while the student is filling the form.
      await call('patch', `/groups/${groupId}`, leader, { questions: ['A new question?'] }).expect(200);
      const stale = await call('post', path, student, full).expect(409);
      expect(stale.body.message).toBe('The questions have changed. Please reload');
      expect(await prisma.joinRequest.count()).toBe(0);
      expect(await prisma.joinRequestAnswer.count()).toBe(0);
    });

    it('keeps the old question text after the leader edits or removes it', async () => {
      const groupId = await createGroup();
      const sent = await ask(groupId);
      await call('patch', `/groups/${groupId}`, leader, { questions: [] }).expect(200);

      const list = await call('get', `/groups/${groupId}/join-requests`, leader).expect(200);
      expect(list.body.data[0].answers).toEqual(sent.answers);
    });
  });

  describe('editing my answers', () => {
    it('changes only the named answer while pending', async () => {
      const groupId = await createGroup();
      const sent = await ask(groupId);

      const res = await call('patch', `/join-requests/${sent.id}/answers`, student, {
        answers: [{ id: sent.answers[1].id, answer: '  Every day  ' }],
      }).expect(200);

      expect(res.body.data.answers.map((a: { answer: string }) => a.answer)).toEqual(['Answer 1', 'Every day']);
    });

    it.each(['approve', 'reject', 'cancel'])('refuses an edit after %s, and keeps the answers', async (action) => {
      const groupId = await createGroup();
      const sent = await ask(groupId);
      const actor = action === 'cancel' ? student : leader;
      const body = action === 'reject' ? { reason: 'Not this time' } : {};
      await call('post', `/join-requests/${sent.id}/${action}`, actor, body).expect(200);

      const res = await call('patch', `/join-requests/${sent.id}/answers`, student, {
        answers: [{ id: sent.answers[0].id, answer: 'Too late' }],
      }).expect(409);
      expect(res.body.message).toBe('This request has already been answered');

      // the student can still view them.
      const mine = await call('get', '/users/me/join-requests', student).expect(200);
      expect(mine.body.data[0].answers).toEqual(sent.answers);
    });

    it('refuses the leader, a stranger, an answer of another request, and bad input', async () => {
      const groupId = await createGroup();
      const sent = await ask(groupId);
      const other = await ask(await createGroup());
      const stranger = await registerAndLogin(app, account('stranger'));
      const path = `/join-requests/${sent.id}/answers`;
      const body = { answers: [{ id: sent.answers[0].id, answer: 'Changed' }] };

      await call('patch', path, leader, body).expect(404);
      await call('patch', path, stranger, body).expect(404);
      // one good answer and one from another request: nothing is saved.
      await call('patch', path, student, {
        answers: [body.answers[0], { id: other.answers[0].id, answer: 'Changed' }],
      }).expect(400);
      await call('patch', path, student, { answers: [] }).expect(400);
      expect(await prisma.joinRequestAnswer.count({ where: { answer: 'Changed' } })).toBe(0);
    });
  });

  describe('the admin', () => {
    it('views the questions, a removed group included, and a student cannot', async () => {
      const groupId = await createGroup();
      const admin = await registerAndLogin(app, account('admin'));
      await prisma.user.update({ where: { id: admin.id }, data: { role: Role.admin } });
      const login = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: 'admin@example.com', password: PASSWORD })
        .expect(200);
      const cookies = login.headers['set-cookie'] as unknown as string[];
      const adminAccount = { id: admin.id, cookie: cookies.map((line) => line.split(';')[0]).join('; ') };
      await prisma.group.update({ where: { id: groupId }, data: { status: GroupStatus.removed } });

      const res = await call('get', `/admin/groups/${groupId}/join-questions`, adminAccount).expect(200);
      expect(res.body.data.map((q: { question: string }) => q.question)).toEqual(QUESTIONS);
      await call('get', '/admin/groups/99999/join-questions', adminAccount).expect(404);
      await call('get', `/admin/groups/${groupId}/join-questions`, student).expect(403);
    });
  });
});
