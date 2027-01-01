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
import {
  GroupMemberRole,
  GroupMemberStatus,
  GroupStatus,
  Prisma,
  UserStatus,
} from '../generated/prisma/client';
// import: the shared retry helper. it runs a transaction at the serializable level and tries again after a collision.
import { runSerializable } from '../common/database/run-serializable';
// import: the chat rooms service. after a removal or a leave, it pulls the person's open chat connections out of the group.
import { ChatRoomsService } from '../chat/chat-rooms.service';
// import: prismaservice is the one shared database connection. nestjs hands it in.
import { PrismaService } from '../prisma/prisma.service';
// import: the handover body. the validation pipe has already checked it when it arrives here.
import { HandoverLeadershipDto } from './dto/handover-leadership.dto';
// import: the group messages.
import {
  ALREADY_LEADER_MESSAGE,
  CANNOT_REMOVE_SELF_MESSAGE,
  GROUP_ARCHIVED_MESSAGE,
  GROUP_NOT_FOUND_MESSAGE,
  LEADER_CONFLICT_MESSAGE,
  LEADER_ONLY_MESSAGE,
  MEMBER_NOT_FOUND_MESSAGE,
} from './groups.constants';
// import: the shared leadership rules: the row lock, the leader change, and the auto-promote.
import { LeadershipService, LockedGroup, PromotionResult } from './leadership.service';
// import: the one rule for who counts as a member.
import { VISIBLE_MEMBER_WHERE } from './visible-member';

// the fields of one person in the member list.
// safety: only the same safe fields as the public profile (id, name, department, year). never the email.
const MEMBER_VIEW_SELECT = {
  role: true,
  joinedAt: true,
  user: { select: { id: true, name: true, department: true, academicYear: true } },
} satisfies Prisma.GroupMemberSelect;

// the type of one row from the select above. it is built from the select, so the two can never disagree.
type MemberViewRow = Prisma.GroupMemberGetPayload<{ select: typeof MEMBER_VIEW_SELECT }>;

// one person in the member list. the response interceptor changes the keys to snake_case (userId becomes user_id).
export interface MemberView {
  userId: number;
  name: string;
  department: string | null;
  academicYear: number | null;
  // "leader" or "member". the frontend shows the "Remove" and "Make leader" buttons only to the leader.
  role: GroupMemberRole;
  joinedAt: Date;
}

// the reply after leaving a group.
export interface LeaveResult {
  groupId: number;
  // always "left". it tells the frontend clearly that the person is outside now.
  myStatus: GroupMemberStatus;
  // the user id of the auto-promoted leader, or null when the leaver was a normal member or nobody was left.
  newLeaderId: number | null;
  // true when the leaver was the last person, so the group was archived.
  groupArchived: boolean;
}

// the reply after the leader removes a member.
export interface RemoveResult {
  groupId: number;
  userId: number;
  // always "removed".
  status: GroupMemberStatus;
}

// the reply after a handover.
export interface HandoverResult {
  groupId: number;
  leaderId: number;
  previousLeaderId: number;
}

// checks whether an error is a known prisma error with a given code, like "P2002".
// the error's name is checked, the same way the shared error filter and the retry helper do it.
function hasPrismaCode(error: unknown, code: string): boolean {
  return (
    error instanceof Error &&
    error.name === 'PrismaClientKnownRequestError' &&
    (error as { code?: unknown }).code === code
  );
}

// turns one database row into the member reply shape.
// every field is written out by hand, so a field added to the query later never reaches the reply by accident.
function toMemberView(row: MemberViewRow): MemberView {
  return {
    userId: row.user.id,
    name: row.user.name,
    department: row.user.department,
    academicYear: row.user.academicYear,
    role: row.role,
    joinedAt: row.joinedAt,
  };
}

// @Injectable() tells nestjs that this class can be created by nestjs and given to other classes (dependency injection).
@Injectable()
// the group members service. it owns the member list, leaving, removing a member, and handing over leadership.
// every rule lives here, and the controller stays thin. the leadership rules themselves live in the leadership service.
export class GroupMembersService {
  // the constructor receives the database connection, the leadership service, and the chat rooms service from nestjs.
  constructor(
    private readonly prisma: PrismaService,
    private readonly leadership: LeadershipService,
    private readonly chatRooms: ChatRoomsService,
  ) {}

  // gives the active members of a group, the leader first, then the oldest member first.
  // only an active member may see the list. everyone else gets the group's 404 (decision 15).
  // there is no paging: a group holds at most 30 people (GROUP_SIZE_MAX), so the list is always small.
  async listMembers(groupId: number, viewerId: number): Promise<MemberView[]> {
    // a removed or deleted group acts as if it does not exist.
    const group = await this.prisma.group.findFirst({
      where: { id: groupId, deletedAt: null, status: { not: GroupStatus.removed } },
      select: { id: true },
    });
    if (!group) {
      throw new NotFoundException(GROUP_NOT_FOUND_MESSAGE);
    }

    // safety: a person who left or was removed loses access at once, because only an active row counts.
    if (!(await this.findActiveMembership(this.prisma, groupId, viewerId))) {
      throw new NotFoundException(GROUP_NOT_FOUND_MESSAGE);
    }

    // the list itself, read outside a transaction, because it has linked fields (the user's name).
    // safety: a suspended or deleted account stays hidden from every view (api shape rules, section 7).
    // "role: asc" puts the leader first, because postgres sorts an enum in the order it was written (leader, member).
    const rows = await this.prisma.groupMember.findMany({
      where: { groupId, ...VISIBLE_MEMBER_WHERE },
      orderBy: [
        { role: Prisma.SortOrder.asc },
        { joinedAt: Prisma.SortOrder.asc },
        { id: Prisma.SortOrder.asc },
      ],
      select: MEMBER_VIEW_SELECT,
    });

    return rows.map(toMemberView);
  }

  // the logged-in person leaves a group.
  // a normal member just leaves. the leader leaves too, and the auto-promote picks the next leader
  // in the same transaction, or archives the group when nobody is left.
  // safety: the person's id comes from the login cookie, never from the address or the body.
  async leaveGroup(groupId: number, userId: number): Promise<LeaveResult> {
    const promotion = await this.runMembershipChange(async (tx): Promise<PromotionResult> => {
      // lock the group first, so a handover at the same moment has to wait.
      const group = await this.loadLockedGroup(tx, groupId);

      // only an active member can leave. a stranger gets the group's 404.
      const membership = await this.findActiveMembership(tx, groupId, userId);
      if (!membership) {
        throw new NotFoundException(GROUP_NOT_FOUND_MESSAGE);
      }

      // the person's row becomes "left" and a normal member. the row stays, so the study history is kept.
      // the role is set to "member" first, so the one-leader index is free for the next leader.
      await tx.groupMember.update({
        where: { id: membership.id },
        data: { status: GroupMemberStatus.left, role: GroupMemberRole.member, leftAt: new Date() },
      });

      // a normal member leaving changes nothing else.
      // safety: the leader is read from the database (groups.leader_id), never from the request.
      if (group.leaderId !== userId) {
        return { newLeaderId: null, archived: false };
      }

      // the leader left, so the auto-promote runs inside the same transaction.
      return this.leadership.promoteNextLeader(tx, group, userId);
    });

    // the leave is saved, so the person's open chat connections leave the group room now.
    // this runs after the transaction, so a rolled-back leave never touches the chat.
    this.chatRooms.removeLeaverFromGroup(userId, groupId);

    return {
      groupId,
      myStatus: GroupMemberStatus.left,
      newLeaderId: promotion.newLeaderId,
      groupArchived: promotion.archived,
    };
  }

  // the leader removes one member. the member loses access at once.
  // a removed person may come back later only through a new join request that the leader approves (decided 13 november).
  async removeMember(groupId: number, userId: number, targetUserId: number): Promise<RemoveResult> {
    await this.runMembershipChange(async (tx) => {
      const group = await this.loadLockedGroup(tx, groupId);

      // only the leader may remove. a member gets 403, a stranger gets 404.
      await this.assertLeader(tx, group, userId);
      // an archived group is history, so nothing changes there.
      this.assertMembersCanChange(group);

      // the leader cannot remove themselves. that would leave the group with no leader.
      if (targetUserId === userId) {
        throw new BadRequestException(CANNOT_REMOVE_SELF_MESSAGE);
      }

      // the person must be an active member of this group right now.
      const target = await this.findActiveMembership(tx, groupId, targetUserId);
      if (!target) {
        throw new NotFoundException(MEMBER_NOT_FOUND_MESSAGE);
      }

      // the row becomes "removed", with the time and the leader who did it (fixed values file, A6).
      // safety: every access check reads "status = active", so from this moment the person can no longer
      // read the member list, act in the group, or use chat, posts, and files.
      await tx.groupMember.update({
        where: { id: target.id },
        data: {
          status: GroupMemberStatus.removed,
          role: GroupMemberRole.member,
          leftAt: new Date(),
          removedBy: userId,
        },
      });
    });

    // safety: the removal is saved, so every open chat connection of the person leaves the group room now,
    // and gets the "removed_from_group" event. without this, an open browser tab would keep receiving messages.
    // this runs after the transaction, so a rolled-back removal never touches the chat.
    this.chatRooms.removeUserFromGroup(targetUserId, groupId);

    return { groupId, userId: targetUserId, status: GroupMemberStatus.removed };
  }

  // the leader hands leadership to another active member. it is instant, with no accept step (decided 13 november).
  // the old leader stays in the group as a normal member.
  async handOver(groupId: number, userId: number, dto: HandoverLeadershipDto): Promise<HandoverResult> {
    const newLeaderId = dto.newLeaderId;

    await this.runMembershipChange(async (tx) => {
      const group = await this.loadLockedGroup(tx, groupId);

      // only the leader may hand over (the schema, section 3, safety rule 1).
      await this.assertLeader(tx, group, userId);
      this.assertMembersCanChange(group);

      // handing leadership to oneself changes nothing, so it is refused.
      if (newLeaderId === userId) {
        throw new BadRequestException(ALREADY_LEADER_MESSAGE);
      }

      // the new leader must be an active member of this same group, with an active account (decision 8).
      // safety: a suspended or deleted account gets the same 404 as a stranger, so it can never be given leadership.
      const target = await tx.groupMember.findFirst({
        where: {
          groupId,
          userId: newLeaderId,
          status: GroupMemberStatus.active,
          user: { status: UserStatus.active, deletedAt: null },
        },
        select: { id: true },
      });
      if (!target) {
        throw new NotFoundException(MEMBER_NOT_FOUND_MESSAGE);
      }

      // step 1: the old leader steps down to "member". this must come first,
      // because the one-leader index checks after every single command.
      await tx.groupMember.update({
        where: { groupId_userId: { groupId, userId } },
        data: { role: GroupMemberRole.member },
      });

      // step 2: the new leader gets the role, groups.leader_id changes, and the notification is saved.
      await this.leadership.makeLeader(
        tx,
        group,
        newLeaderId,
        `You are now the leader of ${group.title}. The previous leader handed it over to you`,
      );
    });

    return { groupId, leaderId: newLeaderId, previousLeaderId: userId };
  }

  // runs one membership change at the serializable level, with retries, and gives back what the work gives back.
  // if the one-leader index refuses a second leader (P2002), the reply is a clear 409 instead of
  // the filter's general "This value is already in use". the transaction rolls back, so nothing is saved.
  private async runMembershipChange<T>(work: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
    try {
      return await runSerializable(this.prisma, work);
    } catch (error) {
      if (hasPrismaCode(error, 'P2002')) {
        throw new ConflictException(LEADER_CONFLICT_MESSAGE);
      }
      // any other error reaches the shared error filter as it is.
      throw error;
    }
  }

  // locks and reads the group, or gives the group's 404 for a missing, removed, or deleted group.
  private async loadLockedGroup(tx: Prisma.TransactionClient, groupId: number): Promise<LockedGroup> {
    const group = await this.leadership.lockGroup(tx, groupId);
    if (!group) {
      throw new NotFoundException(GROUP_NOT_FOUND_MESSAGE);
    }
    return group;
  }

  // refuses everyone except the group's leader.
  // a member who is not the leader may see the group, so the honest answer is 403.
  // a stranger gets 404, because private group data is never confirmed to strangers (decision 15).
  // safety: the leader is read from the database, never from the request.
  private async assertLeader(
    tx: Prisma.TransactionClient,
    group: LockedGroup,
    userId: number,
  ): Promise<void> {
    if (group.leaderId === userId) {
      return;
    }
    if (await this.findActiveMembership(tx, group.id, userId)) {
      throw new ForbiddenException(LEADER_ONLY_MESSAGE);
    }
    throw new NotFoundException(GROUP_NOT_FOUND_MESSAGE);
  }

  // refuses changes in an archived group. active and closed groups may still change (decision 9).
  private assertMembersCanChange(group: LockedGroup): void {
    if (group.status === GroupStatus.archived) {
      throw new ConflictException(GROUP_ARCHIVED_MESSAGE);
    }
  }

  // finds the person's active membership in a group, or null. it can run inside a transaction or on its own.
  private findActiveMembership(client: Prisma.TransactionClient, groupId: number, userId: number) {
    return client.groupMember.findFirst({
      where: { groupId, userId, status: GroupMemberStatus.active },
      select: { id: true },
    });
  }
}
