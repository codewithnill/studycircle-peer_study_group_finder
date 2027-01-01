// imports: "Injectable" lets nestjs create this class. the three exceptions give 409, 403, and 404.
import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
// imports the shared database connection.
import { PrismaService } from '../prisma/prisma.service';
// imports the fixed words from the schema, so they are never typed by hand.
import { GroupMemberStatus, GroupStatus, JoinRequestStatus, Prisma } from '../generated/prisma/client';
// imports the group messages that already exist.
import { GROUP_NOT_FOUND_MESSAGE, LEADER_ONLY_MESSAGE } from '../groups/groups.constants';
// imports the join request messages that already exist.
import { DUPLICATE_PENDING_MESSAGE, GROUP_FULL_MESSAGE } from './join-requests.constants';
// import: the one rule for who counts as a member.
import { VISIBLE_MEMBER_WHERE } from '../groups/visible-member';

// one question in a reply.
export interface JoinQuestionView {
  id: number;
  question: string;
}

// reads a group's join questions. changing them is part of creating and editing a group.
// "@Injectable()" lets nestjs create this class and hand it to the controllers.
@Injectable()
export class JoinQuestionsService {
  // the constructor receives the database connection from nestjs.
  constructor(private readonly prisma: PrismaService) {}

  // the questions for the leader (to edit them) or for a person who can ask to join right now (to answer them).
  // safety: everyone else is refused, so the questions are not open to all.
  async listForViewer(groupId: number, userId: number): Promise<JoinQuestionView[]> {
    // removed and deleted groups act as if they do not exist.
    const group = await this.prisma.group.findFirst({
      where: { id: groupId, deletedAt: null, status: { not: GroupStatus.removed } },
      select: { leaderId: true, status: true, maxSize: true },
    });
    if (!group) {
      throw new NotFoundException(GROUP_NOT_FOUND_MESSAGE);
    }

    // the leader may always read them.
    if (group.leaderId !== userId) {
      await this.assertCanAskToJoin(groupId, userId, group);
    }

    return this.read(groupId);
  }

  // the questions for the admin, who may only look. the route itself lets in the admin role only.
  async listForAdmin(groupId: number): Promise<JoinQuestionView[]> {
    // the admin also sees removed groups, the same as in the admin groups table.
    const group = await this.prisma.group.findFirst({
      where: { id: groupId, deletedAt: null },
      select: { id: true },
    });
    if (!group) {
      throw new NotFoundException(GROUP_NOT_FOUND_MESSAGE);
    }
    return this.read(groupId);
  }

  // stops anyone who could not send a join request at this moment.
  private async assertCanAskToJoin(
    groupId: number,
    userId: number,
    group: { status: GroupStatus; maxSize: number },
  ): Promise<void> {
    // a member who is not the leader has no use for the questions.
    const membership = await this.prisma.groupMember.findFirst({
      where: { groupId, userId, status: GroupMemberStatus.active },
      select: { id: true },
    });
    if (membership) {
      throw new ForbiddenException(LEADER_ONLY_MESSAGE);
    }
    // a closed or archived group takes no requests. the answer is the same 404 as sending one.
    if (group.status !== GroupStatus.active) {
      throw new NotFoundException(GROUP_NOT_FOUND_MESSAGE);
    }
    // a full group takes no requests.
    const members = await this.prisma.groupMember.count({
      where: { groupId, ...VISIBLE_MEMBER_WHERE },
    });
    if (members >= group.maxSize) {
      throw new ConflictException(GROUP_FULL_MESSAGE);
    }
    // a person who is already waiting sees their own answers in "my requests" instead.
    const pending = await this.prisma.joinRequest.findFirst({
      where: { groupId, userId, status: JoinRequestStatus.pending },
      select: { id: true },
    });
    if (pending) {
      throw new ConflictException(DUPLICATE_PENDING_MESSAGE);
    }
  }

  // reads the questions of one group in their saved order.
  private read(groupId: number): Promise<JoinQuestionView[]> {
    return this.prisma.groupJoinQuestion.findMany({
      where: { groupId },
      orderBy: { position: Prisma.SortOrder.asc },
      select: { id: true, question: true },
    });
  }
}
