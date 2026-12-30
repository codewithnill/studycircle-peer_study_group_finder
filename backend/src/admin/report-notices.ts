// borrows the fixed words from the schema and the type of the client inside a transaction.
import { Prisma, ReportStatus, ReportTargetType, UserStatus } from '../generated/prisma/client';
// borrows the fixed notification words.
import { NOTIFICATION_TYPES } from '../common/constants/notification-types';
// borrows the service that saves notifications.
import { NotificationsService } from '../notifications/notifications.service';
// borrows the two sentences of the notice.
import { REPORT_DISMISSED_SENTENCE, REPORT_RESOLVED_SENTENCE } from './moderation.constants';

// the reports that were just closed, and how they were closed.
export interface ClosedReports {
  reportIds: number[];
  // every report in one call is about the same thing, so one type and one id are enough.
  targetType: ReportTargetType;
  targetId: bigint;
  status: typeof ReportStatus.resolved | typeof ReportStatus.dismissed;
}

// the words for the reported thing, and its group when it has one.
interface ReportSubject {
  words: string;
  group: { id: number; title: string } | null;
}

// reads what kind of thing was reported, and the group around it.
// safety: only the group id and title are read. never a name, a message text, or a file name.
async function findSubject(
  tx: Prisma.TransactionClient,
  type: ReportTargetType,
  targetId: bigint,
): Promise<ReportSubject> {
  // a report about a person has no group, and the person is not named.
  if (type === ReportTargetType.user) {
    return { words: 'a user', group: null };
  }

  // the other tables use normal numbers as ids. only messages use the big number type.
  const id = Number(targetId);
  const select = { group: { select: { id: true, title: true } } } as const;

  if (type === ReportTargetType.group) {
    const group = await tx.group.findUnique({ where: { id }, select: { id: true, title: true } });
    return { words: group ? `the group ${group.title}` : 'a group', group };
  }

  // a deleted message, post, or file keeps its row, so its group is still found.
  const row =
    type === ReportTargetType.message
      ? await tx.message.findUnique({ where: { id: targetId }, select })
      : type === ReportTargetType.post
        ? await tx.groupPost.findUnique({ where: { id }, select })
        : await tx.groupFile.findUnique({ where: { id }, select });
  const group = row?.group ?? null;
  // the type word is "message", "post", or "file", so it can be written as it is.
  return { words: group ? `a ${type} in ${group.title}` : `a ${type}`, group };
}

// tells each student who sent one of these reports that the team has looked at it.
// "tx" is the transaction that closes the reports, so the status and the notice are saved together or not at all.
export async function notifyReporters(
  tx: Prisma.TransactionClient,
  notifications: NotificationsService,
  closed: ClosedReports,
): Promise<void> {
  // safety: a suspended or deleted reporter is left out by the filter.
  const reports = await tx.report.findMany({
    where: { id: { in: closed.reportIds }, reporter: { status: UserStatus.active, deletedAt: null } },
    select: { id: true, reportedBy: true },
  });
  // nobody to tell, so nothing else is read.
  if (reports.length === 0) {
    return;
  }

  const { words, group } = await findSubject(tx, closed.targetType, closed.targetId);
  const sentence = closed.status === ReportStatus.resolved ? REPORT_RESOLVED_SENTENCE : REPORT_DISMISSED_SENTENCE;

  // one notice for each report. the related id is the report of that student.
  await notifications.createMany(
    reports.map((report) => ({
      userId: report.reportedBy,
      type: NOTIFICATION_TYPES.REPORT_REVIEWED,
      payload: {
        group_id: group?.id ?? null,
        group_title: group?.title ?? null,
        message: `Thanks for your report about ${words}. ${sentence}`,
        related_id: report.id,
      },
    })),
    tx,
  );
}
