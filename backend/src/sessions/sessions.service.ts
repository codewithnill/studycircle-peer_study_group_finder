// imports: "Injectable" marks a class so nestjs can create it and hand it to other classes.
// the four exceptions are the errors this service throws: 400, 409, 403, and 404.
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
// import: "Prisma" gives the type tools, the sort words, and the safe sql helper. the other five hold the fixed words.
// safety: the fixed words come from the generated client and are never typed by hand, so a typo cannot create a wrong status.
import {
  GroupMemberStatus,
  GroupStatus,
  Mode,
  Prisma,
  SessionStatus,
  UserStatus,
} from '../generated/prisma/client';
// import: the fixed notification words.
import { NOTIFICATION_TYPES, NotificationType } from '../common/constants';
// import: the shared retry helper. it runs a transaction at the serializable level and tries again after a collision.
import { runSerializable } from '../common/database/run-serializable';
// import: the paging helper. it cleans "page" and "limit", and wraps a list with its meta block.
import {
  getPaginationParams,
  paginated,
  PaginatedResult,
  PaginationParams,
} from '../common/pagination/pagination';
// import: the shared page query shape, used by the dashboard list.
import { PaginationQueryDto } from '../common/pagination/pagination-query.dto';
// import: the service that saves notifications, and the shape of one notification.
import { NewNotification, NotificationsService } from '../notifications/notifications.service';
// import: prismaservice is the one shared database connection. nestjs hands it in.
import { PrismaService } from '../prisma/prisma.service';
// import: the "nothing to update" message already exists in the users module. it is imported, never typed a second time.
import { NOTHING_TO_UPDATE_MESSAGE } from '../users/users.constants';
// import: the group messages. a bad group id gives the same 404 as on every other group route.
import { GROUP_NOT_FOUND_MESSAGE, LEADER_ONLY_MESSAGE } from '../groups/groups.constants';
// imports: the input shapes. the validation pipe has already checked each field when they arrive here.
import { CancelSessionDto } from './dto/cancel-session.dto';
import { CreateSessionDto } from './dto/create-session.dto';
import { ListGroupSessionsDto } from './dto/list-group-sessions.dto';
import { MarkAttendanceDto } from './dto/mark-attendance.dto';
import { UpdateSessionDto } from './dto/update-session.dto';
// import: the session limits and messages.
import {
  ATTENDANCE_DUPLICATE_MESSAGE,
  ATTENDANCE_PERSON_NOT_ALLOWED_MESSAGE,
  SESSION_ATTEND_CLOSED_MESSAGE,
  SESSION_ENDED_EDIT_MESSAGE,
  SESSION_GROUP_ARCHIVED_MESSAGE,
  SESSION_GROUP_CLOSED_MESSAGE,
  SESSION_LINK_NOT_ALLOWED_MESSAGE,
  SESSION_LINK_REQUIRED_MESSAGE,
  SESSION_LIST_WHEN,
  SESSION_LOCATION_NOT_ALLOWED_MESSAGE,
  SESSION_LOCATION_REQUIRED_MESSAGE,
  SESSION_MAX_DAYS_AHEAD,
  SESSION_NOT_COMPLETED_MESSAGE,
  SESSION_NOT_FOUND_MESSAGE,
  SESSION_NOT_SCHEDULED_MESSAGE,
  SESSION_NOT_STARTED_MESSAGE,
  SESSION_START_IN_PAST_MESSAGE,
  SESSION_START_TOO_FAR_MESSAGE,
} from './sessions.constants';

// one minute and one day in milliseconds, so the time math below reads clearly.
const MINUTE_MS = 60 * 1000;
const DAY_MS = 24 * 60 * MINUTE_MS;

// the fields of one session, with no linked tables.
// this select is used inside transactions. a query with linked fields inside a transaction makes the pg driver warn
// (see the note in groups.service.ts, searchGroups), so the group is read with a second small query instead.
// every field here is safe for any active member of the group to see.
const SESSION_ROW_SELECT = {
  id: true,
  groupId: true,
  title: true,
  topic: true,
  description: true,
  scheduledAt: true,
  durationMinutes: true,
  mode: true,
  location: true,
  meetingLink: true,
  status: true,
  cancelReason: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.StudySessionSelect;

// the type of one row from the select above. it is built from the select, so the two can never disagree.
type SessionRow = Prisma.StudySessionGetPayload<{ select: typeof SESSION_ROW_SELECT }>;

// the same fields plus the group's title, for the two lists. lists are read outside a transaction, so the link is fine.
const SESSION_LIST_SELECT = {
  ...SESSION_ROW_SELECT,
  group: { select: { title: true } },
} satisfies Prisma.StudySessionSelect;

// the type of one list row.
type SessionListRow = Prisma.StudySessionGetPayload<{ select: typeof SESSION_LIST_SELECT }>;

// the few group fields the access checks need.
const GROUP_ACCESS_SELECT = {
  id: true,
  title: true,
  leaderId: true,
  status: true,
} satisfies Prisma.GroupSelect;

// the type of one group row from the select above.
type GroupAccess = Prisma.GroupGetPayload<{ select: typeof GROUP_ACCESS_SELECT }>;

// a session together with its group, after the access check has passed.
interface SessionContext {
  session: SessionRow;
  group: GroupAccess;
}

// the time a session ends, as one sql piece: the start time plus the length in minutes.
// "make_interval(mins => ...)" turns a number of minutes into a time span postgres can add to a date.
// a missing length (only possible in old seed rows) counts as 0, so such a session ends when it starts.
// note: this is why the two lists use a raw sql query. prisma can compare a column with a value,
// but it cannot add two columns together (start + length) inside a filter.
const ENDS_AT_SQL = Prisma.sql`(s.scheduled_at + make_interval(mins => COALESCE(s.duration_minutes, 0)::int))`;

// one session in a reply. the response interceptor changes the keys to snake_case (scheduledAt becomes scheduled_at).
export interface SessionView {
  id: number;
  groupId: number;
  // the group name, so the dashboard can show where each session belongs.
  groupTitle: string;
  title: string;
  topic: string | null;
  description: string | null;
  // the start time in utc. the frontend shows it in the student's own time zone.
  scheduledAt: Date;
  durationMinutes: number | null;
  // the end time, worked out from the start and the length. it is never stored.
  endsAt: Date;
  mode: Mode;
  location: string | null;
  meetingLink: string | null;
  status: SessionStatus;
  cancelReason: string | null;
  // how many current active members pressed "I will attend".
  attendingCount: number;
  // true when the person who asked pressed "I will attend". the frontend uses it to show the right button.
  iAmAttending: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// one person in the "who is attending" list of a single session.
// safety: only the id, the name, and the mark. never the email (api shape, section 7).
export interface SessionAttendee {
  userId: number;
  name: string;
  // empty until the leader marks who came. true or false after that.
  attended: boolean | null;
}

// one session page: the session plus its "who is attending" list.
export interface SessionDetails extends SessionView {
  attendees: SessionAttendee[];
}

// the small reply after pressing "I will attend" or taking it back.
export interface AttendResult {
  sessionId: number;
  iAmAttending: boolean;
  attendingCount: number;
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

// works out when a session ends: the start plus the length. a missing length counts as 0.
function endsAt(row: Pick<SessionRow, 'scheduledAt' | 'durationMinutes'>): Date {
  return new Date(row.scheduledAt.getTime() + (row.durationMinutes ?? 0) * MINUTE_MS);
}

// turns one database row into the reply shape.
// every field is written out by hand, so a field added to the query later never reaches the reply by accident.
function toSessionView(
  row: SessionRow,
  groupTitle: string,
  attendingCount: number,
  iAmAttending: boolean,
): SessionView {
  return {
    id: row.id,
    groupId: row.groupId,
    groupTitle,
    title: row.title,
    topic: row.topic,
    description: row.description,
    scheduledAt: row.scheduledAt,
    durationMinutes: row.durationMinutes,
    endsAt: endsAt(row),
    mode: row.mode,
    location: row.location,
    meetingLink: row.meetingLink,
    status: row.status,
    cancelReason: row.cancelReason,
    attendingCount,
    iAmAttending,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

// refuses a place and link that do not match the mode (decision 5).
// an online session needs a link and no place. an in-person session needs a place and no link.
function assertPlaceRule(mode: Mode, location: string | null, meetingLink: string | null): void {
  if (mode === Mode.online) {
    if (meetingLink === null) {
      throw new BadRequestException(SESSION_LINK_REQUIRED_MESSAGE);
    }
    if (location !== null) {
      throw new BadRequestException(SESSION_LOCATION_NOT_ALLOWED_MESSAGE);
    }
    return;
  }
  if (location === null) {
    throw new BadRequestException(SESSION_LOCATION_REQUIRED_MESSAGE);
  }
  if (meetingLink !== null) {
    throw new BadRequestException(SESSION_LINK_NOT_ALLOWED_MESSAGE);
  }
}

// refuses a start time that is now or earlier, or more than one year ahead (decision 2).
function assertStartTime(start: Date): void {
  const now = Date.now();
  if (start.getTime() <= now) {
    throw new BadRequestException(SESSION_START_IN_PAST_MESSAGE);
  }
  if (start.getTime() > now + SESSION_MAX_DAYS_AHEAD * DAY_MS) {
    throw new BadRequestException(SESSION_START_TOO_FAR_MESSAGE);
  }
}

// refuses any change to a session that is completed or cancelled. both are final (fixed values file, A8).
function assertScheduled(session: SessionRow): void {
  if (session.status !== SessionStatus.scheduled) {
    throw new ConflictException(SESSION_NOT_SCHEDULED_MESSAGE);
  }
}

// refuses changes in an archived group. a closed group has its own, smaller rule: nothing new is planned.
function assertGroupNotArchived(group: GroupAccess): void {
  if (group.status === GroupStatus.archived) {
    throw new ConflictException(SESSION_GROUP_ARCHIVED_MESSAGE);
  }
}

// refuses planning a new time in a closed group.
function assertGroupNotClosed(group: GroupAccess): void {
  if (group.status === GroupStatus.closed) {
    throw new ConflictException(SESSION_GROUP_CLOSED_MESSAGE);
  }
}

// @Injectable() tells nestjs that this class can be created by nestjs and given to other classes (dependency injection).
@Injectable()
// the sessions service. it owns planning, editing, cancelling, and completing study sessions,
// the "I will attend" button, the leader's attendance marks, and the two session lists.
// every rule lives here, and the controller stays thin.
// the problem it solves: a group can agree on when and where to meet in one place, instead of a messy chat thread.
export class SessionsService {
  // the constructor receives the database connection and the notification service from nestjs.
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  // the leader plans a new session, and every other active member is told (session_created).
  // the session and the notifications are saved in one transaction, so one never exists without the other.
  async createSession(groupId: number, userId: number, dto: CreateSessionDto): Promise<SessionDetails> {
    // missing optional fields become null, so the database always gets a clear value.
    const location = dto.location ?? null;
    const meetingLink = dto.meetingLink ?? null;
    // the text already passed the format check, so it always becomes a real date here.
    const scheduledAt = new Date(dto.scheduledAt);

    // the two rules that the dto cannot check alone. they run before any database work.
    assertPlaceRule(dto.mode, location, meetingLink);
    assertStartTime(scheduledAt);

    const sessionId = await runSerializable(this.prisma, async (tx) => {
      // the group must be live. a removed or deleted group acts as if it does not exist.
      const group = await this.findLiveGroup(tx, groupId);
      if (!group) {
        throw new NotFoundException(GROUP_NOT_FOUND_MESSAGE);
      }

      // only the leader may plan a session. a member gets 403, a stranger gets the group's 404.
      await this.assertLeader(tx, group, userId, GROUP_NOT_FOUND_MESSAGE);
      // an archived group never changes.
      assertGroupNotArchived(group);
      // a closed group takes no new sessions.
      assertGroupNotClosed(group);

      // the session row. each field is copied one by one, so the dto is never spread into the query.
      // safety: created_by comes from the login cookie, never from the body.
      const session = await tx.studySession.create({
        data: {
          groupId,
          createdBy: userId,
          title: dto.title,
          topic: dto.topic ?? null,
          description: dto.description ?? null,
          scheduledAt,
          durationMinutes: dto.durationMinutes,
          mode: dto.mode,
          location,
          meetingLink,
        },
        select: { id: true, title: true },
      });

      // tell every other active member, inside the same transaction.
      await this.notifyMembers(
        tx,
        group,
        userId,
        NOTIFICATION_TYPES.SESSION_CREATED,
        session.id,
        `New session in ${group.title}: ${session.title}`,
      );

      return session.id;
    });

    // read the finished session back in the reply shape.
    return this.getSession(sessionId, userId);
  }

  // gives one session page, with the "who is attending" list.
  // safety: only an active member may see it. everyone else gets the same 404 as for an unknown id.
  async getSession(sessionId: number, viewerId: number): Promise<SessionDetails> {
    const { session, group } = await this.loadForMember(this.prisma, sessionId, viewerId);

    // the people who pressed "I will attend", read outside a transaction, because it has a linked field (the name).
    // safety: only current active members with an active account are counted and shown (decision 10).
    // a person who left or was removed disappears from the list at once, but the row stays as history.
    const rows = await this.prisma.sessionAttendance.findMany({
      where: {
        sessionId,
        user: {
          status: UserStatus.active,
          deletedAt: null,
          memberships: { some: { groupId: session.groupId, status: GroupMemberStatus.active } },
        },
      },
      orderBy: [{ createdAt: Prisma.SortOrder.asc }, { id: Prisma.SortOrder.asc }],
      select: { userId: true, attended: true, user: { select: { name: true } } },
    });

    // every field is written out by hand, so no other user field can reach the reply.
    const attendees: SessionAttendee[] = rows.map((row) => ({
      userId: row.userId,
      name: row.user.name,
      attended: row.attended,
    }));

    return {
      ...toSessionView(
        session,
        group.title,
        attendees.length,
        attendees.some((attendee) => attendee.userId === viewerId),
      ),
      attendees,
    };
  }

  // gives one page of a group's sessions: "upcoming" (the default, soonest first) or "past" (newest first).
  // upcoming means "not ended yet", so a session that is running right now still shows as upcoming.
  // cancelled sessions show too, marked as cancelled, so members can see that a meeting was called off.
  async listGroupSessions(
    groupId: number,
    viewerId: number,
    dto: ListGroupSessionsDto,
  ): Promise<PaginatedResult<SessionView>> {
    // the paging numbers. a bad or missing "page" or "limit" is fixed here, never refused.
    const params = getPaginationParams({ page: dto.page, limit: dto.limit });
    const past = dto.when === SESSION_LIST_WHEN.PAST;

    // only an active member may see the list. everyone else gets the group's 404.
    const group = await this.findLiveGroup(this.prisma, groupId);
    if (!group || !(await this.findActiveMembership(this.prisma, groupId, viewerId))) {
      throw new NotFoundException(GROUP_NOT_FOUND_MESSAGE);
    }

    // the filter as safe sql pieces. "${...}" inside Prisma.sql is sent as a separate value, never glued into the text.
    const now = new Date();
    const where = past
      ? Prisma.sql`s.group_id = ${groupId} AND ${ENDS_AT_SQL} <= ${now}`
      : Prisma.sql`s.group_id = ${groupId} AND ${ENDS_AT_SQL} > ${now}`;

    const { ids, total } = await this.pageSessionIds(Prisma.empty, where, past, params);
    return paginated(await this.loadViews(ids, viewerId), params, total);
  }

  // the dashboard list: the person's own scheduled sessions that have not ended yet, from every group
  // where the person is an active member, the soonest first (decision 14). archived groups are left out.
  // it replaces timed reminders in the mvp: the student sees what is coming on the home page.
  async listMyUpcomingSessions(
    userId: number,
    dto: PaginationQueryDto,
  ): Promise<PaginatedResult<SessionView>> {
    const params = getPaginationParams({ page: dto.page, limit: dto.limit });
    const now = new Date();

    // the joins add the group (for its status) and the person's membership row.
    // the "::" casts tell postgres that each fixed word is one of its enum types, because a plain value is sent as text.
    // safety: the user id comes from the login cookie, and every value is sent separately from the sql text.
    const joins = Prisma.sql`
      JOIN "groups" g ON g.id = s.group_id
      JOIN "group_members" m ON m.group_id = s.group_id`;
    const where = Prisma.sql`
      m.user_id = ${userId}
      AND m.status = ${GroupMemberStatus.active}::"GroupMemberStatus"
      AND g.deleted_at IS NULL
      AND g.status IN (${GroupStatus.active}::"GroupStatus", ${GroupStatus.closed}::"GroupStatus")
      AND s.status = ${SessionStatus.scheduled}::"SessionStatus"
      AND ${ENDS_AT_SQL} > ${now}`;

    const { ids, total } = await this.pageSessionIds(joins, where, false, params);
    return paginated(await this.loadViews(ids, userId), params, total);
  }

  // the leader changes a scheduled session. a missing field is not changed. null clears a field that may be empty.
  // the "I will attend" rows stay. an edit sends no notification, because the 7 types have no "session updated".
  async updateSession(sessionId: number, userId: number, dto: UpdateSessionDto): Promise<SessionDetails> {
    // the new start as a date, or undefined when it was not sent.
    const newStart = dto.scheduledAt === undefined ? undefined : new Date(dto.scheduledAt);

    // the allowed fields are copied one by one. the dto is never spread into the query.
    // prisma skips a field whose value is undefined, so "missing" means "do not change".
    const data: Prisma.StudySessionUncheckedUpdateInput = {
      title: dto.title,
      topic: dto.topic,
      description: dto.description,
      scheduledAt: newStart,
      durationMinutes: dto.durationMinutes,
      mode: dto.mode,
      location: dto.location,
      meetingLink: dto.meetingLink,
    };

    // an empty body changes nothing. it is most likely a mistake in the form, so it gives a clear 400 error.
    if (Object.values(data).every((value) => value === undefined)) {
      throw new BadRequestException(NOTHING_TO_UPDATE_MESSAGE);
    }

    await runSerializable(this.prisma, async (tx) => {
      const { session, group } = await this.loadForLeader(tx, sessionId, userId);
      assertScheduled(session);

      // a session that has ended is history, even when it is not marked as completed yet.
      // the end uses the saved start and length, not the new ones, so an old session cannot be moved back into the future.
      // "<=" matches the "past" list, where a session is past from the exact moment it ends.
      // safety: hiding the "Edit" button is not enough, because the api can be called directly.
      if (endsAt(session).getTime() <= Date.now()) {
        throw new ConflictException(SESSION_ENDED_EDIT_MESSAGE);
      }

      // the place and link rule looks at the new value of each field, or the old value when the field was not sent.
      const mode = dto.mode ?? session.mode;
      const location = dto.location !== undefined ? dto.location : session.location;
      const meetingLink = dto.meetingLink !== undefined ? dto.meetingLink : session.meetingLink;
      assertPlaceRule(mode, location, meetingLink);

      // the start time is checked only when it really changes.
      // so a leader who resends the old time with the rest of the form is not refused after the session started.
      if (newStart !== undefined && newStart.getTime() !== session.scheduledAt.getTime()) {
        // moving a session to a new time would plan a new meeting, so a closed group refuses it.
        assertGroupNotClosed(group);
        assertStartTime(newStart);
      }

      await tx.studySession.update({ where: { id: sessionId }, data });
    });

    return this.getSession(sessionId, userId);
  }

  // the leader cancels a scheduled session, with an optional reason, and every other active member is told.
  async cancelSession(sessionId: number, userId: number, dto: CancelSessionDto): Promise<SessionDetails> {
    await runSerializable(this.prisma, async (tx) => {
      const { session, group } = await this.loadForLeader(tx, sessionId, userId);
      assertScheduled(session);

      // "cancelled" is final. the row stays, so the history and any reviews keep their link.
      await tx.studySession.update({
        where: { id: sessionId },
        data: { status: SessionStatus.cancelled, cancelReason: dto.cancelReason ?? null },
      });

      // tell every other active member, inside the same transaction (decision 16: not only those attending).
      await this.notifyMembers(
        tx,
        group,
        userId,
        NOTIFICATION_TYPES.SESSION_CANCELLED,
        sessionId,
        `A session in ${group.title} was cancelled: ${session.title}`,
      );
    });

    return this.getSession(sessionId, userId);
  }

  // the leader presses "Mark as completed" (decided in week 1). it never happens by itself.
  // it works only after the start time, because a meeting that has not started cannot be completed (decision 8).
  // reviews (week 10) and the attendance marks depend on this status.
  async completeSession(sessionId: number, userId: number): Promise<SessionDetails> {
    await runSerializable(this.prisma, async (tx) => {
      const { session } = await this.loadForLeader(tx, sessionId, userId);
      assertScheduled(session);

      if (session.scheduledAt.getTime() > Date.now()) {
        throw new ConflictException(SESSION_NOT_STARTED_MESSAGE);
      }

      await tx.studySession.update({
        where: { id: sessionId },
        data: { status: SessionStatus.completed },
      });
    });

    return this.getSession(sessionId, userId);
  }

  // an active member presses "I will attend". pressing it twice gives the same result, not an error (decision 9).
  async attend(sessionId: number, userId: number): Promise<AttendResult> {
    const { session, group } = await this.loadForMember(this.prisma, sessionId, userId);
    this.assertRepliesOpen(session, group);

    try {
      // "upsert" means "create the row, or leave it as it is when it already exists".
      // the unique rule on (session_id, user_id) keeps one row per person.
      await this.prisma.sessionAttendance.upsert({
        where: { sessionId_userId: { sessionId, userId } },
        create: { sessionId, userId },
        update: {},
      });
    } catch (error) {
      // two clicks at the same moment can both try to create the row. the second one hits the unique rule (P2002).
      // the row exists either way, so the person is attending, and this is not an error.
      if (!hasPrismaCode(error, 'P2002')) {
        throw error;
      }
    }

    return this.attendResult(sessionId, session.groupId, true);
  }

  // an active member takes back "I will attend". doing it twice gives the same result, not an error.
  // the row is deleted, because before the start it is only an intention, not history.
  async unattend(sessionId: number, userId: number): Promise<AttendResult> {
    const { session, group } = await this.loadForMember(this.prisma, sessionId, userId);
    this.assertRepliesOpen(session, group);

    // "deleteMany" removes the row if it exists and does nothing if it does not, so no error is possible here.
    await this.prisma.sessionAttendance.deleteMany({ where: { sessionId, userId } });

    return this.attendResult(sessionId, session.groupId, false);
  }

  // the leader marks who came, after "Mark as completed" (the should item, decision 12).
  // a person can be marked when they are an active member now, or when they pressed "I will attend" earlier.
  // the leader can fix the marks later by sending the list again.
  async markAttendance(sessionId: number, userId: number, dto: MarkAttendanceDto): Promise<SessionDetails> {
    // the same person twice would make the result depend on the order of the lines, so it is refused.
    const userIds = dto.records.map((record) => record.userId);
    if (new Set(userIds).size !== userIds.length) {
      throw new BadRequestException(ATTENDANCE_DUPLICATE_MESSAGE);
    }

    await runSerializable(this.prisma, async (tx) => {
      const { session } = await this.loadForLeader(tx, sessionId, userId);
      if (session.status !== SessionStatus.completed) {
        throw new ConflictException(SESSION_NOT_COMPLETED_MESSAGE);
      }

      // who may be marked: the active members among the listed people, and the listed people who already have a row.
      // the two reads run one after the other, because a transaction uses one connection.
      const members = await tx.groupMember.findMany({
        where: { groupId: session.groupId, status: GroupMemberStatus.active, userId: { in: userIds } },
        select: { userId: true },
      });
      const replies = await tx.sessionAttendance.findMany({
        where: { sessionId, userId: { in: userIds } },
        select: { userId: true },
      });
      const allowed = new Set([...members, ...replies].map((row) => row.userId));

      // safety: the leader cannot add a stranger to the attendance of the group.
      if (userIds.some((id) => !allowed.has(id))) {
        throw new BadRequestException(ATTENDANCE_PERSON_NOT_ALLOWED_MESSAGE);
      }

      // one upsert per line: create the row when the person never pressed "I will attend", or change the mark.
      // a group holds at most 30 people, so this loop is always short.
      for (const record of dto.records) {
        await tx.sessionAttendance.upsert({
          where: { sessionId_userId: { sessionId, userId: record.userId } },
          create: { sessionId, userId: record.userId, attended: record.attended },
          update: { attended: record.attended },
        });
      }
    });

    return this.getSession(sessionId, userId);
  }

  // ---------- private helpers ----------

  // finds a live group (not removed, not deleted), or null.
  private findLiveGroup(client: Prisma.TransactionClient, groupId: number): Promise<GroupAccess | null> {
    return client.group.findFirst({
      where: { id: groupId, deletedAt: null, status: { not: GroupStatus.removed } },
      select: GROUP_ACCESS_SELECT,
    });
  }

  // finds the person's active membership in a group, or null. it can run inside a transaction or on its own.
  // safety: a person who left or was removed loses access at once, because only an active row counts.
  private findActiveMembership(client: Prisma.TransactionClient, groupId: number, userId: number) {
    return client.groupMember.findFirst({
      where: { groupId, userId, status: GroupMemberStatus.active },
      select: { id: true },
    });
  }

  // refuses everyone except the active leader of the group.
  // a member who is not the leader may see the group, so the honest answer is 403.
  // a stranger gets 404 with the given message, because private group data is never confirmed to strangers.
  // safety: the leader is read from the database (groups.leader_id), never from the request.
  // the active membership is checked too, so the last leader of an archived group (who has left) is a stranger here.
  private async assertLeader(
    client: Prisma.TransactionClient,
    group: GroupAccess,
    userId: number,
    notFoundMessage: string,
  ): Promise<void> {
    if (!(await this.findActiveMembership(client, group.id, userId))) {
      throw new NotFoundException(notFoundMessage);
    }
    if (group.leaderId !== userId) {
      throw new ForbiddenException(LEADER_ONLY_MESSAGE);
    }
  }

  // reads a session and its group, and checks that the person is an active member.
  // every hidden case (unknown session, removed or deleted group, not a member) gives the same 404.
  private async loadForMember(
    client: Prisma.TransactionClient,
    sessionId: number,
    userId: number,
  ): Promise<SessionContext> {
    const session = await client.studySession.findUnique({
      where: { id: sessionId },
      select: SESSION_ROW_SELECT,
    });
    if (!session) {
      throw new NotFoundException(SESSION_NOT_FOUND_MESSAGE);
    }

    const group = await this.findLiveGroup(client, session.groupId);
    if (!group || !(await this.findActiveMembership(client, group.id, userId))) {
      throw new NotFoundException(SESSION_NOT_FOUND_MESSAGE);
    }

    return { session, group };
  }

  // the same as loadForMember, plus: only the leader may go on, and an archived group refuses the change.
  // a session belongs to the group, so the current leader manages every session, whoever created it (decision 11).
  private async loadForLeader(
    client: Prisma.TransactionClient,
    sessionId: number,
    userId: number,
  ): Promise<SessionContext> {
    const context = await this.loadForMember(client, sessionId, userId);
    if (context.group.leaderId !== userId) {
      throw new ForbiddenException(LEADER_ONLY_MESSAGE);
    }
    assertGroupNotArchived(context.group);
    return context;
  }

  // refuses "I will attend" and taking it back when the session is not scheduled, when its group is archived,
  // or when it has already started (decision 9).
  private assertRepliesOpen(session: SessionRow, group: GroupAccess): void {
    assertGroupNotArchived(group);
    assertScheduled(session);
    if (session.scheduledAt.getTime() <= Date.now()) {
      throw new ConflictException(SESSION_ATTEND_CLOSED_MESSAGE);
    }
  }

  // builds the small reply after "I will attend" or taking it back, with a fresh count.
  private async attendResult(sessionId: number, groupId: number, iAmAttending: boolean): Promise<AttendResult> {
    // the same counting rule as the session page: only current active members with an active account.
    const attendingCount = await this.prisma.sessionAttendance.count({
      where: {
        sessionId,
        user: {
          status: UserStatus.active,
          deletedAt: null,
          memberships: { some: { groupId, status: GroupMemberStatus.active } },
        },
      },
    });
    return { sessionId, iAmAttending, attendingCount };
  }

  // saves one notification for every other active member of the group, inside the caller's transaction.
  // the person who acted is left out, because they already know (decision 16).
  // safety: suspended and deleted accounts are skipped, the same as in every other view.
  private async notifyMembers(
    tx: Prisma.TransactionClient,
    group: GroupAccess,
    actorId: number,
    type: NotificationType,
    relatedId: number,
    message: string,
  ): Promise<void> {
    const recipients = await tx.groupMember.findMany({
      where: {
        groupId: group.id,
        status: GroupMemberStatus.active,
        userId: { not: actorId },
        user: { status: UserStatus.active, deletedAt: null },
      },
      select: { userId: true },
    });

    // every notification uses the same four payload keys. the message holds no time,
    // because a time in the text would be in utc. the frontend shows the time from the session instead.
    const notes: NewNotification[] = recipients.map((recipient) => ({
      userId: recipient.userId,
      type,
      payload: {
        group_id: group.id,
        group_title: group.title,
        message,
        related_id: relatedId,
      },
    }));

    await this.notifications.createMany(notes, tx);
  }

  // finds the total and the ids of one page of sessions with a raw sql query.
  // raw sql is used only because the filter needs the end time (start + length), which prisma cannot compute.
  // safety: every value is sent separately from the sql text (Prisma.sql), so no value can run as sql code.
  // the order always ends with the id, so two sessions with the same start never swap places between pages.
  private async pageSessionIds(
    joins: Prisma.Sql,
    where: Prisma.Sql,
    newestFirst: boolean,
    params: PaginationParams,
  ): Promise<{ ids: number[]; total: number }> {
    const order = newestFirst
      ? Prisma.sql`s.scheduled_at DESC, s.id DESC`
      : Prisma.sql`s.scheduled_at ASC, s.id ASC`;

    // the count and the page run at the same time. "::int" makes postgres send the count as a normal number.
    const [countRows, idRows] = await Promise.all([
      this.prisma.$queryRaw<{ total: number }[]>`
        SELECT COUNT(*)::int AS total FROM "study_sessions" s ${joins} WHERE ${where}`,
      this.prisma.$queryRaw<{ id: number }[]>`
        SELECT s.id FROM "study_sessions" s ${joins} WHERE ${where}
        ORDER BY ${order} LIMIT ${params.take} OFFSET ${params.skip}`,
    ]);

    return {
      ids: idRows.map((row) => Number(row.id)),
      total: Number(countRows[0]?.total ?? 0),
    };
  }

  // reads the full rows for a list of ids and turns them into reply shapes, in the same order as the ids.
  // the "attending" count follows the same rule as the session page: only current active members with an active account.
  private async loadViews(ids: number[], viewerId: number): Promise<SessionView[]> {
    // an empty page needs no more database calls.
    if (ids.length === 0) {
      return [];
    }

    // the rows themselves, with the group title. read outside a transaction, because of the linked field.
    const rows: SessionListRow[] = await this.prisma.studySession.findMany({
      where: { id: { in: ids } },
      select: SESSION_LIST_SELECT,
    });
    const groupIds = [...new Set(rows.map((row) => row.groupId))];

    // the replies on these sessions from active accounts, and the active members of their groups.
    const [replies, members] = await Promise.all([
      this.prisma.sessionAttendance.findMany({
        where: { sessionId: { in: ids }, user: { status: UserStatus.active, deletedAt: null } },
        select: { sessionId: true, userId: true },
      }),
      this.prisma.groupMember.findMany({
        where: { groupId: { in: groupIds }, status: GroupMemberStatus.active },
        select: { groupId: true, userId: true },
      }),
    ]);

    // "group:user" pairs of the active members, so each reply can be checked quickly.
    const activePairs = new Set(members.map((member) => `${member.groupId}:${member.userId}`));
    const byId = new Map(rows.map((row) => [row.id, row]));

    // keep the order of the ids, because the sql query already sorted them.
    const views: SessionView[] = [];
    for (const id of ids) {
      const row = byId.get(id);
      // a session can only vanish here if it was deleted in between, which the app never does. it is skipped to be safe.
      if (!row) {
        continue;
      }
      const counted = replies.filter(
        (reply) => reply.sessionId === id && activePairs.has(`${row.groupId}:${reply.userId}`),
      );
      const { group, ...sessionRow } = row;
      views.push(
        toSessionView(
          sessionRow,
          group.title,
          counted.length,
          counted.some((reply) => reply.userId === viewerId),
        ),
      );
    }
    return views;
  }
}
