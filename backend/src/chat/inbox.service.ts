// borrows "Injectable" (nestjs may create this class), "Logger", the 404 and 409 errors,
// and "OnModuleInit", a method that nestjs calls once at start.
import { ConflictException, Injectable, Logger, NotFoundException, OnModuleInit } from '@nestjs/common';
// borrows the fixed state words and the query types of prisma.
import { GroupMemberRole, GroupMemberStatus, GroupStatus, Prisma } from '../generated/prisma/client';
// borrows the page-number helpers.
import { getPaginationParams, paginated, PaginatedResult } from '../common/pagination/pagination';
// borrows only the type of the "page" and "limit" input.
import type { InboxQueryDto } from './dto/inbox-query.dto';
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

// the sentence for a chat where nobody has written.
export const NOTHING_TO_MARK_UNREAD_MESSAGE = 'There is no message to mark as unread';

// how many chats one person may pin, and the sentence for one more.
export const MAX_PINNED_CHATS = 3;
export const PIN_LIMIT_MESSAGE = `You can pin up to ${MAX_PINNED_CHATS} chats. Unpin one first`;

// a pin from before the latest join is forgotten, so a person who comes back starts clean.
function isPinnedNow(row: { pinnedAt?: Date | null; joinedAt: Date }): boolean {
  return Boolean(row.pinnedAt) && row.pinnedAt! >= row.joinedAt;
}

// one row of the inbox.
export interface InboxItem {
  groupId: number;
  title: string;
  status: GroupStatus;
  // the person's role. the frontend hides "report" from the leader.
  myRole: GroupMemberRole;
  // true while the person has muted this chat.
  isMuted: boolean;
  // true while the person has pinned this chat to the top.
  isPinned: boolean;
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
  async listInbox(userId: number, dto: InboxQueryDto): Promise<PaginatedResult<InboxItem>> {
    const params = getPaginationParams({ page: dto.page, limit: dto.limit });
    const all = await this.buildInbox(userId);
    // the search looks in the group name, and capital letters do not matter.
    const words = dto.search?.trim().toLowerCase();
    const items = words ? all.filter((item) => item.title.toLowerCase().includes(words)) : all;
    // a student is in few groups, so the sorted list is cut into pages here.
    return paginated(items.slice(params.skip, params.skip + params.take), params, items.length);
  }

  // the total of unread messages, for the badge in the header.
  async countUnread(userId: number): Promise<{ unreadCount: number }> {
    const memberships = await this.findMemberships(userId);
    // a muted chat adds nothing to the number in the header.
    const loud = memberships.filter((row) => !row.mutedAt);
    const counts = await this.countByGroup(userId, loud);
    // a chat that was marked by hand counts as one, when it has no real unread message.
    return { unreadCount: loud.reduce((sum, row) => sum + (counts.get(row.groupId) ?? (row.markedUnread ? 1 : 0)), 0) };
  }

  // remembers that this person has seen everything in one group chat.
  async markRead(groupId: number, userId: number): Promise<{ groupId: number; unreadCount: number }> {
    // safety: only an active member of a live group gets past this line.
    if (!(await this.messages.findReadableGroup(groupId, userId))) {
      throw new NotFoundException(GROUP_NOT_FOUND_MESSAGE);
    }

    // opening a chat also clears the "marked as unread" flag.
    const cleared = await this.prisma.groupMember.updateMany({
      where: { groupId, userId, status: GroupMemberStatus.active, markedUnread: true },
      data: { markedUnread: false },
    });
    // whether something changed that other tabs should hear about.
    let changed = cleared.count > 0;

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
      changed = changed || count > 0;
    }

    // other open tabs of the same person load the inbox again.
    if (changed) {
      this.rooms.emitToUsers([userId], CHAT_EVENTS.inboxChanged, { group_id: groupId });
    }

    return { groupId, unreadCount: 0 };
  }

  // marks one chat as "come back to this". it only sets a flag, so any chat with a message
  // can be marked, even one where the person wrote every message.
  async markUnread(groupId: number, userId: number): Promise<{ groupId: number; unreadCount: number }> {
    await this.assertReadable(groupId, userId);

    // an empty chat has nothing to come back to.
    const message = await this.prisma.message.findFirst({
      where: { groupId, deletedAt: null, user: VISIBLE_AUTHOR },
      select: { id: true },
    });
    const { count } = message
      ? await this.prisma.groupMember.updateMany({
          where: { groupId, userId, status: GroupMemberStatus.active },
          data: { markedUnread: true },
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

  // pins or unpins one chat for this person only.
  async setPinned(groupId: number, userId: number, isPinned: boolean): Promise<{ groupId: number; isPinned: boolean }> {
    await this.assertReadable(groupId, userId);
    if (isPinned) {
      const others = (await this.findMemberships(userId)).filter((row) => row.groupId !== groupId && isPinnedNow(row));
      if (others.length >= MAX_PINNED_CHATS) {
        throw new ConflictException(PIN_LIMIT_MESSAGE);
      }
    }
    await this.prisma.groupMember.updateMany({
      where: { groupId, userId, status: GroupMemberStatus.active },
      data: { pinnedAt: isPinned ? new Date() : null },
    });
    this.rooms.emitToUsers([userId], CHAT_EVENTS.inboxChanged, { group_id: groupId });
    return { groupId, isPinned };
  }

  // says whether this person has muted one chat. the chat window asks, to name its menu choice.
  async getMuted(groupId: number, userId: number): Promise<{ isMuted: boolean }> {
    await this.assertReadable(groupId, userId);
    const membership = await this.prisma.groupMember.findFirst({
      where: { groupId, userId, status: GroupMemberStatus.active },
      select: { mutedAt: true },
    });
    return { isMuted: Boolean(membership?.mutedAt) };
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
        markedUnread: true,
        pinnedAt: true,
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

    // pinned chats come first. then groups with a message (higher id first), then the newest join first.
    const sorted = [...memberships].sort((a, b) => {
      const pinned = Number(isPinnedNow(b)) - Number(isPinnedNow(a));
      if (pinned !== 0) {
        return pinned;
      }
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
        isPinned: isPinnedNow(row),
        lastMessage: last
          ? { id: last.id, body: last.body, createdAt: last.createdAt, author: { id: last.user.id, name: last.user.name } }
          : null,
        unreadCount: counts.get(row.groupId) ?? (row.markedUnread ? 1 : 0),
      };
    });
  }
}
