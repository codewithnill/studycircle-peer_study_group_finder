// imports: "Injectable" marks a class so nestjs can create it and hand it to other classes.
// "NotFoundException" is the 404 error, used when a notification is unknown or belongs to someone else.
import { Injectable, NotFoundException } from '@nestjs/common';
// import: "Prisma" gives the type of the client inside a transaction, the json types for the payload column, and the sort words.
import { Prisma } from '../generated/prisma/client';
// import: prismaservice is the one shared database connection. nestjs hands it in.
import { PrismaService } from '../prisma/prisma.service';
// import: the fixed notification words and the payload shape. they are never typed by hand here.
import {
  NOTIFICATION_TYPES,
  NotificationPayload,
  NotificationType,
} from '../common/constants/notification-types';
// import: the paging helper. it cleans "page" and "limit", and wraps a list with its meta block.
import { getPaginationParams, paginated, PaginatedResult } from '../common/pagination/pagination';
// import: the query shape of the bell list.
import { ListNotificationsDto } from './dto/list-notifications.dto';
// import: the 404 message.
import { NOTIFICATION_NOT_FOUND_MESSAGE } from './notifications.constants';

// what a caller hands over to create one notification.
export interface NewNotification {
  // the person who will see the notification in the bell list.
  userId: number;
  // one of the eight fixed words, like "join_request_approved".
  type: NotificationType;
  // the four details: group id, group title, a short sentence, and the related id.
  payload: NotificationPayload;
}

// the fields of one notification row. the user id is not read, because the filter already makes sure it is the reader.
const NOTIFICATION_SELECT = {
  id: true,
  type: true,
  payload: true,
  readAt: true,
  createdAt: true,
} satisfies Prisma.NotificationSelect;

// the type of one row from the select above. it is built from the select, so the two can never disagree.
type NotificationRow = Prisma.NotificationGetPayload<{ select: typeof NOTIFICATION_SELECT }>;

// one notification in the bell list. the response interceptor changes the keys to snake_case (isRead becomes is_read).
// the four payload keys are lifted to the top level, so the frontend reads every field in the same place.
export interface NotificationView {
  id: number;
  // one of the eight fixed words. the frontend picks the icon and the link from it.
  type: string;
  // the group this is about. null only if a stored payload were ever broken.
  groupId: number | null;
  groupTitle: string | null;
  // the short sentence for the bell list.
  message: string;
  // the id of the request, session, or post, so the frontend can open the right page.
  relatedId: number | null;
  // the student who asked to join, so the frontend can open that profile. set only for "join_request_received".
  actorId?: number;
  // true when the person has opened it. it is worked out from read_at, so the two can never disagree.
  isRead: boolean;
  readAt: Date | null;
  createdAt: Date;
}

// the reply of the badge route.
export interface UnreadCount {
  unreadCount: number;
}

// the reply of "mark all as read".
export interface MarkAllReadResult {
  updatedCount: number;
}

// copies a payload key by key into a plain json object.
// safety: only the four known keys are saved, so no extra data from the caller can sneak into the column.
// the keys stay snake_case on purpose, because this object is saved and sent exactly as it is.
// both create() and createMany() use this one function, so the safety rule can never differ between them.
function toJsonPayload(payload: NotificationPayload): Prisma.InputJsonObject {
  return {
    group_id: payload.group_id,
    group_title: payload.group_title,
    message: payload.message,
    related_id: payload.related_id,
  };
}

// reads one key of a stored payload as a number, or null when it is missing or not a number.
// the payload column is json, so the database cannot promise its shape. this check keeps a bad row from breaking the list.
function payloadNumber(payload: Record<string, unknown>, key: string): number | null {
  const value = payload[key];
  return typeof value === 'number' ? value : null;
}

// reads one key of a stored payload as text, or null when it is missing or not text.
function payloadText(payload: Record<string, unknown>, key: string): string | null {
  const value = payload[key];
  return typeof value === 'string' ? value : null;
}

// turns one row into the bell list shape.
// safety: only the four known payload keys are copied out, one by one, so nothing else stored in the json can reach the reply.
function toNotificationView(row: NotificationRow): NotificationView {
  // a json value can be a list, a number, or null too. only a plain object is read; anything else counts as empty.
  const payload =
    row.payload !== null && typeof row.payload === 'object' && !Array.isArray(row.payload)
      ? (row.payload as Record<string, unknown>)
      : {};

  return {
    id: row.id,
    type: row.type,
    groupId: payloadNumber(payload, 'group_id'),
    groupTitle: payloadText(payload, 'group_title'),
    message: payloadText(payload, 'message') ?? '',
    relatedId: payloadNumber(payload, 'related_id'),
    isRead: row.readAt !== null,
    readAt: row.readAt,
    createdAt: row.createdAt,
  };
}

// @Injectable() tells nestjs that this class can be created by nestjs and given to other classes (dependency injection).
@Injectable()
// the notification service. it is the one place that saves and reads notifications.
// saving: other features call create() or createMany() inside their own transaction.
// reading (week 8): the bell list, the unread count, and "mark as read" for the logged-in person.
// email can plug in here later without changing the features that call it (the plan, section 8, rule 6).
export class NotificationsService {
  // the constructor receives the database connection. "private" also saves it as this.prisma.
  constructor(private readonly prisma: PrismaService) {}

  // saves one notification.
  // "client" is the transaction of the caller, when there is one. the row is then saved together with the action.
  // so a failed approval never leaves behind a notification that says "approved".
  // without a transaction, the normal connection is used.
  async create(
    input: NewNotification,
    client: Prisma.TransactionClient = this.prisma,
  ): Promise<void> {
    // one new row. "read_at" stays empty, so the bell count includes it until the person opens it.
    await client.notification.create({
      data: {
        userId: input.userId,
        type: input.type,
        payload: toJsonPayload(input.payload),
      },
    });
  }

  // saves many notifications in one database command, and gives back how many rows were saved.
  // it is used when one action tells a whole group, for example a new session (up to 29 members).
  // one "createMany" command is faster than one command per member, and it still runs inside the caller's transaction,
  // so a cancelled session and its "cancelled" notifications are saved together or not at all.
  async createMany(
    inputs: NewNotification[],
    client: Prisma.TransactionClient = this.prisma,
  ): Promise<number> {
    // nothing to save, for example in a group where the leader is alone. no database call is needed.
    if (inputs.length === 0) {
      return 0;
    }

    // each input becomes one row. the payload goes through the same safe copy as create().
    const result = await client.notification.createMany({
      data: inputs.map((input) => ({
        userId: input.userId,
        type: input.type,
        payload: toJsonPayload(input.payload),
      })),
    });

    // prisma reports how many rows it saved.
    return result.count;
  }

  // gives one page of the person's own notifications, the newest first.
  // "?unread=true" shows only the unread ones.
  // safety: the user id comes from the login cookie, so a person can only ever read their own bell list.
  async listMine(userId: number, dto: ListNotificationsDto): Promise<PaginatedResult<NotificationView>> {
    // the paging numbers. a bad or missing "page" or "limit" is fixed here, never refused.
    const params = getPaginationParams({ page: dto.page, limit: dto.limit });

    // "readAt: null" means "not opened yet". "undefined" makes prisma skip the filter, so every row shows.
    const where: Prisma.NotificationWhereInput = {
      userId,
      readAt: dto.unread === 'true' ? null : undefined,
    };

    // the total and the page, read at the same time. the id breaks ties, so pages never repeat a row.
    const [total, rows] = await Promise.all([
      this.prisma.notification.count({ where }),
      this.prisma.notification.findMany({
        where,
        orderBy: [{ createdAt: Prisma.SortOrder.desc }, { id: Prisma.SortOrder.desc }],
        skip: params.skip,
        take: params.take,
        select: NOTIFICATION_SELECT,
      }),
    ]);

    return paginated(await this.addActors(rows.map(toNotificationView)), params, total);
  }

  // adds the id of the student to each "asked to join" row. the saved payload does not hold it,
  // so it is read from the join requests, in one query for the whole page. old notifications get it too.
  private async addActors(views: NotificationView[]): Promise<NotificationView[]> {
    // the rows of this type that point to a request.
    const asked = views.filter(
      (view) => view.type === NOTIFICATION_TYPES.JOIN_REQUEST_RECEIVED && view.relatedId !== null,
    );
    // no such row means no extra query.
    if (asked.length === 0) {
      return views;
    }

    // only the three fields that are needed are read.
    const requests = await this.prisma.joinRequest.findMany({
      where: { id: { in: asked.map((view) => view.relatedId as number) } },
      select: { id: true, userId: true, groupId: true },
    });

    for (const view of asked) {
      // safety: the request must belong to the same group as the notification.
      const request = requests.find((row) => row.id === view.relatedId && row.groupId === view.groupId);
      if (request) {
        view.actorId = request.userId;
      }
    }
    return views;
  }

  // gives the number of unread notifications, for the red badge on the bell icon.
  // the frontend asks for it every 60 seconds (decision 7), so it is one small count query.
  async countUnread(userId: number): Promise<UnreadCount> {
    const unreadCount = await this.prisma.notification.count({ where: { userId, readAt: null } });
    return { unreadCount };
  }

  // marks one of the person's notifications as read, and gives it back.
  // marking it twice is not an error, and the first read time stays (decision 5).
  async markRead(notificationId: number, userId: number): Promise<NotificationView> {
    // safety: the user id is part of the filter, so another person's notification is treated as unknown (404).
    const row = await this.prisma.notification.findFirst({
      where: { id: notificationId, userId },
      select: NOTIFICATION_SELECT,
    });
    if (!row) {
      throw new NotFoundException(NOTIFICATION_NOT_FOUND_MESSAGE);
    }

    // already read: nothing changes.
    if (row.readAt !== null) {
      return toNotificationView(row);
    }

    // "updateMany" with "readAt: null" in the filter changes the row only if it is still unread.
    // so two clicks at the same moment can never overwrite the first read time.
    await this.prisma.notification.updateMany({
      where: { id: notificationId, userId, readAt: null },
      data: { readAt: new Date() },
    });

    // read the row back, so the reply shows the saved read time.
    const updated = await this.prisma.notification.findFirstOrThrow({
      where: { id: notificationId, userId },
      select: NOTIFICATION_SELECT,
    });
    return toNotificationView(updated);
  }

  // makes one notification unread again, by forgetting the time it was read.
  async markUnread(notificationId: number, userId: number): Promise<NotificationView> {
    // safety: the user id is part of the filter, so only an own notification changes.
    const { count } = await this.prisma.notification.updateMany({
      where: { id: notificationId, userId },
      data: { readAt: null },
    });
    if (count === 0) {
      throw new NotFoundException(NOTIFICATION_NOT_FOUND_MESSAGE);
    }
    const row = await this.prisma.notification.findFirstOrThrow({
      where: { id: notificationId, userId },
      select: NOTIFICATION_SELECT,
    });
    return toNotificationView(row);
  }

  // marks every unread notification of the person as read, in one command, and says how many changed.
  // rows that are already read keep their first read time, because the filter skips them.
  async markAllRead(userId: number): Promise<MarkAllReadResult> {
    const result = await this.prisma.notification.updateMany({
      where: { userId, readAt: null },
      data: { readAt: new Date() },
    });
    return { updatedCount: result.count };
  }

  // removes one notification of this person.
  async remove(notificationId: number, userId: number): Promise<{ id: number }> {
    // safety: the owner is part of the filter, so nobody can delete the news of another person.
    const { count } = await this.prisma.notification.deleteMany({ where: { id: notificationId, userId } });
    if (count === 0) {
      throw new NotFoundException(NOTIFICATION_NOT_FOUND_MESSAGE);
    }
    return { id: notificationId };
  }
}
