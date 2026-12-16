// imports: "Injectable" marks a class so nestjs can create it and hand it to other classes.
// the four exceptions are the errors this service throws: 400, 409, 403, and 404.
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
// import: "Prisma" gives the type tools and the sort words. the other four hold the fixed words from the schema.
// safety: the fixed words come from the generated client and are never typed by hand, so a typo cannot create a wrong status.
import { GroupMemberRole, GroupMemberStatus, GroupStatus, Prisma, UserStatus } from '../generated/prisma/client';
// import: the fixed notification words.
import { NOTIFICATION_TYPES } from '../common/constants';
// import: the shared retry helper. it runs a transaction at the serializable level and tries again after a collision.
import { runSerializable } from '../common/database/run-serializable';
// import: the paging helper. it cleans "page" and "limit", and wraps a list with its meta block.
import { getPaginationParams, paginated, PaginatedResult } from '../common/pagination/pagination';
// import: the shared page query shape.
import { PaginationQueryDto } from '../common/pagination/pagination-query.dto';
// import: the service that saves notifications, and the shape of one notification.
import { NewNotification, NotificationsService } from '../notifications/notifications.service';
// import: prismaservice is the one shared database connection. nestjs hands it in.
import { PrismaService } from '../prisma/prisma.service';
// import: the "nothing to update" message already exists in the users module. it is imported, never typed a second time.
import { NOTHING_TO_UPDATE_MESSAGE } from '../users/users.constants';
// import: the group messages. a bad group id gives the same 404 as on every other group route.
import { GROUP_NOT_FOUND_MESSAGE, LEADER_ONLY_MESSAGE } from '../groups/groups.constants';
// import: the small { id, name } pair. "import type" is used because only the type is needed.
import type { IdName } from '../groups/groups.service';
// imports: the input shapes. the validation pipe has already checked each field when they arrive here.
import { CreatePostDto } from './dto/create-post.dto';
import { UpdatePostDto } from './dto/update-post.dto';
// import: the post limits and messages.
import {
  MAX_PINNED_POSTS,
  MEMBERS_CANNOT_POST_MESSAGE,
  NOTIFICATION_PREVIEW_LENGTH,
  PIN_LIMIT_MESSAGE,
  POST_AUTHOR_ONLY_MESSAGE,
  POST_DELETE_NOT_ALLOWED_MESSAGE,
  POST_GROUP_ARCHIVED_MESSAGE,
  POST_NOT_FOUND_MESSAGE,
} from './posts.constants';

// the filter that hides posts by suspended or deleted accounts (decision 11, api shape rules, section 7).
// it is one shared object, so every read of a post uses exactly the same rule.
const VISIBLE_AUTHOR = { status: UserStatus.active, deletedAt: null } satisfies Prisma.UserWhereInput;

// the fields of one post, with no linked tables.
// this select is used inside transactions. a query with linked fields inside a transaction makes the pg driver warn
// (see the note in groups.service.ts, searchGroups), so the author's name is read later, outside the transaction.
const POST_ROW_SELECT = {
  id: true,
  groupId: true,
  authorId: true,
  isPinned: true,
} satisfies Prisma.GroupPostSelect;

// the type of one row from the select above. it is built from the select, so the two can never disagree.
type PostRow = Prisma.GroupPostGetPayload<{ select: typeof POST_ROW_SELECT }>;

// the fields of one post in a reply, with the author's id and name.
// safety: only the author's id and name. never the email (api shape rules, section 7).
const POST_VIEW_SELECT = {
  id: true,
  groupId: true,
  authorId: true,
  title: true,
  body: true,
  isPinned: true,
  createdAt: true,
  updatedAt: true,
  author: { select: { id: true, name: true } },
} satisfies Prisma.GroupPostSelect;

// the type of one view row.
type PostViewRow = Prisma.GroupPostGetPayload<{ select: typeof POST_VIEW_SELECT }>;

// the few group fields the access checks need. "membersCanPost" is the leader's switch (decided in week 1).
const GROUP_ACCESS_SELECT = {
  id: true,
  title: true,
  leaderId: true,
  status: true,
  membersCanPost: true,
} satisfies Prisma.GroupSelect;

// the type of one group row from the select above.
type GroupAccess = Prisma.GroupGetPayload<{ select: typeof GROUP_ACCESS_SELECT }>;

// a post together with its group, after the access check has passed.
interface PostContext {
  post: PostRow;
  group: GroupAccess;
}

// one post in a reply. the response interceptor changes the keys to snake_case (isPinned becomes is_pinned).
export interface PostView {
  id: number;
  groupId: number;
  title: string | null;
  // safety: the frontend must show the body as plain text, never as html (xss).
  body: string;
  isPinned: boolean;
  author: IdName;
  // "leader" when the author leads the group now, otherwise "member". the frontend shows a badge.
  authorRole: GroupMemberRole;
  // true when the person who asked may edit this post (only the author, and never in an archived group).
  canEdit: boolean;
  // true when the person who asked may delete this post (the author or the leader, never in an archived group).
  canDelete: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// the small reply after deleting a post. the post itself is gone from every view, so it is not sent back.
export interface DeletePostResult {
  id: number;
  deleted: boolean;
}

// builds the bell sentence for a leader post: the title, or the start of the body when there is no title.
// the start is cut at 60 characters and ends with "...", so the bell list stays one short line.
function leaderPostMessage(groupTitle: string, title: string | null, body: string): string {
  const preview =
    title ??
    (body.length > NOTIFICATION_PREVIEW_LENGTH ? `${body.slice(0, NOTIFICATION_PREVIEW_LENGTH).trimEnd()}...` : body);
  return `New post from the leader in ${groupTitle}: ${preview}`;
}

// turns one view row into the reply shape, with the rights of the person who asked.
// every field is written out by hand, so a field added to the query later never reaches the reply by accident.
// safety: the two "can" flags only help the frontend show buttons. the server still checks every action itself.
function toPostView(row: PostViewRow, group: GroupAccess, viewerId: number): PostView {
  const archived = group.status === GroupStatus.archived;
  return {
    id: row.id,
    groupId: row.groupId,
    title: row.title,
    body: row.body,
    isPinned: row.isPinned,
    author: { id: row.author.id, name: row.author.name },
    authorRole: row.authorId === group.leaderId ? GroupMemberRole.leader : GroupMemberRole.member,
    canEdit: !archived && row.authorId === viewerId,
    canDelete: !archived && (row.authorId === viewerId || group.leaderId === viewerId),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

// refuses changes in an archived group. active and closed groups may still post (decision 13).
function assertGroupNotArchived(group: GroupAccess): void {
  if (group.status === GroupStatus.archived) {
    throw new ConflictException(POST_GROUP_ARCHIVED_MESSAGE);
  }
}

// @Injectable() tells nestjs that this class can be created by nestjs and given to other classes (dependency injection).
@Injectable()
// the posts service. it owns the posts inside a group: writing, reading, editing, deleting, and pinning.
// there is no global feed: every post belongs to exactly one group, and only its active members can see it.
// the problem it solves: important notices (exam tips, a changed room) stay on top inside the group,
// instead of getting lost in a fast chat.
export class PostsService {
  // the constructor receives the database connection and the notification service from nestjs.
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  // an active member writes a post. the leader can always post. a member can post only when the group's
  // "members can post" setting is on (decided in week 1, off by default).
  // a post by the leader tells every other active member (leader_post_created), in the same transaction.
  async createPost(groupId: number, userId: number, dto: CreatePostDto): Promise<PostView> {
    const postId = await runSerializable(this.prisma, async (tx) => {
      // the group must be live, and the person must be an active member. everyone else gets the group's 404.
      const group = await this.findLiveGroup(tx, groupId);
      if (!group || !(await this.findActiveMembership(tx, groupId, userId))) {
        throw new NotFoundException(GROUP_NOT_FOUND_MESSAGE);
      }

      // safety: the leader is read from the database (groups.leader_id), never from the request.
      const isLeader = group.leaderId === userId;
      if (!isLeader && !group.membersCanPost) {
        throw new ForbiddenException(MEMBERS_CANNOT_POST_MESSAGE);
      }
      assertGroupNotArchived(group);

      // the post row. each field is copied one by one, so the dto is never spread into the query.
      // safety: the author comes from the login cookie, never from the body. a new post is never pinned.
      const post = await tx.groupPost.create({
        data: { groupId, authorId: userId, title: dto.title ?? null, body: dto.body },
        select: { id: true },
      });

      // only a leader post sends a notification. member posts send nothing, to avoid noise (fixed values file, B1).
      if (isLeader) {
        await this.notifyMembers(tx, group, userId, post.id, leaderPostMessage(group.title, dto.title ?? null, dto.body));
      }

      return post.id;
    });

    return this.getPost(postId, userId);
  }

  // gives one page of a group's posts: pinned posts first, then the rest, the newest first.
  // only an active member may see them. everyone else gets the group's 404.
  async listPosts(groupId: number, viewerId: number, dto: PaginationQueryDto): Promise<PaginatedResult<PostView>> {
    // the paging numbers. a bad or missing "page" or "limit" is fixed here, never refused.
    const params = getPaginationParams({ page: dto.page, limit: dto.limit });

    const group = await this.findLiveGroup(this.prisma, groupId);
    if (!group || !(await this.findActiveMembership(this.prisma, groupId, viewerId))) {
      throw new NotFoundException(GROUP_NOT_FOUND_MESSAGE);
    }

    // deleted posts and posts by hidden accounts never show.
    const where: Prisma.GroupPostWhereInput = { groupId, deletedAt: null, author: VISIBLE_AUTHOR };

    // the total and the page, read at the same time and outside a transaction, because of the linked author field.
    // "isPinned: desc" puts pinned posts (true) before the others. the id breaks ties, so pages never repeat a post.
    const [total, rows] = await Promise.all([
      this.prisma.groupPost.count({ where }),
      this.prisma.groupPost.findMany({
        where,
        orderBy: [
          { isPinned: Prisma.SortOrder.desc },
          { createdAt: Prisma.SortOrder.desc },
          { id: Prisma.SortOrder.desc },
        ],
        skip: params.skip,
        take: params.take,
        select: POST_VIEW_SELECT,
      }),
    ]);

    return paginated(
      rows.map((row) => toPostView(row, group, viewerId)),
      params,
      total,
    );
  }

  // gives one post to an active member of its group.
  async getPost(postId: number, viewerId: number): Promise<PostView> {
    const { group } = await this.loadForMember(this.prisma, postId, viewerId);

    // the full row with the author's name, read outside a transaction.
    const row = await this.prisma.groupPost.findUnique({ where: { id: postId }, select: POST_VIEW_SELECT });
    if (!row) {
      throw new NotFoundException(POST_NOT_FOUND_MESSAGE);
    }
    return toPostView(row, group, viewerId);
  }

  // the author changes the title or the body of their own post. the leader cannot change someone else's words.
  // a missing field is not changed. null clears the title.
  async updatePost(postId: number, userId: number, dto: UpdatePostDto): Promise<PostView> {
    // the allowed fields are copied one by one. prisma skips a field whose value is undefined.
    const data: Prisma.GroupPostUncheckedUpdateInput = { title: dto.title, body: dto.body };

    // an empty body changes nothing. it is most likely a mistake in the form, so it gives a clear 400 error.
    if (Object.values(data).every((value) => value === undefined)) {
      throw new BadRequestException(NOTHING_TO_UPDATE_MESSAGE);
    }

    await runSerializable(this.prisma, async (tx) => {
      const { post, group } = await this.loadForMember(tx, postId, userId);
      if (post.authorId !== userId) {
        throw new ForbiddenException(POST_AUTHOR_ONLY_MESSAGE);
      }
      assertGroupNotArchived(group);

      await tx.groupPost.update({ where: { id: postId }, data });
    });

    return this.getPost(postId, userId);
  }

  // the author deletes their own post, or the leader deletes any post (decision 4).
  // it is a soft delete: deleted_at is set, so the row stays for reports in week 10, but it never shows again.
  async deletePost(postId: number, userId: number): Promise<DeletePostResult> {
    await runSerializable(this.prisma, async (tx) => {
      const { post, group } = await this.loadForMember(tx, postId, userId);
      if (post.authorId !== userId && group.leaderId !== userId) {
        throw new ForbiddenException(POST_DELETE_NOT_ALLOWED_MESSAGE);
      }
      assertGroupNotArchived(group);

      // the pin is taken off too, so a deleted post never keeps one of the three pin places.
      await tx.groupPost.update({
        where: { id: postId },
        data: { deletedAt: new Date(), isPinned: false },
      });
    });

    return { id: postId, deleted: true };
  }

  // the leader pins a post, so it stays on top of the list. pinning a pinned post again changes nothing.
  // a group can have at most 3 pinned posts (decision 6). the count and the change run in one serializable
  // transaction, so two pins at the same moment can never push a group to 4.
  async pinPost(postId: number, userId: number): Promise<PostView> {
    await runSerializable(this.prisma, async (tx) => {
      const { post, group } = await this.loadForLeader(tx, postId, userId);
      if (post.isPinned) {
        return;
      }

      // only visible pins count, the same rule as the list.
      const pinned = await tx.groupPost.count({
        where: { groupId: group.id, isPinned: true, deletedAt: null, author: VISIBLE_AUTHOR },
      });
      if (pinned >= MAX_PINNED_POSTS) {
        throw new ConflictException(PIN_LIMIT_MESSAGE);
      }

      await tx.groupPost.update({ where: { id: postId }, data: { isPinned: true } });
    });

    return this.getPost(postId, userId);
  }

  // the leader unpins a post. unpinning a post that is not pinned changes nothing.
  async unpinPost(postId: number, userId: number): Promise<PostView> {
    await runSerializable(this.prisma, async (tx) => {
      const { post } = await this.loadForLeader(tx, postId, userId);
      if (!post.isPinned) {
        return;
      }
      await tx.groupPost.update({ where: { id: postId }, data: { isPinned: false } });
    });

    return this.getPost(postId, userId);
  }

  // ---------- private helpers ----------

  // finds a live group (not removed, not deleted), or null.
  private findLiveGroup(client: Prisma.TransactionClient, groupId: number): Promise<GroupAccess | null> {
    return client.group.findFirst({
      where: { id: groupId, deletedAt: null, status: { not: GroupStatus.removed } },
      select: GROUP_ACCESS_SELECT,
    });
  }

  // finds the person's active membership in a group, or null.
  // safety: a person who left or was removed loses access at once, because only an active row counts.
  private findActiveMembership(client: Prisma.TransactionClient, groupId: number, userId: number) {
    return client.groupMember.findFirst({
      where: { groupId, userId, status: GroupMemberStatus.active },
      select: { id: true },
    });
  }

  // reads a visible post and its group, and checks that the person is an active member.
  // every hidden case (unknown, deleted, hidden author, removed group, not a member) gives the same 404.
  private async loadForMember(client: Prisma.TransactionClient, postId: number, userId: number): Promise<PostContext> {
    const post = await client.groupPost.findFirst({
      where: { id: postId, deletedAt: null, author: VISIBLE_AUTHOR },
      select: POST_ROW_SELECT,
    });
    if (!post) {
      throw new NotFoundException(POST_NOT_FOUND_MESSAGE);
    }

    const group = await this.findLiveGroup(client, post.groupId);
    if (!group || !(await this.findActiveMembership(client, group.id, userId))) {
      throw new NotFoundException(POST_NOT_FOUND_MESSAGE);
    }

    return { post, group };
  }

  // the same as loadForMember, plus: only the leader may go on, and an archived group refuses the change.
  private async loadForLeader(client: Prisma.TransactionClient, postId: number, userId: number): Promise<PostContext> {
    const context = await this.loadForMember(client, postId, userId);
    if (context.group.leaderId !== userId) {
      throw new ForbiddenException(LEADER_ONLY_MESSAGE);
    }
    assertGroupNotArchived(context.group);
    return context;
  }

  // saves one leader_post_created notification for every other active member, inside the caller's transaction.
  // safety: suspended and deleted accounts are skipped, the same as in every other view.
  private async notifyMembers(
    tx: Prisma.TransactionClient,
    group: GroupAccess,
    actorId: number,
    postId: number,
    message: string,
  ): Promise<void> {
    const recipients = await tx.groupMember.findMany({
      where: {
        groupId: group.id,
        status: GroupMemberStatus.active,
        userId: { not: actorId },
        user: VISIBLE_AUTHOR,
      },
      select: { userId: true },
    });

    // every notification uses the same four payload keys. related_id is the post id.
    const notes: NewNotification[] = recipients.map((recipient) => ({
      userId: recipient.userId,
      type: NOTIFICATION_TYPES.LEADER_POST_CREATED,
      payload: { group_id: group.id, group_title: group.title, message, related_id: postId },
    }));

    await this.notifications.createMany(notes, tx);
  }
}
