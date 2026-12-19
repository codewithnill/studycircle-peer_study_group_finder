// imports: "Injectable" marks a class so nestjs can create it and hand it to other classes.
// the two exceptions are the errors this service throws: 409 and 404.
import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
// import: "Prisma" gives the select tools. the other two hold the fixed words from the schema.
// safety: the fixed words come from the generated client and are never typed by hand, so a typo cannot create a wrong status.
import { GroupMemberStatus, GroupStatus, Prisma } from '../generated/prisma/client';
// import: prismaservice is the one shared database connection. nestjs hands it in.
import { PrismaService } from '../prisma/prisma.service';
// import: the group "not found" message, so chat gives exactly the same 404 as the http group routes.
import { GROUP_NOT_FOUND_MESSAGE } from '../groups/groups.constants';
// import: the chat message for an archived group.
import { CHAT_GROUP_ARCHIVED_MESSAGE } from './chat.constants';

// the few group fields that the chat checks need.
const CHAT_GROUP_SELECT = { id: true, status: true } satisfies Prisma.GroupSelect;

// the type of one group row from the select above. it is built from the select, so the two can never disagree.
export type ChatGroup = Prisma.GroupGetPayload<{ select: typeof CHAT_GROUP_SELECT }>;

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
// the messages service. it owns the database rules of the group chat: who may read and who may send.
// the problem it solves: study partners can talk in real time inside their own group,
// instead of moving to a messy outside chat app where strangers and removed people can still read along.
export class MessagesService {
  // the constructor receives the database connection from nestjs.
  constructor(private readonly prisma: PrismaService) {}

  // gives the group when the person may read its live messages, or null.
  // the person must be an active member of a group that is not removed or deleted.
  // an archived group is still given back, because its old messages stay readable. only sending is refused there.
  async findReadableGroup(groupId: number, userId: number): Promise<ChatGroup | null> {
    // a removed or deleted group acts as if it does not exist.
    const group = await this.findLiveGroup(groupId);
    if (!group) {
      return null;
    }

    // safety: a person who left or was removed loses access at once, because only an active row counts.
    if (!(await this.isActiveMember(groupId, userId))) {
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

  // finds a group that is not removed or deleted, or null.
  private findLiveGroup(groupId: number): Promise<ChatGroup | null> {
    return this.prisma.group.findFirst({
      where: { id: groupId, deletedAt: null, status: { not: GroupStatus.removed } },
      select: CHAT_GROUP_SELECT,
    });
  }

  // checks whether the person has an active member row in the group right now.
  private async isActiveMember(groupId: number, userId: number): Promise<boolean> {
    const membership = await this.prisma.groupMember.findFirst({
      where: { groupId, userId, status: GroupMemberStatus.active },
      select: { id: true },
    });
    return membership !== null;
  }
}
