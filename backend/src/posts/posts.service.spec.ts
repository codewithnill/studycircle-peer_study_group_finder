// imports: the four nestjs errors the service throws, so the tests can check the kind of error.
import { BadRequestException, ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
// import: the fixed words from the schema and the prisma type tools, so the tests never type a status by hand.
import { GroupMemberRole, GroupMemberStatus, GroupStatus, Prisma, UserStatus } from '../generated/prisma/client';
// import: the database connection type. a small fake stands in for it.
import { PrismaService } from '../prisma/prisma.service';
// import: the notification service type. a small fake stands in for it.
import { NotificationsService } from '../notifications/notifications.service';
// import: the "nothing to update" message from the users module.
import { NOTHING_TO_UPDATE_MESSAGE } from '../users/users.constants';
// import: the group messages.
import { GROUP_NOT_FOUND_MESSAGE, LEADER_ONLY_MESSAGE } from '../groups/groups.constants';
// import: the post messages.
import {
  MEMBERS_CANNOT_POST_MESSAGE,
  PIN_LIMIT_MESSAGE,
  POST_AUTHOR_ONLY_MESSAGE,
  POST_DELETE_NOT_ALLOWED_MESSAGE,
  POST_GROUP_ARCHIVED_MESSAGE,
  POST_NOT_FOUND_MESSAGE,
} from './posts.constants';
// import: the service under test.
import { PostsService } from './posts.service';

// the people in the tests. each id plays one role.
const LEADER_ID = 1;
const MEMBER_ID = 3;
const OTHER_MEMBER_ID = 4;
const STRANGER_ID = 9;
// the ids of the people who are active members in the fake database.
const ACTIVE_MEMBERS = [LEADER_ID, MEMBER_ID, OTHER_MEMBER_ID];

// the group in the tests: open, led by LEADER_ID, and members may not post (the default).
const GROUP = { id: 12, title: 'Graph Theory Prep', leaderId: LEADER_ID, status: GroupStatus.active, membersCanPost: false };

// the post id in the tests.
const POST_ID = 5;

// one fixed time, so the replies are easy to compare.
const CREATED_AT = new Date('2026-12-01T10:00:00.000Z');

// the hidden-account filter, written out here so a change in the service makes the test fail.
const VISIBLE_AUTHOR = { status: UserStatus.active, deletedAt: null };

// builds the small post row the access check reads.
function postRow(overrides: Record<string, unknown> = {}) {
  return { id: POST_ID, groupId: GROUP.id, authorId: MEMBER_ID, isPinned: false, ...overrides };
}

// builds the full view row with the author's name.
function viewRow(overrides: Record<string, unknown> = {}) {
  return {
    id: POST_ID,
    groupId: GROUP.id,
    authorId: MEMBER_ID,
    title: null,
    body: 'Bring a calculator.',
    isPinned: false,
    createdAt: CREATED_AT,
    updatedAt: CREATED_AT,
    author: { id: MEMBER_ID, name: 'Rafi' },
    ...overrides,
  };
}

// checks that a promise fails with the given kind of error and the given message.
async function expectHttpError(
  promise: Promise<unknown>,
  type: new (...args: never[]) => Error,
  message: string,
): Promise<void> {
  await expect(promise).rejects.toThrow(type);
  await expect(promise).rejects.toThrow(message);
}

// "describe" groups the tests for one thing. here: the posts service.
describe('PostsService', () => {
  // every fake function, each kept in its own variable (lint rule "unbound-method").
  let groupFindFirst: jest.Mock;
  let memberFindFirst: jest.Mock;
  let memberFindMany: jest.Mock;
  let postFindFirst: jest.Mock;
  let postFindUnique: jest.Mock;
  let postFindMany: jest.Mock;
  let postCount: jest.Mock;
  let postCreate: jest.Mock;
  let postUpdate: jest.Mock;
  let transaction: jest.Mock;
  let createMany: jest.Mock;
  // the fake database. it also acts as the transaction client.
  let db: Record<string, unknown>;
  // the service under test.
  let service: PostsService;

  // "beforeEach" runs before every test, so each test starts with a fresh, happy-path fake database.
  beforeEach(() => {
    groupFindFirst = jest.fn().mockResolvedValue(GROUP);
    // only the people in ACTIVE_MEMBERS have an active row. everyone else is outside the group.
    memberFindFirst = jest
      .fn()
      .mockImplementation(({ where }: { where: { userId: number } }) =>
        Promise.resolve(ACTIVE_MEMBERS.includes(where.userId) ? { id: 100 + where.userId } : null),
      );
    memberFindMany = jest.fn().mockResolvedValue([]);
    postFindFirst = jest.fn().mockResolvedValue(postRow());
    postFindUnique = jest.fn().mockResolvedValue(viewRow());
    postFindMany = jest.fn().mockResolvedValue([]);
    postCount = jest.fn().mockResolvedValue(0);
    postCreate = jest.fn().mockResolvedValue({ id: POST_ID });
    postUpdate = jest.fn().mockResolvedValue({});
    createMany = jest.fn().mockResolvedValue(1);

    db = {
      group: { findFirst: groupFindFirst },
      groupMember: { findFirst: memberFindFirst, findMany: memberFindMany },
      groupPost: {
        findFirst: postFindFirst,
        findUnique: postFindUnique,
        findMany: postFindMany,
        count: postCount,
        create: postCreate,
        update: postUpdate,
      },
    };
    // the fake transaction simply runs the work with the fake database, the way prisma runs it with "tx".
    transaction = jest.fn((work: (tx: unknown) => Promise<unknown>) => work(db));
    db.$transaction = transaction;

    service = new PostsService(db as unknown as PrismaService, { createMany } as unknown as NotificationsService);
  });

  describe('createPost', () => {
    // the leader posts: the post is saved in a serializable transaction, and the other members are told.
    it('saves a leader post and tells every other active member', async () => {
      memberFindMany.mockResolvedValue([{ userId: MEMBER_ID }]);
      postFindUnique.mockResolvedValue(viewRow({ authorId: LEADER_ID, author: { id: LEADER_ID, name: 'Nadia' } }));

      const result = await service.createPost(GROUP.id, LEADER_ID, { title: 'Exam tips', body: 'Bring a calculator.' });

      expect(result).toMatchObject({ id: POST_ID, authorRole: GroupMemberRole.leader, canEdit: true, canDelete: true });
      expect(transaction).toHaveBeenCalledWith(expect.any(Function), {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      });
      // safety: the author is the logged-in person, and a new post is never pinned.
      expect(postCreate).toHaveBeenCalledWith({
        data: { groupId: GROUP.id, authorId: LEADER_ID, title: 'Exam tips', body: 'Bring a calculator.' },
        select: { id: true },
      });
      // the leader is left out, and suspended or deleted accounts are skipped.
      expect(memberFindMany).toHaveBeenCalledWith({
        where: { groupId: GROUP.id, status: GroupMemberStatus.active, userId: { not: LEADER_ID }, user: VISIBLE_AUTHOR },
        select: { userId: true },
      });
      expect(createMany).toHaveBeenCalledWith(
        [
          {
            userId: MEMBER_ID,
            type: 'leader_post_created',
            payload: {
              group_id: GROUP.id,
              group_title: GROUP.title,
              message: 'New post from the leader in Graph Theory Prep: Exam tips',
              related_id: POST_ID,
            },
          },
        ],
        db,
      );
    });

    // with no title, the bell message uses the first 60 characters of the body, ending with "...".
    it('uses the start of the body when a leader post has no title', async () => {
      memberFindMany.mockResolvedValue([{ userId: MEMBER_ID }]);
      const body = 'a'.repeat(80);

      await service.createPost(GROUP.id, LEADER_ID, { body });

      const notes = createMany.mock.calls[0][0] as { payload: { message: string } }[];
      expect(notes[0].payload.message).toBe(`New post from the leader in Graph Theory Prep: ${'a'.repeat(60)}...`);
    });

    // a member cannot post while the setting is off. nothing is saved.
    it('gives 403 to a member when members cannot post', async () => {
      await expectHttpError(service.createPost(GROUP.id, MEMBER_ID, { body: 'Hello' }), ForbiddenException, MEMBERS_CANNOT_POST_MESSAGE);
      expect(postCreate).not.toHaveBeenCalled();
    });

    // with the setting on, a member can post, and a member post sends no notification (fixed values file, B1).
    it('lets a member post when the setting is on, with no notification', async () => {
      groupFindFirst.mockResolvedValue({ ...GROUP, membersCanPost: true });

      await service.createPost(GROUP.id, MEMBER_ID, { body: 'Hello' });

      expect(postCreate).toHaveBeenCalledWith({
        data: { groupId: GROUP.id, authorId: MEMBER_ID, title: null, body: 'Hello' },
        select: { id: true },
      });
      expect(createMany).not.toHaveBeenCalled();
    });

    // safety: a stranger, including a removed member, gets the group's 404, and so does a removed group.
    it('gives 404 to a stranger and for a removed group', async () => {
      await expectHttpError(service.createPost(GROUP.id, STRANGER_ID, { body: 'Hello' }), NotFoundException, GROUP_NOT_FOUND_MESSAGE);

      groupFindFirst.mockResolvedValue(null);
      await expectHttpError(service.createPost(GROUP.id, LEADER_ID, { body: 'Hello' }), NotFoundException, GROUP_NOT_FOUND_MESSAGE);
      expect(postCreate).not.toHaveBeenCalled();
    });

    // an archived group refuses new posts. a closed group still allows them.
    it('gives 409 in an archived group, but works in a closed group', async () => {
      groupFindFirst.mockResolvedValue({ ...GROUP, status: GroupStatus.archived });
      await expectHttpError(service.createPost(GROUP.id, LEADER_ID, { body: 'Hello' }), ConflictException, POST_GROUP_ARCHIVED_MESSAGE);
      expect(postCreate).not.toHaveBeenCalled();

      groupFindFirst.mockResolvedValue({ ...GROUP, status: GroupStatus.closed });
      await expect(service.createPost(GROUP.id, LEADER_ID, { body: 'Hello' })).resolves.toMatchObject({ id: POST_ID });
    });
  });

  describe('listPosts', () => {
    // pinned first, then newest, with only visible posts, and the right "can" flags for the viewer.
    it('gives one page of visible posts, pinned first, with the viewer rights', async () => {
      postCount.mockResolvedValue(2);
      postFindMany.mockResolvedValue([
        viewRow({ id: 6, authorId: LEADER_ID, author: { id: LEADER_ID, name: 'Nadia' }, isPinned: true }),
        viewRow(),
      ]);

      const result = await service.listPosts(GROUP.id, MEMBER_ID, {});

      const where = { groupId: GROUP.id, deletedAt: null, author: VISIBLE_AUTHOR };
      expect(postCount).toHaveBeenCalledWith({ where });
      expect(postFindMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where,
          orderBy: [
            { isPinned: Prisma.SortOrder.desc },
            { createdAt: Prisma.SortOrder.desc },
            { id: Prisma.SortOrder.desc },
          ],
          skip: 0,
          take: 10,
        }),
      );
      // the member sees the leader post without rights, and their own post with both rights.
      expect(result.items[0]).toMatchObject({ id: 6, authorRole: GroupMemberRole.leader, canEdit: false, canDelete: false });
      expect(result.items[1]).toMatchObject({ id: POST_ID, authorRole: GroupMemberRole.member, canEdit: true, canDelete: true });
      expect(result.meta).toEqual({ page: 1, limit: 10, total: 2, totalPages: 1 });
    });

    // the leader may delete a member post, but never edit it.
    it('gives the leader the delete right but not the edit right on a member post', async () => {
      postCount.mockResolvedValue(1);
      postFindMany.mockResolvedValue([viewRow()]);

      const result = await service.listPosts(GROUP.id, LEADER_ID, {});

      expect(result.items[0]).toMatchObject({ canEdit: false, canDelete: true });
    });

    // safety: a stranger gets the group's 404, and nothing is read.
    it('gives 404 to a stranger', async () => {
      await expectHttpError(service.listPosts(GROUP.id, STRANGER_ID, {}), NotFoundException, GROUP_NOT_FOUND_MESSAGE);
      expect(postFindMany).not.toHaveBeenCalled();
    });
  });

  describe('getPost', () => {
    // a member sees one post. the access read hides deleted posts and posts by hidden accounts.
    it('gives one visible post to a member', async () => {
      await expect(service.getPost(POST_ID, OTHER_MEMBER_ID)).resolves.toMatchObject({
        id: POST_ID,
        author: { id: MEMBER_ID, name: 'Rafi' },
        canEdit: false,
        canDelete: false,
      });
      expect(postFindFirst).toHaveBeenCalledWith({
        where: { id: POST_ID, deletedAt: null, author: VISIBLE_AUTHOR },
        select: { id: true, groupId: true, authorId: true, isPinned: true },
      });
    });

    // safety: an unknown or hidden post, a stranger, and a removed group all give the same 404.
    it('gives the same 404 for a hidden post, a stranger, and a removed group', async () => {
      postFindFirst.mockResolvedValueOnce(null);
      await expectHttpError(service.getPost(POST_ID, MEMBER_ID), NotFoundException, POST_NOT_FOUND_MESSAGE);

      await expectHttpError(service.getPost(POST_ID, STRANGER_ID), NotFoundException, POST_NOT_FOUND_MESSAGE);

      groupFindFirst.mockResolvedValue(null);
      await expectHttpError(service.getPost(POST_ID, MEMBER_ID), NotFoundException, POST_NOT_FOUND_MESSAGE);
    });

    // in an archived group nobody may edit or delete, so both flags are false.
    it('shows no rights in an archived group', async () => {
      groupFindFirst.mockResolvedValue({ ...GROUP, status: GroupStatus.archived });

      await expect(service.getPost(POST_ID, MEMBER_ID)).resolves.toMatchObject({ canEdit: false, canDelete: false });
    });
  });

  describe('updatePost', () => {
    // an empty body changes nothing, so it is refused before any database work.
    it('gives 400 for an empty body', async () => {
      await expectHttpError(service.updatePost(POST_ID, MEMBER_ID, {}), BadRequestException, NOTHING_TO_UPDATE_MESSAGE);
      expect(transaction).not.toHaveBeenCalled();
    });

    // the author changes the body. the title stays undefined, so prisma leaves it alone.
    it('lets the author edit', async () => {
      await service.updatePost(POST_ID, MEMBER_ID, { body: 'New words' });

      expect(postUpdate).toHaveBeenCalledWith({ where: { id: POST_ID }, data: { title: undefined, body: 'New words' } });
    });

    // nobody else may edit, not even the leader.
    it('gives 403 to another member and to the leader', async () => {
      await expectHttpError(service.updatePost(POST_ID, OTHER_MEMBER_ID, { body: 'X' }), ForbiddenException, POST_AUTHOR_ONLY_MESSAGE);
      await expectHttpError(service.updatePost(POST_ID, LEADER_ID, { body: 'X' }), ForbiddenException, POST_AUTHOR_ONLY_MESSAGE);
      expect(postUpdate).not.toHaveBeenCalled();
    });

    // an archived group refuses the edit, and a stranger gets 404.
    it('gives 409 in an archived group and 404 to a stranger', async () => {
      await expectHttpError(service.updatePost(POST_ID, STRANGER_ID, { body: 'X' }), NotFoundException, POST_NOT_FOUND_MESSAGE);

      groupFindFirst.mockResolvedValue({ ...GROUP, status: GroupStatus.archived });
      await expectHttpError(service.updatePost(POST_ID, MEMBER_ID, { body: 'X' }), ConflictException, POST_GROUP_ARCHIVED_MESSAGE);
    });
  });

  describe('deletePost', () => {
    // the author deletes their own post: a soft delete that also frees the pin.
    it('soft deletes the post for the author and takes the pin off', async () => {
      await expect(service.deletePost(POST_ID, MEMBER_ID)).resolves.toEqual({ id: POST_ID, deleted: true });

      expect(postUpdate).toHaveBeenCalledWith({
        where: { id: POST_ID },
        data: { deletedAt: expect.any(Date), isPinned: false },
      });
    });

    // the leader may delete any post.
    it('lets the leader delete a member post', async () => {
      await expect(service.deletePost(POST_ID, LEADER_ID)).resolves.toEqual({ id: POST_ID, deleted: true });
    });

    // another member may not delete, and a stranger gets 404.
    it('gives 403 to another member and 404 to a stranger', async () => {
      await expectHttpError(service.deletePost(POST_ID, OTHER_MEMBER_ID), ForbiddenException, POST_DELETE_NOT_ALLOWED_MESSAGE);
      await expectHttpError(service.deletePost(POST_ID, STRANGER_ID), NotFoundException, POST_NOT_FOUND_MESSAGE);
      expect(postUpdate).not.toHaveBeenCalled();
    });

    // an archived group refuses the delete.
    it('gives 409 in an archived group', async () => {
      groupFindFirst.mockResolvedValue({ ...GROUP, status: GroupStatus.archived });

      await expectHttpError(service.deletePost(POST_ID, LEADER_ID), ConflictException, POST_GROUP_ARCHIVED_MESSAGE);
    });
  });

  describe('pinPost and unpinPost', () => {
    // the leader pins while fewer than 3 posts are pinned. the count uses the same visibility rule as the list.
    it('pins a post when there is room', async () => {
      postCount.mockResolvedValue(2);

      await service.pinPost(POST_ID, LEADER_ID);

      expect(postCount).toHaveBeenCalledWith({
        where: { groupId: GROUP.id, isPinned: true, deletedAt: null, author: VISIBLE_AUTHOR },
      });
      expect(postUpdate).toHaveBeenCalledWith({ where: { id: POST_ID }, data: { isPinned: true } });
    });

    // a 4th pin is refused.
    it('gives 409 when 3 posts are already pinned', async () => {
      postCount.mockResolvedValue(3);

      await expectHttpError(service.pinPost(POST_ID, LEADER_ID), ConflictException, PIN_LIMIT_MESSAGE);
      expect(postUpdate).not.toHaveBeenCalled();
    });

    // pinning a pinned post, and unpinning a post that is not pinned, change nothing and are not errors.
    it('changes nothing when the pin is already in the asked state', async () => {
      postFindFirst.mockResolvedValue(postRow({ isPinned: true }));
      await service.pinPost(POST_ID, LEADER_ID);

      postFindFirst.mockResolvedValue(postRow({ isPinned: false }));
      await service.unpinPost(POST_ID, LEADER_ID);

      expect(postUpdate).not.toHaveBeenCalled();
      expect(postCount).not.toHaveBeenCalled();
    });

    // unpinning a pinned post takes the pin off.
    it('unpins a pinned post', async () => {
      postFindFirst.mockResolvedValue(postRow({ isPinned: true }));

      await service.unpinPost(POST_ID, LEADER_ID);

      expect(postUpdate).toHaveBeenCalledWith({ where: { id: POST_ID }, data: { isPinned: false } });
    });

    // only the leader may pin or unpin, never in an archived group.
    it('gives 403 to a member, 404 to a stranger, and 409 in an archived group', async () => {
      await expectHttpError(service.pinPost(POST_ID, MEMBER_ID), ForbiddenException, LEADER_ONLY_MESSAGE);
      await expectHttpError(service.unpinPost(POST_ID, MEMBER_ID), ForbiddenException, LEADER_ONLY_MESSAGE);
      await expectHttpError(service.pinPost(POST_ID, STRANGER_ID), NotFoundException, POST_NOT_FOUND_MESSAGE);

      groupFindFirst.mockResolvedValue({ ...GROUP, status: GroupStatus.archived });
      await expectHttpError(service.pinPost(POST_ID, LEADER_ID), ConflictException, POST_GROUP_ARCHIVED_MESSAGE);
      expect(postUpdate).not.toHaveBeenCalled();
    });
  });
});
