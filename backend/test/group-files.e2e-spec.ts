// borrows the type of a built nestjs app.
import type { INestApplication } from '@nestjs/common';
// borrows supertest, which sends http requests to the app.
import request from 'supertest';
import type { App } from 'supertest/types';
// borrows the tools that list and empty a folder.
import { readdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
// borrows the database client type and the fixed words.
import {
  GroupMemberRole,
  GroupMemberStatus,
  GroupStatus,
  Mode,
  PrismaClient,
  UserStatus,
} from '../src/generated/prisma/client';
// borrows the test helpers and sample files.
import { cleanDatabase, createTestPrisma } from './support/clean-database';
import { createTestApp } from './support/create-test-app';
import { LoggedInAccount, registerAndLogin } from './support/login-helper';
import { DOCX, JPEG, OLD_OFFICE, PDF, PNG, PPTX, SVG, TXT, ZIP } from './support/sample-files';
import { TEST_UPLOAD_DIR } from './support/test-env';

// the limit of 10 MB, written out on purpose, so a changed limit makes this test fail.
const TEN_MB = 10_485_760;

// made-up accounts for the empty test database only.
const LEADER = { name: 'Group Leader', email: 'leader@example.com', password: 'Correct-horse-9' };
const MEMBER = { name: 'Group Member', email: 'member@example.com', password: 'Correct-horse-9' };
const SECOND = { name: 'Second Member', email: 'second@example.com', password: 'Correct-horse-9' };
const STRANGER = { name: 'Stranger Student', email: 'stranger@example.com', password: 'Correct-horse-9' };

// these tests call the file routes from the outside, like the frontend will.
describe('group file routes (e2e)', () => {
  let prisma: PrismaClient;
  let app: INestApplication<App>;
  let subjectId: number;

  // makes a group with its leader row, and gives back the group id.
  async function seedGroup(leaderId: number): Promise<number> {
    const group = await prisma.group.create({
      data: { title: 'Graph Theory Prep', subjectId, leaderId, description: 'test', mode: Mode.online, maxSize: 5 },
    });
    await prisma.groupMember.create({
      data: { groupId: group.id, userId: leaderId, role: GroupMemberRole.leader, status: GroupMemberStatus.active },
    });
    return group.id;
  }

  // adds an active member to a group.
  async function addMember(groupId: number, userId: number) {
    await prisma.groupMember.create({ data: { groupId, userId } });
  }

  // makes a leader, one member and their group. most tests start like this.
  async function setup() {
    const leader = await registerAndLogin(app, LEADER);
    const member = await registerAndLogin(app, MEMBER);
    const groupId = await seedGroup(leader.id);
    await addMember(groupId, member.id);
    return { leader, member, groupId };
  }

  // makes a small pdf whose bytes differ for each number, because equal files are refused.
  function pdfNumber(number: number): Buffer {
    return Buffer.concat([PDF, Buffer.from(`${number}`)]);
  }

  // the four routes, called as one person.
  function upload(account: LoggedInAccount, groupId: number, content: Buffer, filename: string) {
    return request(app.getHttpServer())
      .post(`/api/v1/groups/${groupId}/files`)
      .set('Cookie', account.cookie)
      .attach('file', content, filename);
  }

  function list(account: LoggedInAccount, groupId: number, query = '') {
    return request(app.getHttpServer()).get(`/api/v1/groups/${groupId}/files${query}`).set('Cookie', account.cookie);
  }

  function download(account: LoggedInAccount, fileId: number) {
    return request(app.getHttpServer()).get(`/api/v1/files/${fileId}/download`).set('Cookie', account.cookie);
  }

  function remove(account: LoggedInAccount, fileId: number) {
    return request(app.getHttpServer()).delete(`/api/v1/files/${fileId}`).set('Cookie', account.cookie);
  }

  // lists what is on disk. a missing folder counts as empty.
  function storedFiles(): Promise<string[]> {
    return readdir(join(TEST_UPLOAD_DIR, 'group-files')).catch(() => []);
  }

  beforeAll(() => {
    prisma = createTestPrisma();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  // empty database, empty test upload folder, fresh app (so fresh rate limit counts).
  beforeEach(async () => {
    await cleanDatabase(prisma);
    await rm(TEST_UPLOAD_DIR, { recursive: true, force: true });
    app = await createTestApp();
    subjectId = (await prisma.subject.create({ data: { name: 'Data Structures' } })).id;
  });

  afterEach(async () => {
    await app.close();
  });

  it('gives 401 on all four routes without a cookie', async () => {
    const server = app.getHttpServer();
    await request(server).post('/api/v1/groups/1/files').expect(401);
    await request(server).get('/api/v1/groups/1/files').expect(401);
    await request(server).get('/api/v1/files/1/download').expect(401);
    await request(server).delete('/api/v1/files/1').expect(401);
  });

  it.each([
    ['a.pdf', PDF, 'application/pdf'],
    ['a.png', PNG, 'image/png'],
    ['a.jpg', JPEG, 'image/jpeg'],
    ['a.docx', DOCX, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
    ['a.pptx', PPTX, 'application/vnd.openxmlformats-officedocument.presentationml.presentation'],
    ['a.txt', TXT, 'text/plain'],
    ['a.zip', ZIP, 'application/zip'],
  ])('uploads %s', async (name, content, mimeType) => {
    const { member, groupId } = await setup();
    const res = await upload(member, groupId, content, name).expect(201);
    expect(res.body.data).toMatchObject({ title: name, original_name: name, mime_type: mimeType, size_bytes: content.length });
    // safety: the name on disk is random and is never sent out.
    expect(res.body.data).not.toHaveProperty('stored_name');
    const onDisk = await storedFiles();
    expect(onDisk).toHaveLength(1);
    expect(onDisk[0]).not.toContain('a.');
  });

  it('saves the title and description, and keeps a bangla file name', async () => {
    const { member, groupId } = await setup();
    const res = await upload(member, groupId, PDF, 'নোট.pdf')
      .field('title', '  Week 1 notes  ')
      .field('description', 'Trees')
      .expect(201);
    expect(res.body.data).toMatchObject({ title: 'Week 1 notes', description: 'Trees', original_name: 'নোট.pdf' });
  });

  it.each([
    ['an svg file', 'a.svg', SVG],
    ['an old .doc file', 'a.doc', OLD_OFFICE],
    ['an old .ppt file', 'a.ppt', OLD_OFFICE],
    ['a png renamed to .pdf', 'a.pdf', PNG],
    ['a text file renamed to .png', 'a.png', TXT],
    ['an empty file', 'a.txt', Buffer.alloc(0)],
  ])('refuses %s with 400 and saves nothing', async (_label, name, content) => {
    const { member, groupId } = await setup();
    await upload(member, groupId, content, name).expect(400);
    expect(await storedFiles()).toHaveLength(0);
    expect(await prisma.groupFile.count()).toBe(0);
  });

  it('refuses the same content again under any name, until the first one is deleted', async () => {
    const { member, groupId } = await setup();
    const id = (await upload(member, groupId, PDF, 'a.pdf').expect(201)).body.data.id as number;
    const res = await upload(member, groupId, PDF, 'copy.pdf').expect(409);
    expect(res.body.message).toBe('This file is already in this group as "a.pdf"');
    expect(await storedFiles()).toHaveLength(1);

    await remove(member, id).expect(200);
    await upload(member, groupId, PDF, 'a.pdf').expect(201);
  });

  it('refuses a request without a file, and a too long title', async () => {
    const { member, groupId } = await setup();
    await request(app.getHttpServer())
      .post(`/api/v1/groups/${groupId}/files`)
      .set('Cookie', member.cookie)
      .field('title', 'x')
      .expect(400);
    await upload(member, groupId, PDF, 'a.pdf').field('title', 'x'.repeat(151)).expect(400);
  });

  it('accepts exactly 10 MB and refuses one byte more with 413', async () => {
    const { member, groupId } = await setup();
    await upload(member, groupId, Buffer.alloc(TEN_MB, 'a'), 'full.txt').expect(201);
    await upload(member, groupId, Buffer.alloc(TEN_MB + 1, 'a'), 'big.txt').expect(413);
    expect(await storedFiles()).toHaveLength(1);
  });

  it('downloads the same bytes as an attachment', async () => {
    const { member, groupId } = await setup();
    const id = (await upload(member, groupId, TXT, 'notes.txt').expect(201)).body.data.id as number;
    const res = await download(member, id).expect(200);
    expect(res.text).toBe(TXT.toString('utf8'));
    expect(res.headers['content-disposition']).toMatch(/^attachment; filename="notes.txt"/);
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });

  it('does not serve the upload folder as public files', async () => {
    const { member, groupId } = await setup();
    await upload(member, groupId, TXT, 'notes.txt').expect(201);
    const [stored] = await storedFiles();
    await request(app.getHttpServer()).get(`/uploads/test/group-files/${stored}`).expect(404);
  });

  it('gives a non-member 404 on every route', async () => {
    const { member, groupId } = await setup();
    const id = (await upload(member, groupId, PDF, 'a.pdf').expect(201)).body.data.id as number;
    const stranger = await registerAndLogin(app, STRANGER);
    await upload(stranger, groupId, PDF, 'a.pdf').expect(404);
    await list(stranger, groupId).expect(404);
    await download(stranger, id).expect(404);
    await remove(stranger, id).expect(404);
    expect(await storedFiles()).toHaveLength(1);
  });

  it('takes away every file right from a removed member at once', async () => {
    const { leader, member, groupId } = await setup();
    const id = (await upload(member, groupId, PDF, 'a.pdf').expect(201)).body.data.id as number;
    await download(member, id).expect(200);

    await request(app.getHttpServer())
      .delete(`/api/v1/groups/${groupId}/members/${member.id}`)
      .set('Cookie', leader.cookie)
      .expect(200);

    // the removed member uses their own login, on their own file.
    await upload(member, groupId, PDF, 'b.pdf').expect(404);
    await list(member, groupId).expect(404);
    await download(member, id).expect(404);
    await remove(member, id).expect(404);
    // the file stays for the group.
    await download(leader, id).expect(200);
  });

  it('refuses upload and delete with 409 in an archived group, but still lists and downloads', async () => {
    const { member, groupId } = await setup();
    const id = (await upload(member, groupId, PDF, 'a.pdf').expect(201)).body.data.id as number;
    await prisma.group.update({ where: { id: groupId }, data: { status: GroupStatus.archived } });

    await upload(member, groupId, PDF, 'b.pdf').expect(409);
    await remove(member, id).expect(409);
    const res = await list(member, groupId).expect(200);
    expect(res.body.data[0].can_delete).toBe(false);
    await download(member, id).expect(200);
  });

  it('lets only the uploader or the leader delete, and keeps the row and the bytes', async () => {
    const { leader, member, groupId } = await setup();
    const second = await registerAndLogin(app, SECOND);
    await addMember(groupId, second.id);
    const first = (await upload(member, groupId, PDF, 'a.pdf').expect(201)).body.data.id as number;
    const other = (await upload(member, groupId, pdfNumber(2), 'b.pdf').expect(201)).body.data.id as number;

    await remove(second, first).expect(403);
    await remove(member, first).expect(200);
    await remove(leader, other).expect(200);
    await download(leader, first).expect(404);
    await remove(leader, first).expect(404);

    expect((await list(leader, groupId).expect(200)).body.data).toEqual([]);
    expect(await prisma.groupFile.count({ where: { deletedAt: { not: null } } })).toBe(2);
    expect(await storedFiles()).toHaveLength(2);
  });

  it('hides the files of a suspended account', async () => {
    const { leader, member, groupId } = await setup();
    const id = (await upload(member, groupId, PDF, 'a.pdf').expect(201)).body.data.id as number;
    await prisma.user.update({ where: { id: member.id }, data: { status: UserStatus.suspended } });
    expect((await list(leader, groupId).expect(200)).body.data).toEqual([]);
    await download(leader, id).expect(404);
  });

  it('gives the list in pages, newest first', async () => {
    const { member, groupId } = await setup();
    for (const number of [1, 2, 3]) {
      await upload(member, groupId, pdfNumber(number), `${number}.pdf`).expect(201);
    }
    const res = await list(member, groupId, '?page=1&limit=2').expect(200);
    expect(res.body.meta).toEqual({ page: 1, limit: 2, total: 3, total_pages: 2 });
    expect(res.body.data.map((file: { title: string }) => file.title)).toEqual(['3.pdf', '2.pdf']);
  });

  it('allows 10 uploads per minute and refuses the 11th with 429', async () => {
    const { member, groupId } = await setup();
    for (let count = 0; count < 10; count += 1) {
      await upload(member, groupId, pdfNumber(count), 'a.pdf').expect(201);
    }
    const res = await upload(member, groupId, pdfNumber(10), 'a.pdf').expect(429);
    expect(res.body.message).toBe('Too many requests. Please try again later');
    expect(await storedFiles()).toHaveLength(10);
  });
});