// imports: "Injectable" marks a class so nestjs can create it and hand it to other classes.
// the three exceptions are the errors this service throws: 409, 403, and 404.
import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
// import: "Prisma" gives the type of the client inside a transaction. the other three hold the fixed words from the schema.
// safety: the fixed words come from the generated client and are never typed by hand, so a typo cannot create a wrong status.
import { GroupMemberStatus, GroupStatus, Prisma, SessionStatus, UserStatus } from '../generated/prisma/client';
// import: the fixed notification words.
import { NOTIFICATION_TYPES } from '../common/constants/notification-types';
// import: the shared retry helper. it runs a transaction at the serializable level and tries again after a collision.
import { runSerializable } from '../common/database/run-serializable';
// import: the service that saves notifications inside the same transaction as the action.
import { NotificationsService } from '../notifications/notifications.service';
// import: prismaservice is the one shared database connection. nestjs hands it in.
import { PrismaService } from '../prisma/prisma.service';
// import: the group messages and reasons.
import {
  GROUP_ALREADY_ARCHIVED_MESSAGE,
  GROUP_ARCHIVED_REVIEW_NOTE,
  GROUP_CLOSED_REVIEW_NOTE,
  GROUP_NOT_CLOSED_MESSAGE,
  GROUP_NOT_FOUND_MESSAGE,
  GROUP_NOT_OPEN_FOR_CLOSING_MESSAGE,
  LEADER_ONLY_MESSAGE,
} from './groups.constants';
// import: the groups service. it builds the group page reply, so the reply shape is written only once.
import { GroupDetails, GroupsService } from './groups.service';
// import: the shared leadership rules. it locks the group row and rejects waiting join requests.
import { LeadershipService, LockedGroup } from './leadership.service';

// everything that differs between close, archive, and reopen, so one method can run all three.
interface StatusChange {
  // the statuses a group may have before the change.
  from: GroupStatus[];
  // the status after the change.
  to: GroupStatus;
  // the 409 message for a group that has any other status.
  refusal: string;
  // the reason saved on waiting join requests and unstarted sessions. null means nothing is ended.
  endReason: string | null;
  // the word used in the members' notification, like "closed".
  verb: string;
}

// @Injectable() tells nestjs that this class can be created by nestjs and given to other classes (dependency injection).
@Injectable()
// this service owns closing, archiving, and reopening a group.
// the problem it solves: a finished group stops showing up for students who are looking for one.
export class GroupStatusService {
  // the constructor receives the other services and the database connection from nestjs.
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    private readonly leadership: LeadershipService,
    private readonly groups: GroupsService,
  ) {}

  // the leader closes an open group, because the goal is finished. members keep the chat, posts, and files.
  closeGroup(groupId: number, userId: number): Promise<GroupDetails> {
    return this.changeStatus(groupId, userId, {
      from: [GroupStatus.active],
      to: GroupStatus.closed,
      refusal: GROUP_NOT_OPEN_FOR_CLOSING_MESSAGE,
      endReason: GROUP_CLOSED_REVIEW_NOTE,
      verb: 'closed',
    });
  }

  // the leader archives an open or closed group. it becomes read-only history, and this cannot be undone.
  archiveGroup(groupId: number, userId: number): Promise<GroupDetails> {
    return this.changeStatus(groupId, userId, {
      from: [GroupStatus.active, GroupStatus.closed],
      to: GroupStatus.archived,
      refusal: GROUP_ALREADY_ARCHIVED_MESSAGE,
      endReason: GROUP_ARCHIVED_REVIEW_NOTE,
      verb: 'archived',
    });
  }

  // the leader opens a closed group again. cancelled sessions and rejected requests stay as they are.
  reopenGroup(groupId: number, userId: number): Promise<GroupDetails> {
    return this.changeStatus(groupId, userId, {
      from: [GroupStatus.closed],
      to: GroupStatus.active,
      refusal: GROUP_NOT_CLOSED_MESSAGE,
      endReason: null,
      verb: 'reopened',
    });
  }

  // runs one status change in one transaction: every part is saved, or none of it is.
  private async changeStatus(groupId: number, userId: number, change: StatusChange): Promise<GroupDetails> {
    await runSerializable(this.prisma, async (tx) => {
      // the row is locked, so two changes to the same group cannot run over each other.
      const group = await this.leadership.lockGroup(tx, groupId);
      if (!group) {
        throw new NotFoundException(GROUP_NOT_FOUND_MESSAGE);
      }

      await this.assertLeader(tx, group, userId);

      // the move must be allowed from the current status.
      if (!change.from.includes(group.status)) {
        throw new ConflictException(change.refusal);
      }

      await tx.group.update({ where: { id: groupId }, data: { status: change.to } });

      // closing and archiving also end the things that were still waiting.
      if (change.endReason !== null) {
        // nobody waits for an answer from a group that takes no new members. each student is told.
        await this.leadership.rejectPendingRequests(tx, group, change.endReason);

        // only sessions that have not started are cancelled. a running or past session stays as it is.
        await tx.studySession.updateMany({
          where: { groupId, status: SessionStatus.scheduled, scheduledAt: { gt: new Date() } },
          data: { status: SessionStatus.cancelled, cancelReason: change.endReason },
        });
      }

      await this.notifyMembers(tx, group, userId, `${group.title} was ${change.verb} by the leader`);
    });

    // read the changed group back in the reply shape, after the transaction.
    return this.groups.getGroup(groupId, userId);
  }

  // refuses everyone except the active leader.
  // safety: the membership is checked first, so a past leader who already left gets 404, like any stranger.
  private async assertLeader(tx: Prisma.TransactionClient, group: LockedGroup, userId: number): Promise<void> {
    const membership = await tx.groupMember.findFirst({
      where: { groupId: group.id, userId, status: GroupMemberStatus.active },
      select: { id: true },
    });
    if (!membership) {
      throw new NotFoundException(GROUP_NOT_FOUND_MESSAGE);
    }
    // safety: the leader is read from the database, never from the request.
    if (group.leaderId !== userId) {
      throw new ForbiddenException(LEADER_ONLY_MESSAGE);
    }
  }

  // tells every other active member about the change, with one notification each.
  // cancelled sessions send nothing more, so one action never floods the bell list.
  private async notifyMembers(
    tx: Prisma.TransactionClient,
    group: LockedGroup,
    leaderId: number,
    message: string,
  ): Promise<void> {
    const recipients = await tx.groupMember.findMany({
      where: {
        groupId: group.id,
        status: GroupMemberStatus.active,
        userId: { not: leaderId },
        // suspended and deleted accounts get nothing.
        user: { status: UserStatus.active, deletedAt: null },
      },
      select: { userId: true },
    });

    await this.notifications.createMany(
      recipients.map((recipient) => ({
        userId: recipient.userId,
        type: NOTIFICATION_TYPES.GROUP_STATUS_CHANGED,
        // the related id is the group itself, so the bell list can open the group page.
        payload: { group_id: group.id, group_title: group.title, message, related_id: group.id },
      })),
      tx,
    );
  }
}
