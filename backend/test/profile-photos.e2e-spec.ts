// borrows the type of a built nestjs app.
import type { INestApplication } from '@nestjs/common';
// borrows supertest, which sends http requests to the app.
import request from 'supertest';
// borrows the server type that supertest expects.
import type { App } from 'supertest/types';
// borrows the tools that list and empty a folder.
import { readdir, rm } from 'node:fs/promises';
// borrows the tool that joins folder names into one path.
import { join } from 'node:path';
// borrows the picture library, to look inside the replies.
import sharp from 'sharp';
// borrows the database client type and the account status words.
import { PrismaClient, UserStatus } from '../src/generated/prisma/client';
// borrows the test helpers and sample pictures.
import { cleanDatabase, createTestPrisma } from './support/clean-database';
// borrows the helper that builds the app like the real server does.
import { createTestApp } from './support/create-test-app';
// borrows the helper that registers and logs in an account.
import { LoggedInAccount, registerAndLogin } from './support/login-helper';
// borrows the sample files and the sample pictures.
import { SVG, TXT } from './support/sample-files';
import { makePhoto, makePhotoWithGps } from './support/sample-photos';
// borrows the address of the upload folder used by tests.
import { TEST_UPLOAD_DIR } from './support/test-env';

// the limit of 5 MB, written out on purpose, so a changed limit makes this test fail.
const FIVE_MB = 5_242_880;

// made-up accounts for the empty test database only.
const OWNER = { name: 'Photo Owner', email: 'owner@example.com', password: 'Correct-horse-9' };
const VIEWER = { name: 'Photo Viewer', email: 'viewer@example.com', password: 'Correct-horse-9' };

// these tests call the photo routes from the outside, like the frontend will.
describe('profile and cover photo routes (e2e)', () => {
  // the database client and the app under test.
  let prisma: PrismaClient;
  let app: INestApplication<App>;

  // uploads bytes as one kind of photo.
  function upload(account: LoggedInAccount, kind: string, content: Buffer, filename = 'me.png') {
    return request(app.getHttpServer())
      .put(`/api/v1/users/me/${kind}`)
      .set('Cookie', account.cookie)
      .attach('file', content, filename);
  }

  // asks for a picture. "buffer" keeps the reply as raw bytes.
  function view(account: LoggedInAccount, userId: number, kind: string) {
    return request(app.getHttpServer())
      .get(`/api/v1/users/${userId}/${kind}`)
      .set('Cookie', account.cookie)
      .buffer(true)
      .parse((res, done) => {
        const parts: Buffer[] = [];
        res.on('data', (part: Buffer) => parts.push(part));
        res.on('end', () => done(null, Buffer.concat(parts)));
      });
  }

  // asks to remove one kind of photo.
  function remove(account: LoggedInAccount, kind: string) {
    return request(app.getHttpServer()).delete(`/api/v1/users/me/${kind}`).set('Cookie', account.cookie);
  }

  // lists what is on disk in one photo folder.
  function storedFiles(folder: string): Promise<string[]> {
    return readdir(join(TEST_UPLOAD_DIR, folder)).catch(() => []);
  }

  // one database client serves all tests.
  beforeAll(() => {
    prisma = createTestPrisma();
  });

  // closes the database connection at the end.
  afterAll(async () => {
    await prisma.$disconnect();
  });

  // empty database, empty test upload folder, fresh app (so fresh rate limit counts).
  beforeEach(async () => {
    await cleanDatabase(prisma);
    await rm(TEST_UPLOAD_DIR, { recursive: true, force: true });
    app = await createTestApp();
  });

  // closes the app after each test.
  afterEach(async () => {
    await app.close();
  });

  // safety: every photo route needs a login.
  it('gives 401 without a cookie', async () => {
    const server = app.getHttpServer();
    for (const kind of ['avatar', 'cover']) {
      await request(server).put(`/api/v1/users/me/${kind}`).expect(401);
      await request(server).delete(`/api/v1/users/me/${kind}`).expect(401);
      await request(server).get(`/api/v1/users/1/${kind}`).expect(401);
    }
  });

  // the main path, run once for each kind of photo.
  it.each([
    ['avatar', 'profile-photos', 512, 512],
    ['cover', 'cover-photos', 1500, 500],
  ])('uploads the %s, shows it in both profiles, and lets another user see it', async (kind, folder, width, height) => {
    const owner = await registerAndLogin(app, OWNER);
    const viewer = await registerAndLogin(app, VIEWER);

    const uploaded = await upload(owner, kind, await makePhoto('png')).expect(200);
    const url = uploaded.body.data[`${kind}_url`] as string;
    expect(url).toMatch(new RegExp(`^/api/v1/users/${owner.id}/${kind}\\?v=`));

    const own = await request(app.getHttpServer())
      .get('/api/v1/users/me/profile')
      .set('Cookie', owner.cookie)
      .expect(200);
    const other = await request(app.getHttpServer())
      .get(`/api/v1/users/${owner.id}/profile`)
      .set('Cookie', viewer.cookie)
      .expect(200);
    expect(own.body.data[`${kind}_url`]).toBe(url);
    expect(other.body.data[`${kind}_url`]).toBe(url);
    // safety: the name on disk is never sent.
    expect(other.body.data).not.toHaveProperty(`${kind}_path`);

    const picture = await request(app.getHttpServer()).get(url).set('Cookie', viewer.cookie).expect(200);
    expect(picture.headers['content-type']).toBe('image/jpeg');
    expect(picture.headers['x-content-type-options']).toBe('nosniff');
    const bytes = (await view(viewer, owner.id, kind).expect(200)).body as Buffer;
    await expect(sharp(bytes).metadata()).resolves.toMatchObject({ format: 'jpeg', width, height });
    expect(await storedFiles(folder)).toHaveLength(1);
  });

  // safety: the gps place must not be in the picture that others get.
  it('serves a photo without the gps data', async () => {
    const owner = await registerAndLogin(app, OWNER);
    await upload(owner, 'avatar', await makePhotoWithGps(), 'me.jpg').expect(200);
    const bytes = (await view(owner, owner.id, 'avatar').expect(200)).body as Buffer;
    expect((await sharp(bytes).metadata()).exif).toBeUndefined();
  });

  // old files must not stay on disk.
  it('deletes the old file when a photo is changed, and on remove', async () => {
    const owner = await registerAndLogin(app, OWNER);
    await upload(owner, 'avatar', await makePhoto('png')).expect(200);
    const [first] = await storedFiles('profile-photos');

    await upload(owner, 'avatar', await makePhoto('jpeg'), 'new.jpg').expect(200);
    const files = await storedFiles('profile-photos');
    expect(files).toHaveLength(1);
    expect(files[0]).not.toBe(first);

    await remove(owner, 'avatar').expect(200);
    expect(await storedFiles('profile-photos')).toHaveLength(0);
    await view(owner, owner.id, 'avatar').expect(404);
    await remove(owner, 'avatar').expect(404);
  });

  // safety: the content decides, not the file name. a text file named .png is refused.
  it('refuses other file types with 400 and saves nothing', async () => {
    const owner = await registerAndLogin(app, OWNER);
    await upload(owner, 'avatar', SVG, 'me.svg').expect(400);
    await upload(owner, 'avatar', TXT, 'me.png').expect(400);
    await upload(owner, 'avatar', Buffer.from('GIF89a'), 'me.gif').expect(400);
    await request(app.getHttpServer()).put('/api/v1/users/me/avatar').set('Cookie', owner.cookie).expect(400);
    expect(await storedFiles('profile-photos')).toHaveLength(0);
  });

  // safety: a file over the limit is stopped before it is read fully.
  it('refuses a photo over 5 MB with 413', async () => {
    const owner = await registerAndLogin(app, OWNER);
    await upload(owner, 'cover', Buffer.alloc(FIVE_MB + 1)).expect(413);
    expect(await storedFiles('cover-photos')).toHaveLength(0);
  });

  // safety: hidden accounts have hidden photos.
  it.each([
    ['suspended', { status: UserStatus.suspended }],
    ['deleted', { deletedAt: new Date() }],
  ])('does not serve the photos of a %s account', async (_label, data) => {
    const owner = await registerAndLogin(app, OWNER);
    const viewer = await registerAndLogin(app, VIEWER);
    await upload(owner, 'avatar', await makePhoto('png')).expect(200);
    await upload(owner, 'cover', await makePhoto('png')).expect(200);

    await prisma.user.update({ where: { id: owner.id }, data });

    await view(viewer, owner.id, 'avatar').expect(404);
    await view(viewer, owner.id, 'cover').expect(404);
  });

  // safety: the upload limit slows down abuse.
  it('allows 5 uploads per minute and refuses the 6th with 429', async () => {
    const owner = await registerAndLogin(app, OWNER);
    const photo = await makePhoto('png', 20, 20);
    for (let count = 0; count < 5; count += 1) {
      await upload(owner, 'avatar', photo).expect(200);
    }
    const res = await upload(owner, 'avatar', photo).expect(429);
    expect(res.body.message).toBe('Too many requests. Please try again later');
  });
});
