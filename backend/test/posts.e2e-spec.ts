// imports the type of a built nestjs app, so the variable below has a clear type.
import type { INestApplication } from '@nestjs/common';
// imports supertest. it sends http requests to the app in memory and checks the replies.
import request from 'supertest';
// imports the server type that supertest expects.
import type { App } from 'supertest/types';
// imports the prisma client type, the type tools, and the fixed words the test needs.
// safety: the fixed words come from the generated client and are never typed by hand.
import {
  GroupMemberRole,
  GroupMemberStatus,
  GroupStatus,
  Mode,
  Prisma,
  PrismaClient,
  UserStatus,
} from '../src/generated/prisma/client';
// imports the helpers that build the test database client and empty every table.
import { cleanDatabase, createTestPrisma } from './support/clean-database';
// imports the helper that builds the test app with the same setup as the real server.
import { createTestApp } from './support/create-test-app';
// imports the helper that registers and logs in a test account through the real routes.
import { LoggedInAccount, registerAndLogin } from './support/login-helper';

// the exact messages the frontend relies on. they are written out on purpose,
// so a changed message makes this test fail and forces a decision.
const UNAUTHENTICATED_MESSAGE = 'Please log in to continue';
const GROUP_NOT_FOUND_MESSAGE = 'This group does not exist';
const LEADER_ONLY_MESSAGE = 'Only the group leader can do this';
const TOO_MANY_REQUESTS_MESSAGE = 'Too many requests. Please try again later';
const POST_NOT_FOUND_MESSAGE = 'This post does not exist';
const MEMBERS_CANNOT_POST_MESSAGE = 'Only the group leader can post in this group';
const AUTHOR_ONLY_MESSAGE = 'Only the author can edit this post';
const DELETE_NOT_ALLOWED_MESSAGE = 'Only the author or the group leader can delete this post';
const PIN_LIMIT_MESSAGE = 'A group can have at most 3 pinned posts. Unpin one first';
const GROUP_ARCHIVED_MESSAGE = 'Posts cannot be changed in an archived group';

// the test accounts. each test uses at most four, because register and login allow five per minute.
// safety: these are made-up passwords for the empty test database only.
const LEADER = { name: 'Group Leader', email: 'leader@example.com', password: 'correct-horse-9' };
const MEMBER = { name: 'Group Member', email: 'member@example.com', password: 'correct-horse-9' };
const SECOND = { name: 'Second Member', email: 'second@example.com', password: 'correct-horse-9' };
const STRANGER = { name: 'Stranger Student', email: 'stranger@example.com', password: 'correct-horse-9' };

// the exact keys of one post, sorted a to z.
// safety: no author_id on its own, no email, no deleted_at.
const POST_KEYS = [
  'author',
  'author_role',
  'body',
  'can_delete',
  'can_edit',
  'created_at',
  'group_id',
  'id',
  'is_pinned',
  'title',
  'updated_at',
];

// builds the three-key error body, so each check reads in one short line.
function errorBody(statusCode: number, message: string) {
  return { status_code: statusCode, message, errors: [] };
}

// these tests check the post routes from the outside, the same way the frontend will call them.
describe('post routes (e2e)', () => {
  // the test database client. it sets up states and reads rows back.
  let prisma: PrismaClient;
  // a fresh app for every test. a fresh app also means fresh rate limit counts.
  let app: INestApplication<App>;
  // an active subject, made fresh for every test.
  let subjectId: number;

  // makes a group and its leader row straight in the test database, and gives back the new group id.
  async function seedGroup(
    leaderId: number,
    data: Partial<Prisma.GroupUncheckedCreateInput> = {},
  ): Promise<number> {
    const group = await prisma.group.create({
      data: {
        title: 'Graph Theory Prep',
        subjectId,
        leaderId,
        description: 'Made by the test.',
        mode: Mode.online,
        maxSize: 5,
        ...data,
      },
      select: { id: true },
    });
    await prisma.groupMember.create({
      data: { groupId: group.id, userId: leaderId, role: GroupMemberRole.leader, status: GroupMemberStatus.active },
    });
    return group.id;
  }

  // adds a person to a group straight in the test database, as an active member.
  async function addMember(groupId: number, userId: number) {
    await prisma.groupMember.create({
      data: { groupId, userId, role: GroupMemberRole.member, status: GroupMemberStatus.active },
    });
  }

  // makes a post straight in the test database, and gives back the new post id.
  // "createdAt" can be set, so the order tests do not depend on how fast the computer is.
  async function seedPost(
    groupId: number,
    authorId: number,
    data: Partial<Prisma.GroupPostUncheckedCreateInput> = {},
  ): Promise<number> {
    const post = await prisma.groupPost.create({
      data: { groupId, authorId, body: 'Seeded post', ...data },
      select: { id: true },
    });
    return post.id;
  }

  // the routes, called through the real app as the given person.
  function createPost(account: LoggedInAccount, groupId: number | string, body: object) {
    return request(app.getHttpServer()).post(`/api/v1/groups/${groupId}/posts`).set('Cookie', account.cookie).send(body);
  }

  function listPosts(account: LoggedInAccount, groupId: number | string, query = '') {
    return request(app.getHttpServer()).get(`/api/v1/groups/${groupId}/posts${query}`).set('Cookie', account.cookie);
  }

  function getPost(account: LoggedInAccount, postId: number | string) {
    return request(app.getHttpServer()).get(`/api/v1/posts/${postId}`).set('Cookie', account.cookie);
  }

  function updatePost(account: LoggedInAccount, postId: number | string, body: object) {
    return request(app.getHttpServer()).patch(`/api/v1/posts/${postId}`).set('Cookie', account.cookie).send(body);
  }

  function deletePost(account: LoggedInAccount, postId: number | string) {
    return request(app.getHttpServer()).delete(`/api/v1/posts/${postId}`).set('Cookie', account.cookie);
  }

  function pinPost(account: LoggedInAccount, postId: number | string) {
    return request(app.getHttpServer()).post(`/api/v1/posts/${postId}/pin`).set('Cookie', account.cookie);
  }

  function unpinPost(account: LoggedInAccount, postId: number | string) {
    return request(app.getHttpServer()).delete(`/api/v1/posts/${postId}/pin`).set('Cookie', account.cookie);
  }

  // the leader switches the group setting through the existing group edit route.
  function setMembersCanPost(account: LoggedInAccount, groupId: number, value: boolean) {
    return request(app.getHttpServer())
      .patch(`/api/v1/groups/${groupId}`)
      .set('Cookie', account.cookie)
      .send({ members_can_post: value });
  }

  // runs once before all tests. builds the test database client. the guard runs inside the helper.
  beforeAll(() => {
    prisma = createTestPrisma();
  });

  // runs once after all tests. closes the connection, so jest can exit cleanly.
  afterAll(async () => {
    await prisma.$disconnect();
  });

  // runs before each test: empty every table, build a fresh app, and make one active subject.
  beforeEach(async () => {
    await cleanDatabase(prisma);
    app = await createTestApp();
    subjectId = (await prisma.subject.create({ data: { name: 'Data Structures' } })).id;
  });

  // runs after each test. closes the app and its own database connection.
  afterEach(async () => {
    await app.close();
  });

  // safety: all seven routes need a login.
  it('gives 401 on all seven routes without a cookie', async () => {
    const server = app.getHttpServer();
    const replies = [
      await request(server).post('/api/v1/groups/1/posts').send({ body: 'Hello' }),
      await request(server).get('/api/v1/groups/1/posts'),
      await request(server).get('/api/v1/posts/1'),
      await request(server).patch('/api/v1/posts/1').send({ body: 'Hello' }),
      await request(server).delete('/api/v1/posts/1'),
      await request(server).post('/api/v1/posts/1/pin'),
      await request(server).delete('/api/v1/posts/1/pin'),
    ];
    for (const res of replies) {
      expect(res.status).toBe(401);
      expect(res.body).toEqual(errorBody(401, UNAUTHENTICATED_MESSAGE));
    }
  });

  describe('POST /api/v1/groups/:id/posts', () => {
    // the main path: the leader posts, the reply has the safe shape, and the other active members are told.
    it('lets the leader post and tells the other active members', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const member = await registerAndLogin(app, MEMBER);
      const second = await registerAndLogin(app, SECOND);
      const groupId = await seedGroup(leader.id);
      await addMember(groupId, member.id);
      await addMember(groupId, second.id);
      // a suspended member is skipped by the notification.
      await prisma.user.update({ where: { id: second.id }, data: { status: UserStatus.suspended } });

      const res = await createPost(leader, groupId, { title: 'Exam tips', body: '  Bring a calculator.  ' }).expect(201);

      expect(Object.keys(res.body.data).sort()).toEqual(POST_KEYS);
      expect(res.body.data).toMatchObject({
        group_id: groupId,
        title: 'Exam tips',
        body: 'Bring a calculator.',
        is_pinned: false,
        author: { id: leader.id, name: LEADER.name },
        author_role: 'leader',
        can_edit: true,
        can_delete: true,
      });

      const notes = await prisma.notification.findMany({ where: { type: 'leader_post_created' } });
      expect(notes.map((note) => note.userId)).toEqual([member.id]);
      expect(notes[0].payload).toEqual({
        group_id: groupId,
        group_title: 'Graph Theory Prep',
        message: 'New post from the leader in Graph Theory Prep: Exam tips',
        related_id: res.body.data.id,
      });
      // safety: no email of anyone is in the reply.
      expect(JSON.stringify(res.body).includes('@example.com')).toBe(false);
    });

    // the "members can post" switch: off by default, the leader turns it on and off with the group edit route.
    it('lets a member post only while the setting is on, with no notification', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const member = await registerAndLogin(app, MEMBER);
      const groupId = await seedGroup(leader.id);
      await addMember(groupId, member.id);

      // off by default.
      expect((await createPost(member, groupId, { body: 'Hello' }).expect(403)).body).toEqual(
        errorBody(403, MEMBERS_CANNOT_POST_MESSAGE),
      );

      // only the leader can switch it. a member gets the group's 403.
      await setMembersCanPost(member, groupId, true).expect(403);
      await setMembersCanPost(leader, groupId, true).expect(200);
      const posted = await createPost(member, groupId, { body: 'Hello' }).expect(201);
      expect(posted.body.data).toMatchObject({ author_role: 'member', title: null });
      // a member post sends nothing (fixed values file, B1).
      expect(await prisma.notification.count()).toBe(0);

      // switched off again: new member posts are refused, but the old post stays and can still be edited.
      await setMembersCanPost(leader, groupId, false).expect(200);
      await createPost(member, groupId, { body: 'Again' }).expect(403);
      await getPost(member, posted.body.data.id as number).expect(200);
      await updatePost(member, posted.body.data.id as number, { body: 'Edited' }).expect(200);
    });

    // the form rules: a body is required and fits 2000 characters, the title fits 150, and unknown fields are refused.
    it('refuses a missing body, a body too long, a title too long, and an unknown field', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const groupId = await seedGroup(leader.id);

      for (const body of [{}, { body: '   ' }, { body: 'a'.repeat(2001) }, { title: 'a'.repeat(151), body: 'Hi' }, { body: 'Hi', is_pinned: true }]) {
        const res = await createPost(leader, groupId, body).expect(400);
        expect(res.body.message).toBe('Validation failed');
      }
      expect(await prisma.groupPost.count()).toBe(0);
    });

    // safety: a stranger, an unknown group, and a word as the id get the group's 404. an archived group gives 409.
    it('refuses a stranger with 404 and an archived group with 409', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const stranger = await registerAndLogin(app, STRANGER);
      const groupId = await seedGroup(leader.id);
      const archivedGroupId = await seedGroup(leader.id, { status: GroupStatus.archived });

      for (const id of [groupId, 99999, 'abc']) {
        expect((await createPost(stranger, id, { body: 'Hello' }).expect(404)).body).toEqual(
          errorBody(404, GROUP_NOT_FOUND_MESSAGE),
        );
      }
      expect((await createPost(leader, archivedGroupId, { body: 'Hello' }).expect(409)).body).toEqual(
        errorBody(409, GROUP_ARCHIVED_MESSAGE),
      );
      expect(await prisma.groupPost.count()).toBe(0);
    });

    // the rate limit: 10 posts per minute from one address. the 11th gets 429 with the plain sentence.
    it('allows 10 creates per minute and refuses the 11th with 429', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const groupId = await seedGroup(leader.id);

      // each call sends an empty body, so it gives 400, but it still counts toward the limit.
      for (let i = 0; i < 10; i += 1) {
        await createPost(leader, groupId, {}).expect(400);
      }

      const limited = await createPost(leader, groupId, {}).expect(429);
      expect(limited.body).toEqual(errorBody(429, TOO_MANY_REQUESTS_MESSAGE));
      expect(limited.headers['retry-after']).toBeDefined();
    });
  });

  describe('reading posts and the removed member', () => {
    // the list: pinned posts first, then the newest, with pages and the viewer's rights.
    it('lists pinned posts first, then the newest, with pages', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const member = await registerAndLogin(app, MEMBER);
      const groupId = await seedGroup(leader.id);
      await addMember(groupId, member.id);
      const oldest = await seedPost(groupId, member.id, { createdAt: new Date('2026-12-01T10:00:00.000Z') });
      const pinned = await seedPost(groupId, leader.id, {
        createdAt: new Date('2026-12-02T10:00:00.000Z'),
        isPinned: true,
      });
      const newest = await seedPost(groupId, member.id, { createdAt: new Date('2026-12-03T10:00:00.000Z') });
      // a deleted post never shows.
      await seedPost(groupId, member.id, { deletedAt: new Date() });

      const res = await listPosts(member, groupId).expect(200);

      expect((res.body.data as { id: number }[]).map((post) => post.id)).toEqual([pinned, newest, oldest]);
      expect(res.body.meta).toEqual({ page: 1, limit: 10, total: 3, total_pages: 1 });
      // the member has no rights on the leader post, and both rights on their own post.
      expect(res.body.data[0]).toMatchObject({ is_pinned: true, can_edit: false, can_delete: false });
      expect(res.body.data[1]).toMatchObject({ can_edit: true, can_delete: true });

      const page2 = await listPosts(member, groupId, '?page=2&limit=2').expect(200);
      expect((page2.body.data as { id: number }[]).map((post) => post.id)).toEqual([oldest]);
      expect(page2.body.meta).toEqual({ page: 2, limit: 2, total: 3, total_pages: 2 });
    });

    // safety: a stranger gets 404 everywhere, and posts by a suspended account are hidden.
    it('hides posts from a stranger and hides posts by a suspended account', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const member = await registerAndLogin(app, MEMBER);
      const stranger = await registerAndLogin(app, STRANGER);
      const groupId = await seedGroup(leader.id);
      await addMember(groupId, member.id);
      const postId = await seedPost(groupId, member.id);

      expect((await listPosts(stranger, groupId).expect(404)).body).toEqual(errorBody(404, GROUP_NOT_FOUND_MESSAGE));
      for (const id of [postId, 99999, 'abc']) {
        expect((await getPost(stranger, id).expect(404)).body).toEqual(errorBody(404, POST_NOT_FOUND_MESSAGE));
      }

      // the author is suspended: the post disappears from the list and from its own page.
      await prisma.user.update({ where: { id: member.id }, data: { status: UserStatus.suspended } });
      expect((await listPosts(leader, groupId).expect(200)).body.meta.total).toBe(0);
      await getPost(leader, postId).expect(404);
    });

    // the core rule: a removed member, with their own account, loses access to posts at once.
    // the post they wrote stays as group history, with their name.
    it('takes away every post right from a removed member at once', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const member = await registerAndLogin(app, MEMBER);
      const groupId = await seedGroup(leader.id, { membersCanPost: true });
      await addMember(groupId, member.id);
      const ownPost = await seedPost(groupId, member.id);

      // before: the member reads the list and the post.
      await listPosts(member, groupId).expect(200);
      await getPost(member, ownPost).expect(200);

      // the leader removes the member through the real member route.
      await request(app.getHttpServer())
        .delete(`/api/v1/groups/${groupId}/members/${member.id}`)
        .set('Cookie', leader.cookie)
        .expect(200);

      // after: every post route refuses the removed member, with their own login, even on their own post.
      expect((await listPosts(member, groupId).expect(404)).body).toEqual(errorBody(404, GROUP_NOT_FOUND_MESSAGE));
      expect((await createPost(member, groupId, { body: 'Hello' }).expect(404)).body).toEqual(
        errorBody(404, GROUP_NOT_FOUND_MESSAGE),
      );
      expect((await getPost(member, ownPost).expect(404)).body).toEqual(errorBody(404, POST_NOT_FOUND_MESSAGE));
      expect((await updatePost(member, ownPost, { body: 'X' }).expect(404)).body).toEqual(
        errorBody(404, POST_NOT_FOUND_MESSAGE),
      );
      expect((await deletePost(member, ownPost).expect(404)).body).toEqual(errorBody(404, POST_NOT_FOUND_MESSAGE));

      // the post stays for the group, with the author's name.
      const kept = await getPost(leader, ownPost).expect(200);
      expect(kept.body.data).toMatchObject({ author: { id: member.id, name: MEMBER.name }, can_delete: true });
    });
  });

  describe('editing and deleting', () => {
    // only the author edits. the leader cannot change a member's words. an empty body is refused.
    it('lets only the author edit', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const member = await registerAndLogin(app, MEMBER);
      const second = await registerAndLogin(app, SECOND);
      const groupId = await seedGroup(leader.id);
      await addMember(groupId, member.id);
      await addMember(groupId, second.id);
      const postId = await seedPost(groupId, member.id, { title: 'Old title' });

      const res = await updatePost(member, postId, { body: 'New words', title: null }).expect(200);
      expect(res.body.data).toMatchObject({ body: 'New words', title: null });

      expect((await updatePost(second, postId, { body: 'X' }).expect(403)).body).toEqual(errorBody(403, AUTHOR_ONLY_MESSAGE));
      expect((await updatePost(leader, postId, { body: 'X' }).expect(403)).body).toEqual(errorBody(403, AUTHOR_ONLY_MESSAGE));
      await updatePost(member, postId, {}).expect(400);
      await updatePost(member, postId, { is_pinned: true }).expect(400);
      expect((await prisma.groupPost.findUniqueOrThrow({ where: { id: postId } })).body).toBe('New words');
    });

    // the author or the leader deletes. it is a soft delete: the row stays, but the post never shows again.
    it('lets the author and the leader delete, as a soft delete', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const member = await registerAndLogin(app, MEMBER);
      const second = await registerAndLogin(app, SECOND);
      const groupId = await seedGroup(leader.id);
      await addMember(groupId, member.id);
      await addMember(groupId, second.id);
      const ownPost = await seedPost(groupId, member.id);
      const otherPost = await seedPost(groupId, second.id);

      // another member may not delete.
      expect((await deletePost(member, otherPost).expect(403)).body).toEqual(errorBody(403, DELETE_NOT_ALLOWED_MESSAGE));

      // the author deletes their own post, and the leader deletes another.
      expect((await deletePost(member, ownPost).expect(200)).body.data).toEqual({ id: ownPost, deleted: true });
      expect((await deletePost(leader, otherPost).expect(200)).body.data).toEqual({ id: otherPost, deleted: true });

      // the rows stay, with deleted_at set, but nobody can see them, and a second delete gives 404.
      const rows = await prisma.groupPost.findMany({ where: { groupId } });
      expect(rows).toHaveLength(2);
      expect(rows.every((row) => row.deletedAt !== null)).toBe(true);
      expect((await listPosts(leader, groupId).expect(200)).body.meta.total).toBe(0);
      expect((await deletePost(leader, ownPost).expect(404)).body).toEqual(errorBody(404, POST_NOT_FOUND_MESSAGE));
    });

    // an archived group refuses every change.
    it('refuses edit, delete, and pin in an archived group with 409', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const groupId = await seedGroup(leader.id, { status: GroupStatus.archived });
      const postId = await seedPost(groupId, leader.id);

      expect((await updatePost(leader, postId, { body: 'X' }).expect(409)).body).toEqual(errorBody(409, GROUP_ARCHIVED_MESSAGE));
      expect((await deletePost(leader, postId).expect(409)).body).toEqual(errorBody(409, GROUP_ARCHIVED_MESSAGE));
      expect((await pinPost(leader, postId).expect(409)).body).toEqual(errorBody(409, GROUP_ARCHIVED_MESSAGE));
      // the archived post shows no rights.
      expect((await getPost(leader, postId).expect(200)).body.data).toMatchObject({ can_edit: false, can_delete: false });
    });
  });

  describe('pinning', () => {
    // only the leader pins, at most 3, and a deleted or unpinned post frees its place.
    it('pins up to 3 posts, refuses a 4th, and frees a place on unpin and on delete', async () => {
      const leader = await registerAndLogin(app, LEADER);
      const member = await registerAndLogin(app, MEMBER);
      const groupId = await seedGroup(leader.id);
      await addMember(groupId, member.id);
      const ids: number[] = [];
      for (let i = 0; i < 5; i += 1) {
        ids.push(await seedPost(groupId, member.id));
      }

      // a member may not pin.
      expect((await pinPost(member, ids[0]).expect(403)).body).toEqual(errorBody(403, LEADER_ONLY_MESSAGE));

      // the leader pins three posts. pinning the same post again is fine and changes nothing.
      for (const id of ids.slice(0, 3)) {
        expect((await pinPost(leader, id).expect(200)).body.data.is_pinned).toBe(true);
      }
      await pinPost(leader, ids[0]).expect(200);

      // the 4th is refused.
      expect((await pinPost(leader, ids[3]).expect(409)).body).toEqual(errorBody(409, PIN_LIMIT_MESSAGE));

      // unpin one: a place is free again.
      expect((await unpinPost(leader, ids[0]).expect(200)).body.data.is_pinned).toBe(false);
      await unpinPost(leader, ids[0]).expect(200);
      await pinPost(leader, ids[3]).expect(200);

      // delete a pinned post: its place is free again too.
      await deletePost(leader, ids[1]).expect(200);
      await pinPost(leader, ids[4]).expect(200);

      expect(await prisma.groupPost.count({ where: { groupId, isPinned: true, deletedAt: null } })).toBe(3);
    });
  });
});
