// borrows "Injectable" (nestjs may create this class), "Logger", the 404 and 409 errors,
// and "OnModuleInit", a method that nestjs calls once at start.
import { ConflictException, Injectable, Logger, NotFoundException, OnModuleInit } from '@nestjs/common';
// borrows the fixed state words and the query types of prisma.
import { GroupMemberRole, GroupMemberStatus, GroupStatus, Prisma } from '../generated/prisma/client';
// borrows the page-number helpers.
import { getPaginationParams, paginated, PaginatedResult } from '../common/pagination/pagination';
// borrows only the type of the "page" and "limit" input.
import type { PaginationQueryDto } from '../common/pagination/pagination-query.dto';
// borrows the sentence for an unknown group.
import { GROUP_NOT_FOUND_MESSAGE } from '../groups/groups.constants';
// borrows the shared database connection.
import { PrismaService } from '../prisma/prisma.service';
// borrows the live door to open connections.
import { ChatRoomsService } from './chat-rooms.service';
// borrows the live event names.
import { CHAT_EVENTS } from './chat.constants';
// borrows the membership check, the rule for visible authors, and the shape of a live message.
import { MessagePayload, MessagesService, VISIBLE_AUTHOR } from './messages.service';

// the sentence for a chat where only the person has written, or nobody.
export const NOTHING_TO_MARK_UNREAD_MESSAGE = 'There is no message from another member to mark as unread';

// one row of the inbox.
export interface InboxItem {
  groupId: number;
  title: string;
  status: GroupStatus;
  // the person's role. the frontend hides "report" from the leader.
  myRole: GroupMemberRole;
  // true while the person has muted this chat.
  isMuted: boolean;
  // empty when nobody has written in the group yet.
  lastMessage: { id: bigint; body: string; createdAt: Date; author: { id: number; name: string } } | null;
  unreadCount: number;
}

// @Injectable() tells nestjs that this class can be created by nestjs and given to other classes.
@Injectable()
// the messages inbox. it solves a real problem: a student in several study groups
// sees at once which group has news, without opening each chat.
export class InboxService implements OnModuleInit {
  // writes short lines to the server log, marked with the class name.
  private readonly logger = new Logger(InboxService.name);

  // the constructor receives the helpers from nestjs.
  constructor(
    private readonly prisma: PrismaService,
    private readonly messages: MessagesService,
    private readonly rooms: ChatRoomsService,
  ) {}

  // runs once at start: asks to hear about deleted messages.
  onModuleInit(): void {
    this.rooms.onMessageDeleted((groupId) => void this.announceGroupChanged(groupId));
  }

  // one page of the inbox, the newest message first. groups with no message come last.
  async listInbox(userId: number, dto: PaginationQueryDto): Promise<PaginatedResult<InboxItem>> {
    const params = getPaginationParams({ page: dto.page, limit: dto.limit });
    const items = await this.buildInbox(userId);
    // a student is in few groups, so the sorted list is cut into pages here.
    return paginated(items.slice(params.skip, params.skip + params.take), params, items.length);
  }

  // the total of unread messages, for the badge in the header.
  async countUnread(userId: number): Promise<{ unreadCount: number }> {
    const memberships = await this.findMemberships(userId);
    // a muted chat adds nothing to the number in the header.
    const counts = await this.countByGroup(
      userId,
      memberships.filter((row) => !row.mutedAt),
    );
    return { unreadCount: [...counts.values()].reduce((sum, count) => sum + count, 0) };
  }

  // remembers that this person has seen everything in one group chat.
  async markRead(groupId: number, userId: number): Promise<{ groupId: number; unreadCount: number }> {
    // safety: only an active member of a live group gets past this line.
    if (!(await this.messages.findReadableGroup(groupId, userId))) {
      throw new NotFoundException(GROUP_NOT_FOUND_MESSAGE);
    }

    // the newest message of the group, deleted ones included, because only its number matters.
    const newest = await this.prisma.message.findFirst({
      where: { groupId },
      orderBy: { id: Prisma.SortOrder.desc },
      select: { id: true },
    });

    if (newest) {
      // the marker only moves forward, so two calls at the same time cannot move it back.
      const { count } = await this.prisma.groupMember.updateMany({
        where: {
          groupId,
          userId,
          status: GroupMemberStatus.active,
          OR: [{ lastReadMessageId: null }, { lastReadMessageId: { lt: newest.id } }],
        },
        data: { lastReadMessageId: newest.id },
      });
      // other open tabs of the same person load the inbox again.
      if (count > 0) {
        this.rooms.emitToUsers([userId], CHAT_EVENTS.inboxChanged, { group_id: groupId });
      }
    }

    return { groupId, unreadCount: 0 };
  }

  // makes one chat look unread again, by moving the marker to just before the newest message of someone else.
  async markUnread(groupId: number, userId: number): Promise<{ groupId: number; unreadCount: number }> {
    await this.assertReadable(groupId, userId);

    // the newest visible message of another person. the own messages never count as unread.
    const newest = await this.prisma.message.findFirst({
      where: { groupId, userId: { not: userId }, deletedAt: null, user: VISIBLE_AUTHOR },
      orderBy: { id: Prisma.SortOrder.desc },
      select: { id: true, createdAt: true },
    });
    // a message from before the person joined never counts either.
    const { count } = newest
      ? await this.prisma.groupMember.updateMany({
          where: { groupId, userId, status: GroupMemberStatus.active, joinedAt: { lte: newest.createdAt } },
          // ids grow with time, so "one less" leaves exactly this message unread.
          data: { lastReadMessageId: newest.id - 1n },
        })
      : { count: 0 };
    if (count === 0) {
      throw new ConflictException(NOTHING_TO_MARK_UNREAD_MESSAGE);
    }

    this.rooms.emitToUsers([userId], CHAT_EVENTS.inboxChanged, { group_id: groupId });
    return { groupId, unreadCount: 1 };
  }

  // mutes or unmutes one chat for this person only.
  async setMuted(groupId: number, userId: number, isMuted: boolean): Promise<{ groupId: number; isMuted: boolean }> {
    await this.assertReadable(groupId, userId);
    await this.prisma.groupMember.updateMany({
      where: { groupId, userId, status: GroupMemberStatus.active },
      data: { mutedAt: isMuted ? new Date() : null },
    });
    this.rooms.emitToUsers([userId], CHAT_EVENTS.inboxChanged, { group_id: groupId });
    return { groupId, isMuted };
  }

  // safety: stops everyone who is not an active member of a live group.
  private async assertReadable(groupId: number, userId: number): Promise<void> {
    if (!(await this.messages.findReadableGroup(groupId, userId))) {
      throw new NotFoundException(GROUP_NOT_FOUND_MESSAGE);
    }
  }

  // sends a new message to the header of every active member. it never throws,
  // because the message is already saved.
  async announceNewMessage(message: MessagePayload): Promise<void> {
    try {
      const group = await this.findAudience(message.group_id);
      if (group) {
        this.rooms.emitToUsers(group.userIds, CHAT_EVENTS.inboxMessage, {
          group_id: message.group_id,
          group_title: group.title,
          message,
        });
      }
    } catch {
      // safety: the message text is not logged.
      this.logger.error('could not update the inboxes after a new message');
    }
  }

  // tells every active member to load the inbox again. it never throws.
  async announceGroupChanged(groupId: number): Promise<void> {
    try {
      const group = await this.findAudience(groupId);
      if (group) {
        this.rooms.emitToUsers(group.userIds, CHAT_EVENTS.inboxChanged, { group_id: groupId });
      }
    } catch {
      this.logger.error('could not update the inboxes after a change');
    }
  }

  // the title and the people who may hear about a group, read fresh each time.
  // safety: a person who left or was removed is not in this list, so nothing reaches them.
  private async findAudience(groupId: number): Promise<{ title: string; userIds: number[] } | null> {
    const group = await this.prisma.group.findFirst({
      where: { id: groupId, deletedAt: null, status: { not: GroupStatus.removed } },
      select: {
        title: true,
        members: { where: { status: GroupMemberStatus.active }, select: { userId: true } },
      },
    });
    return group ? { title: group.title, userIds: group.members.map((member) => member.userId) } : null;
  }

  // the person's active memberships in active and closed groups.
  private findMemberships(userId: number) {
    return this.prisma.groupMember.findMany({
      where: {
        userId,
        status: GroupMemberStatus.active,
        group: { deletedAt: null, status: { in: [GroupStatus.active, GroupStatus.closed] } },
      },
      select: {
        groupId: true,
        joinedAt: true,
        lastReadMessageId: true,
        role: true,
        mutedAt: true,
        group: { select: { title: true, status: true } },
      },
    });
  }

  // counts the unread messages of all groups with one query.
  private async countByGroup(
    userId: number,
    memberships: { groupId: number; joinedAt: Date; lastReadMessageId: bigint | null }[],
  ): Promise<Map<number, number>> {
    // with no group there is nothing to ask.
    if (memberships.length === 0) {
      return new Map();
    }
    const rows = await this.prisma.message.groupBy({
      by: ['groupId'],
      where: {
        // unread means: written by another person, still visible, ...
        userId: { not: userId },
        deletedAt: null,
        user: VISIBLE_AUTHOR,
        // ... after the person joined, and newer than the last one seen.
        OR: memberships.map((row) => ({
          groupId: row.groupId,
          createdAt: { gte: row.joinedAt },
          id: { gt: row.lastReadMessageId ?? 0n },
        })),
      },
      _count: { _all: true },
    });
    return new Map(rows.map((row) => [row.groupId, row._count._all]));
  }

  // builds the whole inbox of one person, sorted.
  private async buildInbox(userId: number): Promise<InboxItem[]> {
    const memberships = await this.findMemberships(userId);
    if (memberships.length === 0) {
      return [];
    }

    // the number of the newest visible message in each group. ids grow with time.
    const newestPerGroup = await this.prisma.message.groupBy({
      by: ['groupId'],
      where: { groupId: { in: memberships.map((row) => row.groupId) }, deletedAt: null, user: VISIBLE_AUTHOR },
      _max: { id: true },
    });
    // then only those messages are loaded.
    const lastMessages = await this.prisma.message.findMany({
      where: { id: { in: newestPerGroup.flatMap((row) => (row._max.id === null ? [] : [row._max.id])) } },
      select: { id: true, groupId: true, body: true, createdAt: true, user: { select: { id: true, name: true } } },
    });
    const lastByGroup = new Map(lastMessages.map((message) => [message.groupId, message]));
    const counts = await this.countByGroup(userId, memberships);

    // groups with a message come first (higher id first). the others follow, the newest join first.
    const sorted = [...memberships].sort((a, b) => {
      const first = lastByGroup.get(a.groupId)?.id ?? 0n;
      const second = lastByGroup.get(b.groupId)?.id ?? 0n;
      if (first !== second) {
        return first > second ? -1 : 1;
      }
      return b.joinedAt.getTime() - a.joinedAt.getTime();
    });

    return sorted.map((row) => {
      const last = lastByGroup.get(row.groupId);
      return {
        groupId: row.groupId,
        title: row.group.title,
        status: row.group.status,
        myRole: row.role,
        isMuted: Boolean(row.mutedAt),
        lastMessage: last
          ? { id: last.id, body: last.body, createdAt: last.createdAt, author: { id: last.user.id, name: last.user.name } }
          : null,
        unreadCount: counts.get(row.groupId) ?? 0,
      };
    });
  }
}
