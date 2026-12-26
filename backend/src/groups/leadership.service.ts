// import: "Injectable" marks a class so nestjs can create it and hand it to other classes.
import { Injectable } from '@nestjs/common';
// import: "Prisma" gives the type of the client inside a transaction, the select tools, and the sort words.
// the other five hold the fixed words from the schema.
// safety: the fixed words come from the generated client and are never typed by hand, so a typo cannot create a wrong status.
import {
  GroupMemberRole,
  GroupMemberStatus,
  GroupStatus,
  JoinRequestStatus,
  Prisma,
  UserStatus,
} from '../generated/prisma/client';
// import: the fixed notification words, so "became_leader" is never typed by hand.
import { NOTIFICATION_TYPES } from '../common/constants/notification-types';
// import: the service that saves notifications inside the same transaction as the action.
import { NotificationsService } from '../notifications/notifications.service';
// import: the reason saved on pending requests when a group is archived.
import { GROUP_ARCHIVED_REVIEW_NOTE } from './groups.constants';

// the small part of a group that every leadership change needs. only plain columns, no linked tables.
// note: inside a transaction, only plain columns are read, because a query with linked fields
// inside a transaction made the pg driver print a warning in week 4.
export const LOCKED_GROUP_SELECT = {
  id: true,
  title: true,
  leaderId: true,
  status: true,
} satisfies Prisma.GroupSelect;

// the type of one row from the select above. it is built from the select, so the two can never disagree.
export type LockedGroup = Prisma.GroupGetPayload<{ select: typeof LOCKED_GROUP_SELECT }>;

// what an automatic promotion gives back to the caller.
export interface PromotionResult {
  // the user id of the new leader, or null when nobody was left to promote.
  newLeaderId: number | null;
  // true when nobody was left, so the group was archived instead.
  archived: boolean;
}

// @Injectable() tells nestjs that this class can be created by nestjs and given to other classes (dependency injection).
@Injectable()
// the leadership service. it is the one shared place for the rule "a group always has exactly one active leader".
// the leave route uses it now. the admin code will use it in week 10, when a leader is suspended or deleted.
// every method takes "tx", the caller's transaction, so the whole change succeeds or fails as one piece.
// this service never starts a transaction itself, because only the caller knows where the whole change begins and ends.
export class LeadershipService {
  // the constructor receives the notification service from nestjs. "private" also saves it as this.notifications.
  constructor(private readonly notifications: NotificationsService) {}

  // locks the group row until the transaction ends, then reads the live group. gives null for a missing,
  // removed, or deleted group.
  // why a lock: a handover and a "leader leaves" at the same moment both want to change the leader.
  // "FOR UPDATE" makes the second one wait until the first one has finished (the schema, section 3, safety rule 2).
  // after the wait, the serializable level sees that the row changed and gives P2034, so runSerializable runs
  // the second one again from the start, with fresh data.
  async lockGroup(tx: Prisma.TransactionClient, groupId: number): Promise<LockedGroup | null> {
    // raw sql is used here only because prisma has no "lock this row" option.
    // safety: "$queryRaw" with backticks (a tagged template) sends groupId as a separate value, never glued into the sql,
    // so it can never run as code. never use "$queryRawUnsafe" with a value that came from a request.
    await tx.$queryRaw`SELECT id FROM groups WHERE id = ${groupId} FOR UPDATE`;

    // the live group, read after the lock, so the values cannot change before this transaction ends.
    // a removed or deleted group acts as if it does not exist.
    return tx.group.findFirst({
      where: { id: groupId, deletedAt: null, status: { not: GroupStatus.removed } },
      select: LOCKED_GROUP_SELECT,
    });
  }

  // makes one active member the leader: the member row, groups.leader_id, and the notification, all in "tx".
  // safety: the caller must already have taken the leader role away from the old leader in the same transaction.
  // the one-leader index checks after every single command, so the old leader must step down first.
  // if a bug ever skips that step, the database refuses the change with P2002, and nothing is saved.
  async makeLeader(
    tx: Prisma.TransactionClient,
    group: Pick<LockedGroup, 'id' | 'title'>,
    newLeaderId: number,
    message: string,
  ): Promise<void> {
    // the new leader's member row gets the leader role.
    // "groupId_userId" is the name prisma gives to the unique pair (group_id, user_id).
    await tx.groupMember.update({
      where: { groupId_userId: { groupId: group.id, userId: newLeaderId } },
      data: { role: GroupMemberRole.leader },
    });

    // the second leader record changes in the same transaction, so the two can never disagree (the schema, section 9).
    await tx.group.update({ where: { id: group.id }, data: { leaderId: newLeaderId } });

    // the new leader learns the news (fixed values file, B1).
    // there is no request, session, or post here, so related_id holds the group id.
    await this.notifications.create(
      {
        userId: newLeaderId,
        type: NOTIFICATION_TYPES.BECAME_LEADER,
        payload: {
          group_id: group.id,
          group_title: group.title,
          message,
          related_id: group.id,
        },
      },
      tx,
    );
  }

  // the auto-promote: picks the next leader after the old leader went away, or archives the group when nobody is left.
  // the leave route calls it now. the admin code calls it in week 10 for a suspended or deleted leader.
  // safety: like makeLeader, the caller must already have taken the leader role away from the outgoing person.
  // "message" lets each caller explain why the promotion happened. leaving uses the default.
  async promoteNextLeader(
    tx: Prisma.TransactionClient,
    group: Pick<LockedGroup, 'id' | 'title'>,
    outgoingUserId: number,
    message: string = `You are now the leader of ${group.title}, because the previous leader stepped down`,
  ): Promise<PromotionResult> {
    // the longest-standing active member: oldest joined_at first, then the lowest member id (the schema, section 3).
    // the outgoing person never counts, even if their row is still active (for example a suspended leader in week 10).
    // safety: a suspended or deleted account is skipped, because it can never log in to lead.
    const next = await tx.groupMember.findFirst({
      where: {
        groupId: group.id,
        status: GroupMemberStatus.active,
        userId: { not: outgoingUserId },
        user: { status: UserStatus.active, deletedAt: null },
      },
      orderBy: [{ joinedAt: Prisma.SortOrder.asc }, { id: Prisma.SortOrder.asc }],
      select: { userId: true },
    });

    // someone was found, so that person becomes the leader.
    if (next) {
      await this.makeLeader(tx, group, next.userId, message);
      return { newLeaderId: next.userId, archived: false };
    }

    // nobody is left to lead, so the group is archived (fixed values file, A4).
    await this.archiveGroup(tx, group);
    return { newLeaderId: null, archived: true };
  }

  // archives a group that has nobody left to lead, and answers its pending join requests.
  // groups.leader_id keeps the last leader, because the column can never be empty. the group is only history now.
  private async archiveGroup(tx: Prisma.TransactionClient, group: Pick<LockedGroup, 'id' | 'title'>): Promise<void> {
    // the group leaves search and is kept for history.
    await tx.group.update({ where: { id: group.id }, data: { status: GroupStatus.archived } });
    await this.rejectPendingRequests(tx, group, GROUP_ARCHIVED_REVIEW_NOTE);
  }

  // rejects every waiting join request of a group with one reason, and tells each student.
  // it is shared by the system archive above and by the leader's close and archive buttons, so the rule is written once.
  async rejectPendingRequests(
    tx: Prisma.TransactionClient,
    group: Pick<LockedGroup, 'id' | 'title'>,
    reason: string,
  ): Promise<void> {

    // the requests still waiting for an answer. nobody can ever answer them now.
    const pending = await tx.joinRequest.findMany({
      where: { groupId: group.id, status: JoinRequestStatus.pending },
      select: { id: true, userId: true },
    });
    if (pending.length === 0) {
      return;
    }

    // every waiting request becomes rejected, with the reason, in one command.
    // reviewed_by stays empty, because the system answered and not a leader.
    // "status: pending" in the filter makes sure a request that changed in the meantime is never touched.
    await tx.joinRequest.updateMany({
      where: { id: { in: pending.map((request) => request.id) }, status: JoinRequestStatus.pending },
      data: {
        status: JoinRequestStatus.rejected,
        reviewNote: reason,
        reviewedAt: new Date(),
        reviewedBy: null,
      },
    });

    // each student learns the answer, so nobody waits forever (decision 11).
    // the notifications are saved one after the other, because one transaction uses one connection.
    for (const request of pending) {
      await this.notifications.create(
        {
          userId: request.userId,
          type: NOTIFICATION_TYPES.JOIN_REQUEST_REJECTED,
          payload: {
            group_id: group.id,
            group_title: group.title,
            message: `Your request to join ${group.title} was not accepted. Reason: ${reason}`,
            related_id: request.id,
          },
        },
        tx,
      );
    }
  }
}
