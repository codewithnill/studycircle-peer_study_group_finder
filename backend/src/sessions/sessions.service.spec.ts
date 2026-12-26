// imports: the four nestjs errors the service throws, so the tests can check the kind of error.
import { BadRequestException, ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
// import: the fixed words from the schema and the prisma type tools, so the tests never type a status by hand.
import { GroupMemberStatus, GroupStatus, Mode, Prisma, SessionStatus, UserStatus } from '../generated/prisma/client';
// import: the database connection type. a small fake stands in for it.
import { PrismaService } from '../prisma/prisma.service';
// import: the notification service type. a small fake stands in for it.
import { NotificationsService } from '../notifications/notifications.service';
// import: the "nothing to update" message from the users module.
import { NOTHING_TO_UPDATE_MESSAGE } from '../users/users.constants';
// import: the group messages.
import { GROUP_NOT_FOUND_MESSAGE, LEADER_ONLY_MESSAGE } from '../groups/groups.constants';
// import: the session messages.
import {
  ATTENDANCE_DUPLICATE_MESSAGE,
  ATTENDANCE_PERSON_NOT_ALLOWED_MESSAGE,
  SESSION_ATTEND_CLOSED_MESSAGE,
  SESSION_ENDED_EDIT_MESSAGE,
  SESSION_GROUP_ARCHIVED_MESSAGE,
  SESSION_GROUP_CLOSED_MESSAGE,
  SESSION_LINK_NOT_ALLOWED_MESSAGE,
  SESSION_LINK_REQUIRED_MESSAGE,
  SESSION_LOCATION_NOT_ALLOWED_MESSAGE,
  SESSION_LOCATION_REQUIRED_MESSAGE,
  SESSION_NOT_COMPLETED_MESSAGE,
  SESSION_NOT_FOUND_MESSAGE,
  SESSION_NOT_SCHEDULED_MESSAGE,
  SESSION_NOT_STARTED_MESSAGE,
  SESSION_START_IN_PAST_MESSAGE,
  SESSION_START_TOO_FAR_MESSAGE,
} from './sessions.constants';
// import: the input shapes, so the sample bodies have the right type.
import { CreateSessionDto } from './dto/create-session.dto';
// import: the service under test.
import { SessionsService } from './sessions.service';

// the people in the tests. each id plays one role.
const LEADER_ID = 1;
const MEMBER_ID = 3;
const STRANGER_ID = 9;
// the ids of the people who are active members in the fake database.
const ACTIVE_MEMBERS = [LEADER_ID, MEMBER_ID];

// the group in the tests: open and led by LEADER_ID.
const GROUP = { id: 12, title: 'Graph Theory Prep', leaderId: LEADER_ID, status: GroupStatus.active };

// the session id in the tests.
const SESSION_ID = 40;

// one hour in milliseconds, for the times below.
const HOUR_MS = 60 * 60 * 1000;

// a date a number of hours from now. a negative number gives a date in the past.
function hoursFromNow(hours: number): Date {
  return new Date(Date.now() + hours * HOUR_MS);
}

// one fixed time for created_at and updated_at, so the replies are easy to compare.
const CREATED_AT = new Date('2026-12-01T10:00:00.000Z');

// builds one session row as the database would give it. each test changes only what it needs.
function sessionRow(overrides: Record<string, unknown> = {}) {
  return {
    id: SESSION_ID,
    groupId: GROUP.id,
    title: 'Linked list practice',
    topic: null,
    description: null,
    scheduledAt: hoursFromNow(48),
    durationMinutes: 90,
    mode: Mode.online,
    location: null,
    meetingLink: 'https://meet.example.com/abc',
    status: SessionStatus.scheduled,
    cancelReason: null,
    createdAt: CREATED_AT,
    updatedAt: CREATED_AT,
    ...overrides,
  };
}

// a correct create body for an online session two days from now.
function createBody(overrides: Partial<CreateSessionDto> = {}): CreateSessionDto {
  return {
    title: 'Linked list practice',
    scheduledAt: hoursFromNow(48).toISOString(),
    durationMinutes: 90,
    mode: Mode.online,
    meetingLink: 'https://meet.example.com/abc',
    ...overrides,
  };
}

// builds a fake prisma error with a given code, like "P2002".
function prismaError(code: string): Error {
  const error = new Error('fake prisma error');
  error.name = 'PrismaClientKnownRequestError';
  return Object.assign(error, { code });
}

// checks that a promise fails with the given kind of error and the given message.
async function expectHttpError(
  promise: Promise<unknown>,
  type: new (...args: never[]) => Error,
  message: string,
): Promise<void> {
  await expect(promise).rejects.toThrow(type);
  await expect(promise).rejects.toThrow(message);
}

// "describe" groups the tests for one thing. here: the sessions service.
describe('SessionsService', () => {
  // every fake function, each kept in its own variable (lint rule "unbound-method").
  let groupFindFirst: jest.Mock;
  let memberFindFirst: jest.Mock;
  let memberFindMany: jest.Mock;
  let sessionFindUnique: jest.Mock;
  let sessionFindMany: jest.Mock;
  let sessionCreate: jest.Mock;
  let sessionUpdate: jest.Mock;
  let attendanceFindMany: jest.Mock;
  let attendanceUpsert: jest.Mock;
  let attendanceDeleteMany: jest.Mock;
  let attendanceCount: jest.Mock;
  let queryRaw: jest.Mock;
  let transaction: jest.Mock;
  let createMany: jest.Mock;
  // the fake database. it also acts as the transaction client.
  let db: Record<string, unknown>;
  // the service under test.
  let service: SessionsService;

  // "beforeEach" runs before every test, so each test starts with a fresh, happy-path fake database.
  beforeEach(() => {
    groupFindFirst = jest.fn().mockResolvedValue(GROUP);
    // only the people in ACTIVE_MEMBERS have an active row. everyone else is outside the group.
    memberFindFirst = jest
      .fn()
      .mockImplementation(({ where }: { where: { userId: number } }) =>
        Promise.resolve(ACTIVE_MEMBERS.includes(where.userId) ? { id: 100 + where.userId } : null),
      );
    memberFindMany = jest.fn().mockResolvedValue([]);
    sessionFindUnique = jest.fn().mockResolvedValue(sessionRow());
    sessionFindMany = jest.fn().mockResolvedValue([]);
    sessionCreate = jest.fn().mockResolvedValue({ id: SESSION_ID, title: 'Linked list practice' });
    sessionUpdate = jest.fn().mockResolvedValue({});
    attendanceFindMany = jest.fn().mockResolvedValue([]);
    attendanceUpsert = jest.fn().mockResolvedValue({});
    attendanceDeleteMany = jest.fn().mockResolvedValue({ count: 1 });
    attendanceCount = jest.fn().mockResolvedValue(1);
    queryRaw = jest.fn();
    createMany = jest.fn().mockResolvedValue(1);

    db = {
      group: { findFirst: groupFindFirst },
      groupMember: { findFirst: memberFindFirst, findMany: memberFindMany },
      studySession: {
        findUnique: sessionFindUnique,
        findMany: sessionFindMany,
        create: sessionCreate,
        update: sessionUpdate,
      },
      sessionAttendance: {
        findMany: attendanceFindMany,
        upsert: attendanceUpsert,
        deleteMany: attendanceDeleteMany,
        count: attendanceCount,
      },
      $queryRaw: queryRaw,
    };
    // the fake transaction simply runs the work with the fake database, the way prisma runs it with "tx".
    transaction = jest.fn((work: (tx: unknown) => Promise<unknown>) => work(db));
    db.$transaction = transaction;

    service = new SessionsService(
      db as unknown as PrismaService,
      { createMany } as unknown as NotificationsService,
    );
  });

  describe('createSession', () => {
    // the happy path: the session is saved in a serializable transaction, and the other members are told.
    it('saves the session and tells every other active member, inside one transaction', async () => {
      memberFindMany.mockResolvedValue([{ userId: MEMBER_ID }]);
      const body = createBody();

      const result = await service.createSession(GROUP.id, LEADER_ID, body);

      expect(result).toMatchObject({ id: SESSION_ID, groupId: GROUP.id, groupTitle: GROUP.title, attendees: [] });
      expect(transaction).toHaveBeenCalledWith(expect.any(Function), {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      });
      // safety: created_by is the logged-in leader, and the start is a real date.
      expect(sessionCreate).toHaveBeenCalledWith({
        data: {
          groupId: GROUP.id,
          createdBy: LEADER_ID,
          title: body.title,
          topic: null,
          description: null,
          scheduledAt: new Date(body.scheduledAt),
          durationMinutes: 90,
          mode: Mode.online,
          location: null,
          meetingLink: body.meetingLink,
        },
        select: { id: true, title: true },
      });
      // the leader is left out, and suspended or deleted accounts are skipped.
      expect(memberFindMany).toHaveBeenCalledWith({
        where: {
          groupId: GROUP.id,
          status: GroupMemberStatus.active,
          userId: { not: LEADER_ID },
          user: { status: UserStatus.active, deletedAt: null },
        },
        select: { userId: true },
      });
      // the notification has the four payload keys and is saved with the same transaction client.
      expect(createMany).toHaveBeenCalledWith(
        [
          {
            userId: MEMBER_ID,
            type: 'session_created',
            payload: {
              group_id: GROUP.id,
              group_title: GROUP.title,
              message: 'New session in Graph Theory Prep: Linked list practice',
              related_id: SESSION_ID,
            },
          },
        ],
        db,
      );
    });

    // a member gets 403, a stranger gets the group's 404, and nothing is saved.
    it('gives 403 to a member who is not the leader and 404 to a stranger', async () => {
      await expectHttpError(service.createSession(GROUP.id, MEMBER_ID, createBody()), ForbiddenException, LEADER_ONLY_MESSAGE);
      await expectHttpError(
        service.createSession(GROUP.id, STRANGER_ID, createBody()),
        NotFoundException,
        GROUP_NOT_FOUND_MESSAGE,
      );
      expect(sessionCreate).not.toHaveBeenCalled();
      expect(createMany).not.toHaveBeenCalled();
    });

    // an unknown, removed, or deleted group gives 404.
    it('gives 404 when the group does not exist', async () => {
      groupFindFirst.mockResolvedValue(null);

      await expectHttpError(
        service.createSession(GROUP.id, LEADER_ID, createBody()),
        NotFoundException,
        GROUP_NOT_FOUND_MESSAGE,
      );
      expect(groupFindFirst).toHaveBeenCalledWith({
        where: { id: GROUP.id, deletedAt: null, status: { not: GroupStatus.removed } },
        select: { id: true, title: true, leaderId: true, status: true },
      });
    });

    // archived and closed groups both refuse new sessions, each with its own message.
    it('gives 409 in an archived group and in a closed group', async () => {
      groupFindFirst.mockResolvedValue({ ...GROUP, status: GroupStatus.archived });
      await expectHttpError(
        service.createSession(GROUP.id, LEADER_ID, createBody()),
        ConflictException,
        SESSION_GROUP_ARCHIVED_MESSAGE,
      );
      expect(sessionCreate).not.toHaveBeenCalled();

      groupFindFirst.mockResolvedValue({ ...GROUP, status: GroupStatus.closed });
      await expectHttpError(
        service.createSession(GROUP.id, LEADER_ID, createBody()),
        ConflictException,
        SESSION_GROUP_CLOSED_MESSAGE,
      );
      expect(sessionCreate).not.toHaveBeenCalled();
    });

    // the start must be in the future and within one year. the check runs before any database work.
    it('refuses a start in the past and a start more than one year ahead', async () => {
      await expectHttpError(
        service.createSession(GROUP.id, LEADER_ID, createBody({ scheduledAt: hoursFromNow(-1).toISOString() })),
        BadRequestException,
        SESSION_START_IN_PAST_MESSAGE,
      );
      await expectHttpError(
        service.createSession(GROUP.id, LEADER_ID, createBody({ scheduledAt: hoursFromNow(24 * 400).toISOString() })),
        BadRequestException,
        SESSION_START_TOO_FAR_MESSAGE,
      );
      expect(transaction).not.toHaveBeenCalled();
    });

    // the place and link rule (decision 5), checked before any database work.
    it('refuses a place and link that do not match the mode', async () => {
      const cases: [Partial<CreateSessionDto>, string][] = [
        [{ meetingLink: null }, SESSION_LINK_REQUIRED_MESSAGE],
        [{ location: 'Library room 2' }, SESSION_LOCATION_NOT_ALLOWED_MESSAGE],
        [{ mode: Mode.in_person, meetingLink: null }, SESSION_LOCATION_REQUIRED_MESSAGE],
        [{ mode: Mode.in_person, location: 'Library room 2' }, SESSION_LINK_NOT_ALLOWED_MESSAGE],
      ];
      for (const [overrides, message] of cases) {
        await expectHttpError(
          service.createSession(GROUP.id, LEADER_ID, createBody(overrides)),
          BadRequestException,
          message,
        );
      }
      expect(transaction).not.toHaveBeenCalled();
    });

    // a group where the leader is alone still works. the notification service gets an empty list.
    it('passes an empty list when nobody else is in the group', async () => {
      await service.createSession(GROUP.id, LEADER_ID, createBody());

      expect(createMany).toHaveBeenCalledWith([], db);
    });
  });

  describe('getSession', () => {
    // an active member sees the session, the "who is attending" list, and their own flag.
    it('gives an active member the session with the attending list', async () => {
      attendanceFindMany.mockResolvedValue([
        { userId: MEMBER_ID, attended: null, user: { name: 'Rafi' } },
        { userId: LEADER_ID, attended: null, user: { name: 'Nadia' } },
      ]);

      const result = await service.getSession(SESSION_ID, MEMBER_ID);

      expect(result).toMatchObject({
        id: SESSION_ID,
        groupTitle: GROUP.title,
        attendingCount: 2,
        iAmAttending: true,
        attendees: [
          { userId: MEMBER_ID, name: 'Rafi', attended: null },
          { userId: LEADER_ID, name: 'Nadia', attended: null },
        ],
      });
      // the end time is the start plus 90 minutes.
      expect(result.endsAt.getTime() - result.scheduledAt.getTime()).toBe(90 * 60 * 1000);
      // safety: only current active members with an active account are counted.
      expect(attendanceFindMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            sessionId: SESSION_ID,
            user: {
              status: UserStatus.active,
              deletedAt: null,
              memberships: { some: { groupId: GROUP.id, status: GroupMemberStatus.active } },
            },
          },
        }),
      );
    });

    // safety: a stranger (including a removed member), an unknown session, and a removed group all give the same 404.
    it('gives the same 404 to a stranger, for an unknown session, and for a removed group', async () => {
      await expectHttpError(service.getSession(SESSION_ID, STRANGER_ID), NotFoundException, SESSION_NOT_FOUND_MESSAGE);

      sessionFindUnique.mockResolvedValueOnce(null);
      await expectHttpError(service.getSession(SESSION_ID, MEMBER_ID), NotFoundException, SESSION_NOT_FOUND_MESSAGE);

      groupFindFirst.mockResolvedValue(null);
      await expectHttpError(service.getSession(SESSION_ID, MEMBER_ID), NotFoundException, SESSION_NOT_FOUND_MESSAGE);
      expect(attendanceFindMany).not.toHaveBeenCalled();
    });
  });

  describe('updateSession', () => {
    // an empty body changes nothing, so it is refused before any database work.
    it('gives 400 for an empty body', async () => {
      await expectHttpError(service.updateSession(SESSION_ID, LEADER_ID, {}), BadRequestException, NOTHING_TO_UPDATE_MESSAGE);
      expect(transaction).not.toHaveBeenCalled();
    });

    // the leader changes one field. the other fields stay undefined, so prisma leaves them alone.
    it('lets the leader change one field', async () => {
      await service.updateSession(SESSION_ID, LEADER_ID, { title: 'Trees practice' });

      expect(sessionUpdate).toHaveBeenCalledWith({
        where: { id: SESSION_ID },
        data: {
          title: 'Trees practice',
          topic: undefined,
          description: undefined,
          scheduledAt: undefined,
          durationMinutes: undefined,
          mode: undefined,
          location: undefined,
          meetingLink: undefined,
        },
      });
    });

    // a member gets 403, and a stranger gets 404.
    it('gives 403 to a member and 404 to a stranger', async () => {
      await expectHttpError(service.updateSession(SESSION_ID, MEMBER_ID, { title: 'X title' }), ForbiddenException, LEADER_ONLY_MESSAGE);
      await expectHttpError(
        service.updateSession(SESSION_ID, STRANGER_ID, { title: 'X title' }),
        NotFoundException,
        SESSION_NOT_FOUND_MESSAGE,
      );
      expect(sessionUpdate).not.toHaveBeenCalled();
    });

    // a completed or cancelled session is final (decision 7).
    it('gives 409 for a completed or cancelled session', async () => {
      for (const status of [SessionStatus.completed, SessionStatus.cancelled]) {
        sessionFindUnique.mockResolvedValueOnce(sessionRow({ status }));
        await expectHttpError(
          service.updateSession(SESSION_ID, LEADER_ID, { title: 'X title' }),
          ConflictException,
          SESSION_NOT_SCHEDULED_MESSAGE,
        );
      }
      expect(sessionUpdate).not.toHaveBeenCalled();
    });

    // an archived group refuses the edit.
    it('gives 409 in an archived group', async () => {
      groupFindFirst.mockResolvedValue({ ...GROUP, status: GroupStatus.archived });

      await expectHttpError(
        service.updateSession(SESSION_ID, LEADER_ID, { title: 'X title' }),
        ConflictException,
        SESSION_GROUP_ARCHIVED_MESSAGE,
      );
    });

    // moving an online session to a room needs a place, and the old link must be cleared.
    it('checks the place rule against the new mode and the old values', async () => {
      await expectHttpError(
        service.updateSession(SESSION_ID, LEADER_ID, { mode: Mode.in_person }),
        BadRequestException,
        SESSION_LOCATION_REQUIRED_MESSAGE,
      );
      await expectHttpError(
        service.updateSession(SESSION_ID, LEADER_ID, { mode: Mode.in_person, location: 'Library room 2' }),
        BadRequestException,
        SESSION_LINK_NOT_ALLOWED_MESSAGE,
      );
      await expect(
        service.updateSession(SESSION_ID, LEADER_ID, {
          mode: Mode.in_person,
          location: 'Library room 2',
          meetingLink: null,
        }),
      ).resolves.toMatchObject({ id: SESSION_ID });
    });

    // safety: a session that has ended cannot be edited, not even by moving it to a new time.
    it('gives 409 after the end time and saves nothing', async () => {
      // it started 3 hours ago and lasted 90 minutes, so it is over.
      sessionFindUnique.mockResolvedValue(sessionRow({ scheduledAt: hoursFromNow(-3) }));

      await expectHttpError(
        service.updateSession(SESSION_ID, LEADER_ID, { title: 'X title' }),
        ConflictException,
        SESSION_ENDED_EDIT_MESSAGE,
      );
      await expectHttpError(
        service.updateSession(SESSION_ID, LEADER_ID, { scheduledAt: hoursFromNow(24).toISOString() }),
        ConflictException,
        SESSION_ENDED_EDIT_MESSAGE,
      );
      expect(sessionUpdate).not.toHaveBeenCalled();
    });

    // a session that is running right now has not ended, so it may still be edited.
    it('lets the leader edit a session that is still running', async () => {
      sessionFindUnique.mockResolvedValue(sessionRow({ scheduledAt: hoursFromNow(-1) }));

      await service.updateSession(SESSION_ID, LEADER_ID, { title: 'Trees practice' });

      expect(sessionUpdate).toHaveBeenCalledTimes(1);
    });

    // a closed group may fix a running session's details, but may not move it to a new time.
    it('refuses a new start time in a closed group', async () => {
      groupFindFirst.mockResolvedValue({ ...GROUP, status: GroupStatus.closed });

      await expectHttpError(
        service.updateSession(SESSION_ID, LEADER_ID, { scheduledAt: hoursFromNow(72).toISOString() }),
        ConflictException,
        SESSION_GROUP_CLOSED_MESSAGE,
      );
      expect(sessionUpdate).not.toHaveBeenCalled();
    });

    // a new start must be in the future. the same start sent again is not checked, even after the session began.
    it('checks the start only when it really changes', async () => {
      const started = hoursFromNow(-1);
      sessionFindUnique.mockResolvedValue(sessionRow({ scheduledAt: started }));

      await expect(
        service.updateSession(SESSION_ID, LEADER_ID, { scheduledAt: started.toISOString(), title: 'Same time' }),
      ).resolves.toMatchObject({ id: SESSION_ID });

      await expectHttpError(
        service.updateSession(SESSION_ID, LEADER_ID, { scheduledAt: hoursFromNow(-2).toISOString() }),
        BadRequestException,
        SESSION_START_IN_PAST_MESSAGE,
      );
    });
  });

  describe('cancelSession', () => {
    // the leader cancels with a reason, and every other active member is told.
    it('cancels the session with the reason and tells the members', async () => {
      memberFindMany.mockResolvedValue([{ userId: MEMBER_ID }]);

      await service.cancelSession(SESSION_ID, LEADER_ID, { cancelReason: 'The exam moved' });

      expect(sessionUpdate).toHaveBeenCalledWith({
        where: { id: SESSION_ID },
        data: { status: SessionStatus.cancelled, cancelReason: 'The exam moved' },
      });
      expect(createMany).toHaveBeenCalledWith(
        [
          {
            userId: MEMBER_ID,
            type: 'session_cancelled',
            payload: {
              group_id: GROUP.id,
              group_title: GROUP.title,
              message: 'A session in Graph Theory Prep was cancelled: Linked list practice',
              related_id: SESSION_ID,
            },
          },
        ],
        db,
      );
    });

    // a missing reason is saved as null.
    it('saves a missing reason as null', async () => {
      await service.cancelSession(SESSION_ID, LEADER_ID, {});

      expect(sessionUpdate).toHaveBeenCalledWith({
        where: { id: SESSION_ID },
        data: { status: SessionStatus.cancelled, cancelReason: null },
      });
    });

    // a cancelled session cannot be cancelled again, and nobody is told twice.
    it('gives 409 for a session that is already cancelled', async () => {
      sessionFindUnique.mockResolvedValue(sessionRow({ status: SessionStatus.cancelled }));

      await expectHttpError(service.cancelSession(SESSION_ID, LEADER_ID, {}), ConflictException, SESSION_NOT_SCHEDULED_MESSAGE);
      expect(createMany).not.toHaveBeenCalled();
    });

    // a member gets 403.
    it('gives 403 to a member who is not the leader', async () => {
      await expectHttpError(service.cancelSession(SESSION_ID, MEMBER_ID, {}), ForbiddenException, LEADER_ONLY_MESSAGE);
    });
  });

  describe('completeSession', () => {
    // a session that has not started cannot be completed (decision 8).
    it('gives 409 before the start time', async () => {
      await expectHttpError(service.completeSession(SESSION_ID, LEADER_ID), ConflictException, SESSION_NOT_STARTED_MESSAGE);
      expect(sessionUpdate).not.toHaveBeenCalled();
    });

    // after the start, the leader can mark it as completed.
    it('marks a started session as completed', async () => {
      sessionFindUnique.mockResolvedValue(sessionRow({ scheduledAt: hoursFromNow(-1) }));

      await service.completeSession(SESSION_ID, LEADER_ID);

      expect(sessionUpdate).toHaveBeenCalledWith({
        where: { id: SESSION_ID },
        data: { status: SessionStatus.completed },
      });
    });

    // a member gets 403, and a completed session cannot be completed twice.
    it('gives 403 to a member and 409 for a completed session', async () => {
      sessionFindUnique.mockResolvedValue(sessionRow({ scheduledAt: hoursFromNow(-1) }));
      await expectHttpError(service.completeSession(SESSION_ID, MEMBER_ID), ForbiddenException, LEADER_ONLY_MESSAGE);

      sessionFindUnique.mockResolvedValue(sessionRow({ scheduledAt: hoursFromNow(-1), status: SessionStatus.completed }));
      await expectHttpError(service.completeSession(SESSION_ID, LEADER_ID), ConflictException, SESSION_NOT_SCHEDULED_MESSAGE);
    });
  });

  describe('attend and unattend', () => {
    // pressing "I will attend" creates the row once, and the reply has a fresh count.
    it('saves the reply and gives back the count', async () => {
      const result = await service.attend(SESSION_ID, MEMBER_ID);

      expect(result).toEqual({ sessionId: SESSION_ID, iAmAttending: true, attendingCount: 1 });
      expect(attendanceUpsert).toHaveBeenCalledWith({
        where: { sessionId_userId: { sessionId: SESSION_ID, userId: MEMBER_ID } },
        create: { sessionId: SESSION_ID, userId: MEMBER_ID },
        update: {},
      });
    });

    // two clicks at the same moment: the unique rule (P2002) means the row exists, so it is not an error.
    it('treats a P2002 from a double click as success', async () => {
      attendanceUpsert.mockRejectedValue(prismaError('P2002'));

      await expect(service.attend(SESSION_ID, MEMBER_ID)).resolves.toMatchObject({ iAmAttending: true });
    });

    // any other database error is not hidden.
    it('passes any other error on unchanged', async () => {
      const other = prismaError('P2003');
      attendanceUpsert.mockRejectedValue(other);

      await expect(service.attend(SESSION_ID, MEMBER_ID)).rejects.toBe(other);
    });

    // taking it back deletes the row, and doing it twice is fine.
    it('deletes the reply when it is taken back', async () => {
      attendanceCount.mockResolvedValue(0);

      const result = await service.unattend(SESSION_ID, MEMBER_ID);

      expect(result).toEqual({ sessionId: SESSION_ID, iAmAttending: false, attendingCount: 0 });
      expect(attendanceDeleteMany).toHaveBeenCalledWith({ where: { sessionId: SESSION_ID, userId: MEMBER_ID } });
    });

    // replies close at the start time, and only a scheduled session takes replies (decision 9).
    it('gives 409 after the start, for a cancelled session, and in an archived group', async () => {
      sessionFindUnique.mockResolvedValueOnce(sessionRow({ scheduledAt: hoursFromNow(-1) }));
      await expectHttpError(service.attend(SESSION_ID, MEMBER_ID), ConflictException, SESSION_ATTEND_CLOSED_MESSAGE);

      sessionFindUnique.mockResolvedValueOnce(sessionRow({ status: SessionStatus.cancelled }));
      await expectHttpError(service.unattend(SESSION_ID, MEMBER_ID), ConflictException, SESSION_NOT_SCHEDULED_MESSAGE);

      groupFindFirst.mockResolvedValueOnce({ ...GROUP, status: GroupStatus.archived });
      await expectHttpError(service.attend(SESSION_ID, MEMBER_ID), ConflictException, SESSION_GROUP_ARCHIVED_MESSAGE);

      expect(attendanceUpsert).not.toHaveBeenCalled();
      expect(attendanceDeleteMany).not.toHaveBeenCalled();
    });

    // safety: a stranger, including a removed member, gets the session's 404.
    it('gives 404 to a stranger', async () => {
      await expectHttpError(service.attend(SESSION_ID, STRANGER_ID), NotFoundException, SESSION_NOT_FOUND_MESSAGE);
      await expectHttpError(service.unattend(SESSION_ID, STRANGER_ID), NotFoundException, SESSION_NOT_FOUND_MESSAGE);
    });
  });

  describe('markAttendance', () => {
    // a completed session, so the marks are allowed.
    beforeEach(() => {
      sessionFindUnique.mockResolvedValue(
        sessionRow({ scheduledAt: hoursFromNow(-3), status: SessionStatus.completed }),
      );
    });

    // the happy path: one upsert per person, inside the transaction.
    it('saves one mark per person', async () => {
      memberFindMany.mockResolvedValue([{ userId: LEADER_ID }, { userId: MEMBER_ID }]);

      await service.markAttendance(SESSION_ID, LEADER_ID, {
        records: [
          { userId: MEMBER_ID, attended: true },
          { userId: LEADER_ID, attended: false },
        ],
      });

      expect(attendanceUpsert).toHaveBeenCalledTimes(2);
      expect(attendanceUpsert).toHaveBeenCalledWith({
        where: { sessionId_userId: { sessionId: SESSION_ID, userId: MEMBER_ID } },
        create: { sessionId: SESSION_ID, userId: MEMBER_ID, attended: true },
        update: { attended: true },
      });
    });

    // a person who left but pressed "I will attend" earlier may still be marked.
    it('allows a person who has a reply row but is no longer a member', async () => {
      memberFindMany.mockResolvedValue([]);
      attendanceFindMany.mockResolvedValueOnce([{ userId: STRANGER_ID }]);

      await service.markAttendance(SESSION_ID, LEADER_ID, { records: [{ userId: STRANGER_ID, attended: true }] });

      expect(attendanceUpsert).toHaveBeenCalledTimes(1);
    });

    // safety: a stranger with no reply row cannot be added to the attendance.
    it('gives 400 for a person who is not a member and never replied', async () => {
      memberFindMany.mockResolvedValue([{ userId: MEMBER_ID }]);

      await expectHttpError(
        service.markAttendance(SESSION_ID, LEADER_ID, {
          records: [
            { userId: MEMBER_ID, attended: true },
            { userId: STRANGER_ID, attended: true },
          ],
        }),
        BadRequestException,
        ATTENDANCE_PERSON_NOT_ALLOWED_MESSAGE,
      );
      expect(attendanceUpsert).not.toHaveBeenCalled();
    });

    // the same person twice is refused before any database work.
    it('gives 400 for the same person twice', async () => {
      await expectHttpError(
        service.markAttendance(SESSION_ID, LEADER_ID, {
          records: [
            { userId: MEMBER_ID, attended: true },
            { userId: MEMBER_ID, attended: false },
          ],
        }),
        BadRequestException,
        ATTENDANCE_DUPLICATE_MESSAGE,
      );
      expect(transaction).not.toHaveBeenCalled();
    });

    // marks are allowed only after "Mark as completed".
    it('gives 409 before the session is completed', async () => {
      sessionFindUnique.mockResolvedValue(sessionRow());

      await expectHttpError(
        service.markAttendance(SESSION_ID, LEADER_ID, { records: [{ userId: MEMBER_ID, attended: true }] }),
        ConflictException,
        SESSION_NOT_COMPLETED_MESSAGE,
      );
    });

    // a member gets 403.
    it('gives 403 to a member who is not the leader', async () => {
      await expectHttpError(
        service.markAttendance(SESSION_ID, MEMBER_ID, { records: [{ userId: MEMBER_ID, attended: true }] }),
        ForbiddenException,
        LEADER_ONLY_MESSAGE,
      );
    });
  });

  describe('listGroupSessions', () => {
    // the raw query gives the total and the ids in order. the rows come back in any order and are sorted to match.
    // only replies from current active members are counted.
    it('gives one page in the order of the ids, counting only active members', async () => {
      queryRaw.mockResolvedValueOnce([{ total: 2 }]).mockResolvedValueOnce([{ id: 41 }, { id: SESSION_ID }]);
      sessionFindMany.mockResolvedValue([
        { ...sessionRow(), group: { title: GROUP.title } },
        { ...sessionRow({ id: 41, scheduledAt: hoursFromNow(2) }), group: { title: GROUP.title } },
      ]);
      attendanceFindMany.mockResolvedValue([
        { sessionId: SESSION_ID, userId: MEMBER_ID },
        // this person left the group, so the reply is not counted.
        { sessionId: SESSION_ID, userId: STRANGER_ID },
        { sessionId: 41, userId: LEADER_ID },
      ]);
      memberFindMany.mockResolvedValue([
        { groupId: GROUP.id, userId: LEADER_ID },
        { groupId: GROUP.id, userId: MEMBER_ID },
      ]);

      const result = await service.listGroupSessions(GROUP.id, MEMBER_ID, {});

      expect(result.items.map((item) => item.id)).toEqual([41, SESSION_ID]);
      expect(result.items[0]).toMatchObject({ attendingCount: 1, iAmAttending: false, groupTitle: GROUP.title });
      expect(result.items[1]).toMatchObject({ attendingCount: 1, iAmAttending: true });
      expect(result.meta).toEqual({ page: 1, limit: 10, total: 2, totalPages: 1 });
      // safety: no group link field leaks into the reply shape.
      expect(Object.keys(result.items[0])).not.toContain('group');
    });

    // an empty page needs no more database reads.
    it('gives an empty page with no more reads', async () => {
      queryRaw.mockResolvedValueOnce([{ total: 0 }]).mockResolvedValueOnce([]);

      const result = await service.listGroupSessions(GROUP.id, MEMBER_ID, { when: 'past' });

      expect(result.items).toEqual([]);
      expect(result.meta.total).toBe(0);
      expect(sessionFindMany).not.toHaveBeenCalled();
    });

    // safety: a stranger, including a removed member, gets the group's 404, and no query runs.
    it('gives 404 to a stranger and for a removed group', async () => {
      await expectHttpError(service.listGroupSessions(GROUP.id, STRANGER_ID, {}), NotFoundException, GROUP_NOT_FOUND_MESSAGE);

      groupFindFirst.mockResolvedValue(null);
      await expectHttpError(service.listGroupSessions(GROUP.id, MEMBER_ID, {}), NotFoundException, GROUP_NOT_FOUND_MESSAGE);
      expect(queryRaw).not.toHaveBeenCalled();
    });
  });

  describe('listMyUpcomingSessions', () => {
    // the dashboard list uses the same paging and reply shape as the group list.
    it('gives one page of the sessions of the logged-in person', async () => {
      queryRaw.mockResolvedValueOnce([{ total: 1 }]).mockResolvedValueOnce([{ id: SESSION_ID }]);
      sessionFindMany.mockResolvedValue([{ ...sessionRow(), group: { title: GROUP.title } }]);

      const result = await service.listMyUpcomingSessions(MEMBER_ID, { page: '1', limit: '5' });

      expect(result.items.map((item) => item.id)).toEqual([SESSION_ID]);
      expect(result.meta).toEqual({ page: 1, limit: 5, total: 1, totalPages: 1 });
      expect(queryRaw).toHaveBeenCalledTimes(2);
    });
  });
});
