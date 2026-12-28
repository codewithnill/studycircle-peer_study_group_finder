// imports: "Injectable" marks a class so nestjs can create it. the other three are the 400, 404, and 409 errors.
import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
// imports the fixed words from the schema and the type of the client inside a transaction.
import {
  GroupMemberStatus,
  GroupStatus,
  Prisma,
  ReportStatus,
  ReportTargetType,
  Role,
  UserStatus,
} from '../generated/prisma/client';
// imports the largest ids the two kinds of id columns can hold.
import { MAX_BIGINT_ID, MAX_INT_ID } from '../common/constants/database-limits';
// imports the helper that runs database work in one safe transaction.
import { runSerializable } from '../common/database/run-serializable';
// imports the one shared database connection.
import { PrismaService } from '../prisma/prisma.service';
// imports the input shape.
import { CreateReportDto } from './dto/create-report.dto';
// imports the sentences of this module.
import {
  REPORT_DUPLICATE_MESSAGE,
  REPORT_OWN_MESSAGE,
  REPORT_TARGET_NOT_FOUND_MESSAGE,
} from './reports.constants';

// an account that other people can see.
const VISIBLE_USER = { status: UserStatus.active, deletedAt: null } satisfies Prisma.UserWhereInput;

// the fields sent back to the reporter.
// safety: admin fields such as resolved_by are left out.
const REPORT_REPLY_SELECT = {
  id: true,
  targetType: true,
  targetId: true,
  reason: true,
  details: true,
  status: true,
  createdAt: true,
} satisfies Prisma.ReportSelect;

// the type of one reply, built from the select, so the two can never disagree.
export type ReportReply = Prisma.ReportGetPayload<{ select: typeof REPORT_REPLY_SELECT }>;

// @Injectable() tells nestjs that this class can be created by nestjs and given to other classes.
@Injectable()
// saves reports. this solves a real problem: a student who meets spam or bullying in a study group
// can tell the admin, instead of leaving the group.
export class ReportsService {
  // the constructor receives the database connection.
  constructor(private readonly prisma: PrismaService) {}

  // saves one report after checking that the person may see the thing.
  async create(reporterId: number, dto: CreateReportDto): Promise<ReportReply> {
    // the id as a big number, checked against the size of the column it points to.
    const targetId = BigInt(dto.targetId);
    const max = dto.targetType === ReportTargetType.message ? MAX_BIGINT_ID : BigInt(MAX_INT_ID);
    if (targetId > max) {
      throw new NotFoundException(REPORT_TARGET_NOT_FOUND_MESSAGE);
    }

    // one transaction, so two clicks at the same moment cannot save two open reports.
    return runSerializable(this.prisma, async (tx) => {
      // who made the thing. this throws 404 when the person may not see it.
      const ownerId = await this.findOwnerId(tx, reporterId, dto.targetType, targetId);
      if (ownerId === reporterId) {
        throw new BadRequestException(REPORT_OWN_MESSAGE);
      }

      // a waiting report about the same thing by the same person blocks a second one.
      const open = await tx.report.findFirst({
        where: { reportedBy: reporterId, targetType: dto.targetType, targetId, status: ReportStatus.open },
        select: { id: true },
      });
      if (open) {
        throw new ConflictException(REPORT_DUPLICATE_MESSAGE);
      }

      // safety: the reporter id comes from the login cookie, never from the body.
      return tx.report.create({
        data: {
          reportedBy: reporterId,
          targetType: dto.targetType,
          targetId,
          reason: dto.reason,
          details: dto.details ?? null,
        },
        select: REPORT_REPLY_SELECT,
      });
    });
  }

  // gives the user id behind the thing, or throws 404 when the reporter may not see the thing.
  private async findOwnerId(
    tx: Prisma.TransactionClient,
    reporterId: number,
    type: ReportTargetType,
    targetId: bigint,
  ): Promise<number> {
    // the small number form, used by every table except messages.
    const id = Number(targetId);
    // the filter for "a live group where the reporter is an active member".
    const myGroup = {
      deletedAt: null,
      status: { not: GroupStatus.removed },
      members: { some: { userId: reporterId, status: GroupMemberStatus.active } },
    } satisfies Prisma.GroupWhereInput;

    let ownerId: number | undefined;

    if (type === ReportTargetType.user) {
      // safety: the admin account acts as if it does not exist.
      const user = await tx.user.findFirst({
        where: { id, role: Role.student, ...VISIBLE_USER },
        select: { id: true },
      });
      ownerId = user?.id;
    } else if (type === ReportTargetType.group) {
      // any student can see a live group. an archived one is visible to its members only.
      const group = await tx.group.findFirst({
        where: {
          id,
          deletedAt: null,
          status: { not: GroupStatus.removed },
          OR: [{ status: { not: GroupStatus.archived } }, myGroup],
        },
        select: { leaderId: true },
      });
      ownerId = group?.leaderId;
    } else if (type === ReportTargetType.message) {
      // chat, posts, and files are private: only active members of the group may see them.
      const message = await tx.message.findFirst({
        where: { id: targetId, deletedAt: null, user: VISIBLE_USER, group: myGroup },
        select: { userId: true },
      });
      ownerId = message?.userId;
    } else if (type === ReportTargetType.post) {
      const post = await tx.groupPost.findFirst({
        where: { id, deletedAt: null, author: VISIBLE_USER, group: myGroup },
        select: { authorId: true },
      });
      ownerId = post?.authorId;
    } else {
      const file = await tx.groupFile.findFirst({
        where: { id, deletedAt: null, uploader: VISIBLE_USER, group: myGroup },
        select: { uploadedBy: true },
      });
      ownerId = file?.uploadedBy;
    }

    if (ownerId === undefined) {
      throw new NotFoundException(REPORT_TARGET_NOT_FOUND_MESSAGE);
    }
    return ownerId;
  }
}
