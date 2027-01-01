// imports: "Injectable" marks a class for nestjs. the others are the 403, 404, and 409 errors.
import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
// imports the fixed words from the schema and the type of the client inside a transaction.
import {
  GroupMemberRole,
  GroupMemberStatus,
  GroupStatus,
  JoinRequestStatus,
  Prisma,
  ReportTargetType,
  Role,
  SessionStatus,
  UserStatus,
} from '../generated/prisma/client';
// imports the service that cuts open chat connections.
import { ChatRoomsService } from '../chat/chat-rooms.service';
// imports the fixed log words and notification words.
import { ADMIN_ACTIONS } from '../common/constants/admin-actions';
import { NOTIFICATION_TYPES } from '../common/constants/notification-types';
// imports the helper that runs database work in one safe transaction.
import { runSerializable } from '../common/database/run-serializable';
// imports the rule for "who counts as a member", so a full group means the same thing everywhere.
import { VISIBLE_MEMBER_WHERE } from '../groups/visible-member';
// imports the sentences for a missing group or person.
import { GROUP_NOT_FOUND_MESSAGE } from '../groups/groups.constants';
import { PROFILE_NOT_FOUND_MESSAGE } from '../users/users.constants';
// imports the shared leader rules, so the auto-promote is written once.
import { LeadershipService } from '../groups/leadership.service';
// imports the service that saves notifications.
import { NotificationsService } from '../notifications/notifications.service';
// imports the one shared database connection.
import { PrismaService } from '../prisma/prisma.service';
// imports the log helper and the sentences.
import { logAdminAction } from './admin-action-log';
import {
  ADMIN_ACCOUNT_PROTECTED_MESSAGE,
  ALREADY_FLAGGED_MESSAGE,
  ALREADY_REMOVED_MESSAGE,
  ALREADY_SUSPENDED_MESSAGE,
  GROUP_REMOVED_REASON,
  NOT_FLAGGED_MESSAGE,
  NOT_REMOVED_MESSAGE,
  NOT_SUSPENDED_MESSAGE,
  restoreBlockedMessage,
} from './moderation.constants';

// the chat work that must happen after a transaction was saved.
// it runs afterwards, so a change that was rolled back never touches a live connection.
export interface LiveEffects {
  disconnectUserId?: number;
  closedGroupId?: number;
  deletedMessage?: { groupId: number; messageId: bigint };
}

// the three kinds of content an admin can remove.
export type ContentType = 'message' | 'post' | 'file';

// @Injectable() tells nestjs that this class can be created by nestjs and given to other classes.
@Injectable()
// every admin change to a person, a group, or a piece of content. this keeps study groups safe to join.
// safety: only admin controllers may call this service.
export class ModerationService {
  // the constructor receives four helpers from nestjs.
  constructor(
    private readonly prisma: PrismaService,
    private readonly leadership: LeadershipService,
    private readonly notifications: NotificationsService,
    private readonly rooms: ChatRoomsService,
  ) {}

  // does the live chat work of a saved change.
  applyLiveEffects(effects: LiveEffects): void {
    if (effects.disconnectUserId !== undefined) {
      this.rooms.disconnectUser(effects.disconnectUserId);
    }
    if (effects.closedGroupId !== undefined) {
      this.rooms.closeGroupRoom(effects.closedGroupId);
    }
    if (effects.deletedMessage) {
      this.rooms.announceMessageDeleted(effects.deletedMessage.groupId, effects.deletedMessage.messageId);
    }
  }

  // suspends one account.
  async suspendUser(adminId: number, userId: number, reason: string) {
    await runSerializable(this.prisma, async (tx) => {
      // false means nothing changed, because the account was suspended before.
      if (!(await this.suspendInTx(tx, adminId, userId, reason))) {
        throw new ConflictException(ALREADY_SUSPENDED_MESSAGE);
      }
    });
    // safety: an open chat connection is cut at once.
    this.applyLiveEffects({ disconnectUserId: userId });
    return { id: userId, status: UserStatus.suspended };
  }

  // the database part of a suspension. it is also used while resolving a report.
  async suspendInTx(tx: Prisma.TransactionClient, adminId: number, userId: number, reason: string): Promise<boolean> {
    const user = await this.findStudent(tx, userId);
    if (user.status === UserStatus.suspended) {
      return false;
    }
    await tx.user.update({ where: { id: userId }, data: { status: UserStatus.suspended } });
    // safety: every refresh token is cancelled, so the login cannot be renewed.
    await this.revokeTokens(tx, userId);
    // a suspended person cannot lead, so each led group gets a new leader.
    await this.stepDownEverywhere(tx, userId);
    await logAdminAction(tx, adminId, ADMIN_ACTIONS.SUSPENDED_USER, userId, { reason });
    return true;
  }

  // lets a suspended person log in again. leadership that passed on is not given back.
  async unsuspendUser(adminId: number, userId: number) {
    await runSerializable(this.prisma, async (tx) => {
      const user = await this.findStudent(tx, userId);
      if (user.status !== UserStatus.suspended) {
        throw new ConflictException(NOT_SUSPENDED_MESSAGE);
      }
      // safety: a suspended person does not count as a member, so another student may have taken the place.
      // the check and the change share one serializable transaction, so a join approval cannot slip in between.
      await this.assertSeatsForReturn(tx, userId);
      await tx.user.update({ where: { id: userId }, data: { status: UserStatus.active } });
      await logAdminAction(tx, adminId, ADMIN_ACTIONS.UNSUSPENDED_USER, userId);
    });
    return { id: userId, status: UserStatus.active };
  }

  // soft deletes an account: the row stays, with "deleted_at" filled in. there is no restore.
  async deleteUser(adminId: number, userId: number, reason: string) {
    await runSerializable(this.prisma, async (tx) => {
      await this.findStudent(tx, userId);
      const now = new Date();
      // every email in the table must be different, so a deleted row would keep the real address taken.
      // the address is replaced by a placeholder made from the id, which no other account can have.
      // "invalid" is a reserved ending, so no mail can ever be sent to it.
      // safety: a deleted person can sign up again. suspending is the way to keep a person out.
      await tx.user.update({
        where: { id: userId },
        data: { deletedAt: now, email: `deleted-${userId}@deleted.invalid` },
      });
      await this.revokeTokens(tx, userId);
      // leadership passes on first, while the member rows are still active.
      await this.stepDownEverywhere(tx, userId);
      // a deleted person never returns, so every seat is freed.
      await tx.groupMember.updateMany({
        where: { userId, status: GroupMemberStatus.active },
        data: { status: GroupMemberStatus.left, role: GroupMemberRole.member, leftAt: now },
      });
      // waiting join requests can never be used, so they are cancelled.
      await tx.joinRequest.updateMany({
        where: { userId, status: JoinRequestStatus.pending },
        data: { status: JoinRequestStatus.cancelled },
      });
      await logAdminAction(tx, adminId, ADMIN_ACTIONS.DELETED_USER, userId, { reason });
    });
    this.applyLiveEffects({ disconnectUserId: userId });
    return { id: userId, deleted: true };
  }

  // takes a group down: hidden from everyone, members lose access.
  async removeGroup(adminId: number, groupId: number, reason: string) {
    await runSerializable(this.prisma, async (tx) => {
      if (!(await this.removeGroupInTx(tx, adminId, groupId, reason))) {
        throw new ConflictException(ALREADY_REMOVED_MESSAGE);
      }
    });
    this.applyLiveEffects({ closedGroupId: groupId });
    return { id: groupId, status: GroupStatus.removed };
  }

  // the database part of a group removal. it is also used while resolving a report.
  async removeGroupInTx(tx: Prisma.TransactionClient, adminId: number, groupId: number, reason: string): Promise<boolean> {
    const group = await this.findGroup(tx, groupId);
    if (group.status === GroupStatus.removed) {
      return false;
    }
    await tx.group.update({ where: { id: groupId }, data: { status: GroupStatus.removed } });
    // waiting students get an answer, and meetings that have not started are called off.
    await this.leadership.rejectPendingRequests(tx, group, GROUP_REMOVED_REASON);
    await tx.studySession.updateMany({
      where: { groupId, status: SessionStatus.scheduled, scheduledAt: { gt: new Date() } },
      data: { status: SessionStatus.cancelled, cancelReason: GROUP_REMOVED_REASON },
    });
    await this.notifyMembers(tx, group, `${group.title} was removed by an admin`);
    // the old status is saved, so a restore can put it back.
    await logAdminAction(tx, adminId, ADMIN_ACTIONS.REMOVED_GROUP, groupId, {
      reason,
      previous_status: group.status,
    });
    return true;
  }

  // brings a removed group back with the status it had before.
  async restoreGroup(adminId: number, groupId: number) {
    const status = await runSerializable(this.prisma, async (tx) => {
      const group = await this.findGroup(tx, groupId);
      if (group.status !== GroupStatus.removed) {
        throw new ConflictException(NOT_REMOVED_MESSAGE);
      }

      // the newest removal row holds the old status.
      const removal = await tx.adminAction.findFirst({
        where: { action: ADMIN_ACTIONS.REMOVED_GROUP, targetId: BigInt(groupId) },
        orderBy: { id: 'desc' },
        select: { details: true },
      });
      const saved = (removal?.details as { previous_status?: string } | null)?.previous_status;
      // "closed" is the safe choice when nothing was saved, for example after a change made by hand.
      const previous = Object.values(GroupStatus).find((value) => value === saved) ?? GroupStatus.closed;

      await tx.group.update({ where: { id: groupId }, data: { status: previous } });

      // the leader may have been suspended while the group was removed, so the rule is checked again.
      if (previous === GroupStatus.active || previous === GroupStatus.closed) {
        const leader = await tx.user.findFirst({
          where: { id: group.leaderId, status: UserStatus.active, deletedAt: null },
          select: { id: true },
        });
        if (!leader) {
          await this.stepDown(tx, group, group.leaderId);
        }
      }

      await this.notifyMembers(tx, group, `${group.title} was restored by an admin`);
      await logAdminAction(tx, adminId, ADMIN_ACTIONS.RESTORED_GROUP, groupId);
      // read again, because a group with nobody left to lead becomes archived.
      const after = await this.findGroup(tx, groupId);
      return after.status;
    });
    return { id: groupId, status };
  }

  // marks or unmarks a group for the admin. students notice nothing.
  async setFlag(adminId: number, groupId: number, flagged: boolean, reason?: string) {
    await runSerializable(this.prisma, async (tx) => {
      const group = await this.findGroup(tx, groupId);
      if (group.isFlagged === flagged) {
        throw new ConflictException(flagged ? ALREADY_FLAGGED_MESSAGE : NOT_FLAGGED_MESSAGE);
      }
      await tx.group.update({ where: { id: groupId }, data: { isFlagged: flagged } });
      const action = flagged ? ADMIN_ACTIONS.FLAGGED_GROUP : ADMIN_ACTIONS.UNFLAGGED_GROUP;
      await logAdminAction(tx, adminId, action, groupId, reason ? { reason } : {});
    });
    return { id: groupId, isFlagged: flagged };
  }

  // soft deletes a message, a post, or a file. content that is already gone is left as it is.
  async removeContentInTx(
    tx: Prisma.TransactionClient,
    adminId: number,
    type: ContentType,
    targetId: bigint,
    reason: string,
  ): Promise<LiveEffects> {
    const deletedAt = new Date();

    if (type === ReportTargetType.message) {
      const message = await tx.message.findFirst({
        where: { id: targetId, deletedAt: null },
        select: { groupId: true },
      });
      if (!message) {
        return {};
      }
      await tx.message.update({ where: { id: targetId }, data: { deletedAt } });
      await logAdminAction(tx, adminId, ADMIN_ACTIONS.REMOVED_MESSAGE, targetId, { reason });
      // open chat screens take the message away.
      return { deletedMessage: { groupId: message.groupId, messageId: targetId } };
    }

    const id = Number(targetId);
    if (type === ReportTargetType.post) {
      // "updateMany" changes nothing, without an error, when the post is already deleted.
      const result = await tx.groupPost.updateMany({
        where: { id, deletedAt: null },
        data: { deletedAt, isPinned: false },
      });
      if (result.count > 0) {
        await logAdminAction(tx, adminId, ADMIN_ACTIONS.REMOVED_POST, id, { reason });
      }
      return {};
    }

    const result = await tx.groupFile.updateMany({ where: { id, deletedAt: null }, data: { deletedAt } });
    if (result.count > 0) {
      await logAdminAction(tx, adminId, ADMIN_ACTIONS.REMOVED_FILE, id, { reason });
    }
    return {};
  }

  // refuses the return of a person when any of their groups has no free place.
  private async assertSeatsForReturn(tx: Prisma.TransactionClient, userId: number): Promise<void> {
    // every group where this person still has a seat. archived groups are history, so they are left alone.
    // removed groups are checked too, because an admin can bring them back.
    const memberships = await tx.groupMember.findMany({
      where: {
        userId,
        status: GroupMemberStatus.active,
        group: { deletedAt: null, status: { not: GroupStatus.archived } },
      },
      // "_count" asks the database to count the members who are visible now. this person is not one of them yet.
      select: {
        group: {
          select: {
            title: true,
            maxSize: true,
            _count: { select: { members: { where: VISIBLE_MEMBER_WHERE } } },
          },
        },
      },
      orderBy: { groupId: 'asc' },
    });
    // keep only the names of the full groups.
    const full = memberships
      .filter(({ group }) => group._count.members >= group.maxSize)
      .map(({ group }) => group.title);
    // the error stops the transaction, so the account stays suspended and nothing is logged.
    if (full.length > 0) {
      throw new ConflictException(restoreBlockedMessage(full));
    }
  }

  // finds a live student account, or throws.
  private async findStudent(tx: Prisma.TransactionClient, userId: number) {
    const user = await tx.user.findFirst({
      where: { id: userId, deletedAt: null },
      select: { role: true, status: true },
    });
    if (!user) {
      throw new NotFoundException(PROFILE_NOT_FOUND_MESSAGE);
    }
    // safety: without this, the platform could lose its only admin.
    if (user.role === Role.admin) {
      throw new ForbiddenException(ADMIN_ACCOUNT_PROTECTED_MESSAGE);
    }
    return user;
  }

  // finds a group that is not deleted, removed ones included.
  private async findGroup(tx: Prisma.TransactionClient, groupId: number) {
    const group = await tx.group.findFirst({
      where: { id: groupId, deletedAt: null },
      select: { id: true, title: true, status: true, leaderId: true, isFlagged: true },
    });
    if (!group) {
      throw new NotFoundException(GROUP_NOT_FOUND_MESSAGE);
    }
    return group;
  }

  // cancels every refresh token of one person that still works.
  private async revokeTokens(tx: Prisma.TransactionClient, userId: number): Promise<void> {
    await tx.refreshToken.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: new Date() } });
  }

  // passes on the leadership of every active or closed group led by this person.
  // archived groups are history, so they are left alone.
  private async stepDownEverywhere(tx: Prisma.TransactionClient, userId: number): Promise<void> {
    const led = await tx.group.findMany({
      where: { leaderId: userId, deletedAt: null, status: { in: [GroupStatus.active, GroupStatus.closed] } },
      select: { id: true },
      orderBy: { id: 'asc' },
    });
    // one after the other, because one transaction uses one connection.
    for (const { id } of led) {
      // the lock stops a handover from happening at the same moment.
      const group = await this.leadership.lockGroup(tx, id);
      if (group) {
        await this.stepDown(tx, group, userId);
      }
    }
  }

  // takes the leader role away, then lets the shared rule pick the next leader.
  private async stepDown(tx: Prisma.TransactionClient, group: { id: number; title: string }, userId: number): Promise<void> {
    await tx.groupMember.updateMany({
      where: { groupId: group.id, userId, role: GroupMemberRole.leader },
      data: { role: GroupMemberRole.member },
    });
    await this.leadership.promoteNextLeader(tx, group, userId);
  }

  // tells every active member with a working account about a status change.
  private async notifyMembers(
    tx: Prisma.TransactionClient,
    group: { id: number; title: string },
    message: string,
  ): Promise<void> {
    const members = await tx.groupMember.findMany({
      where: {
        groupId: group.id,
        status: GroupMemberStatus.active,
        user: { status: UserStatus.active, deletedAt: null },
      },
      select: { userId: true },
    });
    await this.notifications.createMany(
      members.map((member) => ({
        userId: member.userId,
        type: NOTIFICATION_TYPES.GROUP_STATUS_CHANGED,
        payload: { group_id: group.id, group_title: group.title, message, related_id: group.id },
      })),
      tx,
    );
  }
}
