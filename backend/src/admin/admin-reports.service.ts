// imports: "Injectable" marks a class for nestjs. the others are the 400, 404, and 409 errors.
import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
// imports the fixed words from the schema and the type tools.
import { Prisma, ReportStatus, ReportTargetType } from '../generated/prisma/client';
// imports the fixed log words.
import { ADMIN_ACTIONS } from '../common/constants/admin-actions';
// imports the helper that runs database work in one safe transaction.
import { runSerializable } from '../common/database/run-serializable';
// imports the paging helpers.
import { getPaginationParams, paginated } from '../common/pagination/pagination';
// imports the one shared database connection.
import { PrismaService } from '../prisma/prisma.service';
// imports the service that saves notifications.
import { NotificationsService } from '../notifications/notifications.service';
// imports the log helper, the input shapes, the sentences, and the moderation actions.
import { logAdminAction } from './admin-action-log';
import { DismissReportDto, ListReportsDto, ResolveReportDto } from './dto/moderation.dto';
import { ACTION_NOT_ALLOWED_MESSAGE, REPORT_CLOSED_MESSAGE, REPORT_NOT_FOUND_MESSAGE } from './moderation.constants';
import { LiveEffects, ModerationService } from './moderation.service';
// imports the helper that tells reporters that a report was reviewed.
import { notifyReporters } from './report-notices';

// only a person's id and name. safety: never an email.
const PERSON = { select: { id: true, name: true } } as const;
// only a group's id and title.
const GROUP = { select: { id: true, title: true } } as const;

// the fields of one row in the queue.
const REPORT_ROW_SELECT = {
  id: true,
  targetType: true,
  targetId: true,
  reason: true,
  status: true,
  createdAt: true,
  reporter: PERSON,
} satisfies Prisma.ReportSelect;

// the fields of one report page.
const REPORT_DETAIL_SELECT = {
  ...REPORT_ROW_SELECT,
  details: true,
  resolutionNote: true,
  resolvedAt: true,
  resolver: PERSON,
} satisfies Prisma.ReportSelect;

// @Injectable() tells nestjs that this class can be created by nestjs and given to other classes.
@Injectable()
// the admin's reports queue: list, read one, resolve, and dismiss.
export class AdminReportsService {
  // the constructor receives the database connection, the moderation actions, and the notification service.
  constructor(
    private readonly prisma: PrismaService,
    private readonly moderation: ModerationService,
    private readonly notifications: NotificationsService,
  ) {}

  // one page of the queue. oldest first unless asked, so nobody waits forever.
  async listReports(dto: ListReportsDto) {
    const params = getPaginationParams({ page: dto.page, limit: dto.limit });
    // a value that is undefined is skipped by prisma, so a missing filter means "any".
    const where: Prisma.ReportWhereInput = {
      // "all" removes the status filter. no value means open reports only.
      status: dto.status === 'all' ? undefined : (dto.status ?? ReportStatus.open),
      targetType: dto.targetType,
      reason: dto.reason,
    };
    // "asc" means oldest first, and "desc" means newest first.
    const direction = dto.sort === 'newest' ? 'desc' : 'asc';
    const [total, rows] = await Promise.all([
      this.prisma.report.count({ where }),
      this.prisma.report.findMany({
        where,
        orderBy: [{ createdAt: direction }, { id: direction }],
        skip: params.skip,
        take: params.take,
        select: REPORT_ROW_SELECT,
      }),
    ]);
    return paginated(rows, params, total);
  }

  // one report with the reported item, and only that item.
  async getReport(reportId: number) {
    const report = await this.prisma.report.findUnique({ where: { id: reportId }, select: REPORT_DETAIL_SELECT });
    if (!report) {
      throw new NotFoundException(REPORT_NOT_FOUND_MESSAGE);
    }
    return { ...report, target: await this.findTarget(report.targetType, report.targetId) };
  }

  // acts on a report, then closes it and every other open report about the same thing.
  async resolve(adminId: number, reportId: number, dto: ResolveReportDto) {
    const result = await runSerializable(this.prisma, async (tx) => {
      const report = await this.findOpenReport(tx, reportId);
      const effects = await this.act(tx, adminId, report.targetType, report.targetId, dto);
      // every open report about the same thing is answered by this one action.
      const same = await tx.report.findMany({
        where: { targetType: report.targetType, targetId: report.targetId, status: ReportStatus.open },
        select: { id: true },
        orderBy: { id: 'asc' },
      });
      const ids = same.map((row) => row.id);
      await tx.report.updateMany({
        where: { id: { in: ids } },
        data: { status: ReportStatus.resolved, resolvedBy: adminId, resolutionNote: dto.note, resolvedAt: new Date() },
      });
      // one log row for each closed report.
      for (const id of ids) {
        await logAdminAction(tx, adminId, ADMIN_ACTIONS.RESOLVED_REPORT, id, { resolution: dto.action });
      }
      // every reporter of a closed report hears about it, inside the same transaction.
      await notifyReporters(tx, this.notifications, {
        reportIds: ids,
        targetType: report.targetType,
        targetId: report.targetId,
        status: ReportStatus.resolved,
      });
      return { ids, effects };
    });
    // the live chat changes only after everything was saved.
    this.moderation.applyLiveEffects(result.effects);
    return { id: reportId, status: ReportStatus.resolved, action: dto.action, closedReportIds: result.ids };
  }

  // closes one report without acting on anything.
  async dismiss(adminId: number, reportId: number, dto: DismissReportDto) {
    await runSerializable(this.prisma, async (tx) => {
      const report = await this.findOpenReport(tx, reportId);
      await tx.report.update({
        where: { id: reportId },
        data: { status: ReportStatus.dismissed, resolvedBy: adminId, resolutionNote: dto.note, resolvedAt: new Date() },
      });
      await logAdminAction(tx, adminId, ADMIN_ACTIONS.DISMISSED_REPORT, reportId);
      // the reporter hears about it, inside the same transaction.
      await notifyReporters(tx, this.notifications, {
        reportIds: [reportId],
        targetType: report.targetType,
        targetId: report.targetId,
        status: ReportStatus.dismissed,
      });
    });
    return { id: reportId, status: ReportStatus.dismissed };
  }

  // finds a report that still waits for an answer, or throws.
  private async findOpenReport(tx: Prisma.TransactionClient, reportId: number) {
    const report = await tx.report.findUnique({
      where: { id: reportId },
      select: { targetType: true, targetId: true, status: true },
    });
    if (!report) {
      throw new NotFoundException(REPORT_NOT_FOUND_MESSAGE);
    }
    if (report.status !== ReportStatus.open) {
      throw new ConflictException(REPORT_CLOSED_MESSAGE);
    }
    return report;
  }

  // does the chosen action. a thing that is already suspended, removed, or deleted is left as it is.
  private async act(
    tx: Prisma.TransactionClient,
    adminId: number,
    type: ReportTargetType,
    targetId: bigint,
    dto: ResolveReportDto,
  ): Promise<LiveEffects> {
    if (dto.action === 'none') {
      return {};
    }

    if (dto.action === 'remove_group') {
      if (type !== ReportTargetType.group) {
        throw new BadRequestException(ACTION_NOT_ALLOWED_MESSAGE);
      }
      await this.moderation.removeGroupInTx(tx, adminId, Number(targetId), dto.note);
      return { closedGroupId: Number(targetId) };
    }

    if (dto.action === 'remove_content') {
      // a person or a group is not "content".
      if (type === ReportTargetType.user || type === ReportTargetType.group) {
        throw new BadRequestException(ACTION_NOT_ALLOWED_MESSAGE);
      }
      return this.moderation.removeContentInTx(tx, adminId, type, targetId, dto.note);
    }

    // "suspend_user": the reported person, or the writer of the reported content.
    if (type === ReportTargetType.group) {
      throw new BadRequestException(ACTION_NOT_ALLOWED_MESSAGE);
    }
    const userId = type === ReportTargetType.user ? Number(targetId) : await this.findWriterId(tx, type, targetId);
    await this.moderation.suspendInTx(tx, adminId, userId, dto.note);
    return { disconnectUserId: userId };
  }

  // gives the writer of a message, a post, or a file. deleted content still has its writer.
  private async findWriterId(
    tx: Prisma.TransactionClient,
    type: 'message' | 'post' | 'file',
    targetId: bigint,
  ): Promise<number> {
    let writerId: number | undefined;
    if (type === 'message') {
      writerId = (await tx.message.findUnique({ where: { id: targetId }, select: { userId: true } }))?.userId;
    } else if (type === 'post') {
      writerId = (await tx.groupPost.findUnique({ where: { id: Number(targetId) }, select: { authorId: true } }))?.authorId;
    } else {
      writerId = (await tx.groupFile.findUnique({ where: { id: Number(targetId) }, select: { uploadedBy: true } }))?.uploadedBy;
    }
    if (writerId === undefined) {
      throw new NotFoundException(REPORT_NOT_FOUND_MESSAGE);
    }
    return writerId;
  }

  // reads the reported item. it gives null when the row no longer exists.
  // safety: the admin sees this one item only, never the chat around it.
  private async findTarget(type: ReportTargetType, targetId: bigint) {
    const id = Number(targetId);

    if (type === ReportTargetType.user) {
      const user = await this.prisma.user.findUnique({
        where: { id },
        select: { id: true, name: true, status: true, deletedAt: true },
      });
      if (!user) {
        return null;
      }
      const { deletedAt, ...rest } = user;
      return { ...rest, deleted: deletedAt !== null };
    }

    if (type === ReportTargetType.group) {
      return this.prisma.group.findUnique({
        where: { id },
        select: { id: true, title: true, description: true, status: true, isFlagged: true, leader: PERSON },
      });
    }

    if (type === ReportTargetType.message) {
      const message = await this.prisma.message.findUnique({
        where: { id: targetId },
        select: { id: true, body: true, createdAt: true, deletedAt: true, user: PERSON, group: GROUP },
      });
      if (!message) {
        return null;
      }
      const { deletedAt, user, ...rest } = message;
      return { ...rest, author: user, deleted: deletedAt !== null };
    }

    if (type === ReportTargetType.post) {
      const post = await this.prisma.groupPost.findUnique({
        where: { id },
        select: { id: true, title: true, body: true, createdAt: true, deletedAt: true, author: PERSON, group: GROUP },
      });
      if (!post) {
        return null;
      }
      const { deletedAt, ...rest } = post;
      return { ...rest, deleted: deletedAt !== null };
    }

    // safety: the random stored name of the file is never selected.
    const file = await this.prisma.groupFile.findUnique({
      where: { id },
      select: {
        id: true,
        title: true,
        originalName: true,
        description: true,
        createdAt: true,
        deletedAt: true,
        uploader: PERSON,
        group: GROUP,
      },
    });
    if (!file) {
      return null;
    }
    const { deletedAt, uploader, ...rest } = file;
    return { ...rest, author: uploader, deleted: deletedAt !== null };
  }
}
