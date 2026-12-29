// imports: "Injectable" marks a class so nestjs can create it and hand it to other classes.
// the three exceptions are the errors this service throws: 409, 403, and 404.
import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
// import: "Prisma" gives the select and filter tools. the other three hold the fixed words from the schema.
// safety: the fixed words come from the generated client and are never typed by hand, so a typo cannot create a wrong status.
import { GroupMemberStatus, GroupStatus, Prisma, UserStatus } from '../generated/prisma/client';
// import: prismaservice is the one shared database connection. nestjs hands it in.
import { PrismaService } from '../prisma/prisma.service';
// import: the shared helper that runs database work in a serializable transaction and retries a collision.
import { runSerializable } from '../common/database/run-serializable';
// imports: the shared cursor paging tools.
import { CursorPage, CursorQuery, cursorPage, getCursorParams } from '../common/pagination/cursor';
// import: the group "not found" message, so chat gives exactly the same 404 as the http group routes.
import { GROUP_NOT_FOUND_MESSAGE } from '../groups/groups.constants';
// import: the rooms service, which tells open screens that a message was deleted.
import { ChatRoomsService } from './chat-rooms.service';
// imports: the chat messages.
import {
  CHAT_DELETE_ARCHIVED_MESSAGE,
  CHAT_GROUP_ARCHIVED_MESSAGE,
  MESSAGE_DELETE_NOT_ALLOWED_MESSAGE,
  MESSAGE_NOT_FOUND_MESSAGE,
} from './chat.constants';

// the few group fields that the chat checks need. "leaderId" is needed for the delete rule.
const CHAT_GROUP_SELECT = { id: true, status: true, leaderId: true } satisfies Prisma.GroupSelect;

// the type of one group row from the select above. it is built from the select, so the two can never disagree.
export type ChatGroup = Prisma.GroupGetPayload<{ select: typeof CHAT_GROUP_SELECT }>;

// the filter for authors whose messages may be shown: active accounts that are not deleted.
// safety: a suspended or deleted person is hidden in every view (api shape rules, section 7), the same rule as posts.
// people who left a group or were removed stay visible, because their account is still active.
export const VISIBLE_AUTHOR = { status: UserStatus.active, deletedAt: null } satisfies Prisma.UserWhereInput;

// the fields of one saved message, with the author's id and name.
// safety: only the author's id and name. never the email (api shape rules, section 7).
const MESSAGE_VIEW_SELECT = {
  id: true,
  groupId: true,
  body: true,
  createdAt: true,
  user: { select: { id: true, name: true } },
} satisfies Prisma.MessageSelect;

// the type of one message row from the select above.
type MessageViewRow = Prisma.MessageGetPayload<{ select: typeof MESSAGE_VIEW_SELECT }>;

// one saved message, inside the code (camelCase, a real bigint id, a real date).
// the history route sends it through the response interceptor, which makes the keys snake_case and the id text,
// so the history items have exactly the same shape as the live "new_message" event.
export interface MessageView {
  // messages.id is a bigint column, because chat tables grow fast.
  id: bigint;
  groupId: number;
  // safety: the frontend must show the body as plain text, never as html (xss).
  body: string;
  author: { id: number; name: string };
  createdAt: Date;
}

// one message as it travels over the socket: snake_case keys, the id as a text, and the time as utc text.
// socket events do not pass through the http response interceptor, so this shape is built by hand.
export interface MessagePayload {
  // safety: json cannot carry a bigint safely, so the id is sent as text, like "9007" (api shape rules, section 5).
  id: string;
  group_id: number;
  body: string;
  author: { id: number; name: string };
  created_at: string;
}

// the reply of the delete route: { "id": "9007", "deleted": true }, the same shape as a deleted post.
// the interceptor turns the bigint id into text.
export interface DeleteMessageResult {
  id: bigint;
  deleted: true;
}

// turns one database row into the message view.
// every field is written out by hand, so a field added to the query later never reaches the reply by accident.
function toMessageView(row: MessageViewRow): MessageView {
  return {
    id: row.id,
    groupId: row.groupId,
    body: row.body,
    author: { id: row.user.id, name: row.user.name },
    createdAt: row.createdAt,
  };
}

// turns a message view into the shape that is sent over the socket.
export function toMessagePayload(view: MessageView): MessagePayload {
  return {
    id: view.id.toString(),
    group_id: view.groupId,
    body: view.body,
    author: { id: view.author.id, name: view.author.name },
    created_at: view.createdAt.toISOString(),
  };
}

// @Injectable() tells nestjs that this class can be created by nestjs and given to other classes (dependency injection).
@Injectable()
// the messages service. it owns the database rules of the group chat: who may read, send, and delete.
// the problem it solves: study partners can talk in real time inside their own group, and scroll back
// to earlier advice, instead of moving to a messy outside chat app where strangers and removed people can still read along.
export class MessagesService {
  // the constructor receives the database connection and the rooms service from nestjs.
  constructor(
    private readonly prisma: PrismaService,
    private readonly rooms: ChatRoomsService,
  ) {}

  // gives the group when the person may read its messages, or null.
  // the person must be an active member of a group that is not removed or deleted.
  // an archived group is still given back, because its old messages stay readable. only changes are refused there.
  async findReadableGroup(groupId: number, userId: number): Promise<ChatGroup | null> {
    // a removed or deleted group acts as if it does not exist.
    const group = await this.findLiveGroup(this.prisma, groupId);
    if (!group) {
      return null;
    }

    // safety: a person who left or was removed loses access at once, because only an active row counts.
    if (!(await this.isActiveMember(this.prisma, groupId, userId))) {
      return null;
    }

    return group;
  }

  // saves one message from an active member and gives it back with the author's name.
  // a non-member, a person who left or was removed, and a removed or deleted group all get the group's 404.
  // an archived group gets 409.
  // the checks and the save run one after the other in the same request. a removal that commits a moment later
  // counts as later, and from then on the per-message check refuses this person.
  async createMessage(groupId: number, userId: number, body: string): Promise<MessageView> {
    // the person must be allowed to read the group first. everyone else gets the same 404.
    const group = await this.findReadableGroup(groupId, userId);
    if (!group) {
      throw new NotFoundException(GROUP_NOT_FOUND_MESSAGE);
    }

    // an archived group is kept only for history, so it takes no new messages.
    // active and closed groups both allow chat (a closed group only stops new members from joining).
    if (group.status === GroupStatus.archived) {
      throw new ConflictException(CHAT_GROUP_ARCHIVED_MESSAGE);
    }

    // save the message. each field is copied one by one, so no outside object is spread into the query.
    // safety: the sender comes from the login cookie, never from the event data.
    const row = await this.prisma.message.create({
      data: { groupId, userId, body },
      select: MESSAGE_VIEW_SELECT,
    });

    return toMessageView(row);
  }

  // gives one page of a group's history, for the "load older messages" part of the chat page.
  // the newest page comes first. each next page holds the messages older than "before_id".
  // inside one page the messages are oldest first, so the frontend can show the page top to bottom as it is.
  // safety: the membership is checked on every request, so a removed member gets 404 at once with their own login.
  async listHistory(groupId: number, viewerId: number, query: CursorQuery): Promise<CursorPage<MessageView>> {
    // a non-member, a removed member, and a removed or deleted group all get the group's 404.
    if (!(await this.findReadableGroup(groupId, viewerId))) {
      throw new NotFoundException(GROUP_NOT_FOUND_MESSAGE);
    }

    // read the cursor and the page size (default 30, at most 50).
    const params = getCursorParams(query);

    // the filter: this group, not deleted, written by a visible account, and older than the cursor when one is given.
    // safety: soft-deleted messages are never shown (api shape rules, section 7).
    const where: Prisma.MessageWhereInput = { groupId, deletedAt: null, user: VISIBLE_AUTHOR };
    if (params.beforeId !== null) {
      where.id = { lt: params.beforeId };
    }

    // newest first, one row more than the page shows. the (group_id, id) index makes this fast even in a big table.
    const rows = await this.prisma.message.findMany({
      where,
      orderBy: { id: Prisma.SortOrder.desc },
      take: params.take,
      select: MESSAGE_VIEW_SELECT,
    });

    // build the page (the helper drops the extra row and sets next_cursor), then turn it to oldest first.
    const page = cursorPage<MessageView>(rows.map(toMessageView), params, (message) => message.id);
    return new CursorPage([...page.items].reverse(), page.meta);
  }

  // the author deletes their own message, or the leader deletes any message in the group.
  // it is a soft delete: deleted_at is set, so the row stays for reports later, but it never shows again.
  // the checks and the change run in one serializable transaction, so a leader change or a removal at the
  // same moment can never let the wrong person delete.
  // every hidden case (unknown, already deleted, hidden author, removed group, not a member) gives the same 404.
  async deleteMessage(messageId: bigint, userId: number): Promise<DeleteMessageResult> {
    const groupId = await runSerializable(this.prisma, async (tx) => {
      // the message must exist, must not be deleted already, and its author must be visible.
      const message = await tx.message.findFirst({
        where: { id: messageId, deletedAt: null, user: VISIBLE_AUTHOR },
        select: { id: true, groupId: true, userId: true },
      });
      if (!message) {
        throw new NotFoundException(MESSAGE_NOT_FOUND_MESSAGE);
      }

      // the person must be an active member of a live group. a stranger cannot tell that the message exists.
      const group = await this.findLiveGroup(tx, message.groupId);
      if (!group || !(await this.isActiveMember(tx, group.id, userId))) {
        throw new NotFoundException(MESSAGE_NOT_FOUND_MESSAGE);
      }

      // only the author or the leader may delete. the leader is read from the group row, inside this transaction.
      if (message.userId !== userId && group.leaderId !== userId) {
        throw new ForbiddenException(MESSAGE_DELETE_NOT_ALLOWED_MESSAGE);
      }

      // an archived group's history never changes.
      if (group.status === GroupStatus.archived) {
        throw new ConflictException(CHAT_DELETE_ARCHIVED_MESSAGE);
      }

      // the soft delete.
      await tx.message.update({ where: { id: messageId }, data: { deletedAt: new Date() } });
      return group.id;
    });

    // the delete is saved, so every open screen in the group takes the message away now.
    // this runs after the transaction, so a refused or rolled-back delete never reaches the room.
    this.rooms.announceMessageDeleted(groupId, messageId);

    return { id: messageId, deleted: true };
  }

  // finds a group that is not removed or deleted, or null.
  // "client" is the shared connection or a transaction, so the same check works inside and outside a transaction.
  private findLiveGroup(client: Prisma.TransactionClient, groupId: number): Promise<ChatGroup | null> {
    return client.group.findFirst({
      where: { id: groupId, deletedAt: null, status: { not: GroupStatus.removed } },
      select: CHAT_GROUP_SELECT,
    });
  }

  // checks whether the person has an active member row in the group right now.
  private async isActiveMember(client: Prisma.TransactionClient, groupId: number, userId: number): Promise<boolean> {
    const membership = await client.groupMember.findFirst({
      where: { groupId, userId, status: GroupMemberStatus.active },
      select: { id: true },
    });
    return membership !== null;
  }
}
