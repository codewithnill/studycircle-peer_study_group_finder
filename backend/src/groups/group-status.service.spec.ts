// imports: the three nestjs errors the service throws, so the tests can check the kind of error.
import { ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
// import: the fixed words from the schema, so the tests never type a status by hand.
import { GroupStatus, JoinRequestStatus, SessionStatus } from '../generated/prisma/client';
// import: the fixed notification words.
import { NOTIFICATION_TYPES } from '../common/constants/notification-types';
// import type: the shapes of the real services. only the types are borrowed, small fakes stand in for them.
import type { NotificationsService } from '../notifications/notifications.service';
import type { PrismaService } from '../prisma/prisma.service';
import type { GroupsService } from './groups.service';
// import: the messages the tests check.
import {
  GROUP_ALREADY_ARCHIVED_MESSAGE,
  GROUP_ARCHIVED_REVIEW_NOTE,
  GROUP_CLOSED_REVIEW_NOTE,
  GROUP_NOT_CLOSED_MESSAGE,
  GROUP_NOT_FOUND_MESSAGE,
  GROUP_NOT_OPEN_FOR_CLOSING_MESSAGE,
  LEADER_ONLY_MESSAGE,
} from './groups.constants';
// import: the service under test.
import { GroupStatusService } from './group-status.service';
// import: the real leadership rules, so the rejection of waiting requests is tested too.
import { LeadershipService } from './leadership.service';

// the people in the tests. each id plays one role.
const LEADER_ID = 1;
const MEMBER_ID = 3;
const STRANGER_ID = 9;
// the group and the waiting student.
const GROUP_ID = 12;
const STUDENT_ID = 7;

// builds the service with a fake database. the group starts with the given status.
function makeService(status: GroupStatus) {
  const groupUpdate = jest.fn().mockResolvedValue({});
  const requestUpdateMany = jest.fn().mockResolvedValue({ count: 1 });
  const sessionUpdateMany = jest.fn().mockResolvedValue({ count: 1 });
  const create = jest.fn().mockResolvedValue(undefined);
  const createMany = jest.fn().mockResolvedValue(1);
  const getGroup = jest.fn().mockResolvedValue({ id: GROUP_ID });

  // the fake database. it also acts as the transaction client.
  const db = {
    // the row lock is raw sql. the fake only needs to accept it.
    $queryRaw: jest.fn().mockResolvedValue([]),
    $transaction: (work: (tx: unknown) => Promise<unknown>): Promise<unknown> => work(db),
    group: {
      findFirst: jest.fn().mockResolvedValue({ id: GROUP_ID, title: 'Graph Prep', leaderId: LEADER_ID, status }),
      update: groupUpdate,
    },
    groupMember: {
      // only the leader and MEMBER_ID are active members.
      findFirst: jest.fn(({ where }: { where: { userId: number } }) =>
        Promise.resolve(where.userId === STRANGER_ID ? null : { id: 100 }),
      ),
      findMany: jest.fn().mockResolvedValue([{ userId: MEMBER_ID }]),
    },
    joinRequest: {
      findMany: jest.fn().mockResolvedValue([{ id: 40, userId: STUDENT_ID }]),
      updateMany: requestUpdateMany,
    },
    studySession: { updateMany: sessionUpdateMany },
  };

  const notifications = { create, createMany } as unknown as NotificationsService;
  const service = new GroupStatusService(
    db as unknown as PrismaService,
    notifications,
    new LeadershipService(notifications),
    { getGroup } as unknown as GroupsService,
  );
  return { service, groupUpdate, requestUpdateMany, sessionUpdateMany, create, createMany };
}

describe('GroupStatusService', () => {
  // close and archive change the status, end what was waiting, and tell the members.
  it.each([
    ['closeGroup', GroupStatus.closed, GROUP_CLOSED_REVIEW_NOTE],
    ['archiveGroup', GroupStatus.archived, GROUP_ARCHIVED_REVIEW_NOTE],
  ] as const)('%s ends waiting requests and unstarted sessions, and tells the members', async (action, to, reason) => {
    const fake = makeService(GroupStatus.active);

    await fake.service[action](GROUP_ID, LEADER_ID);

    expect(fake.groupUpdate).toHaveBeenCalledWith({ where: { id: GROUP_ID }, data: { status: to } });
    expect(fake.requestUpdateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: JoinRequestStatus.rejected, reviewNote: reason }),
      }),
    );
    expect(fake.sessionUpdateMany).toHaveBeenCalledWith({
      where: { groupId: GROUP_ID, status: SessionStatus.scheduled, scheduledAt: { gt: expect.any(Date) } },
      data: { status: SessionStatus.cancelled, cancelReason: reason },
    });
    // the waiting student gets the usual "rejected" notification.
    expect(fake.create).toHaveBeenCalledWith(
      expect.objectContaining({ userId: STUDENT_ID, type: NOTIFICATION_TYPES.JOIN_REQUEST_REJECTED }),
      expect.anything(),
    );
    expect(fake.createMany).toHaveBeenCalledWith(
      [expect.objectContaining({ userId: MEMBER_ID, type: NOTIFICATION_TYPES.GROUP_STATUS_CHANGED })],
      expect.anything(),
    );
  });

  // reopening only changes the status and tells the members.
  it('reopens a closed group without touching requests or sessions', async () => {
    const fake = makeService(GroupStatus.closed);

    await fake.service.reopenGroup(GROUP_ID, LEADER_ID);

    expect(fake.groupUpdate).toHaveBeenCalledWith({ where: { id: GROUP_ID }, data: { status: GroupStatus.active } });
    expect(fake.requestUpdateMany).not.toHaveBeenCalled();
    expect(fake.sessionUpdateMany).not.toHaveBeenCalled();
    expect(fake.createMany).toHaveBeenCalledTimes(1);
  });

  // a closed group may still be archived.
  it('archives a closed group', async () => {
    const fake = makeService(GroupStatus.closed);

    await fake.service.archiveGroup(GROUP_ID, LEADER_ID);

    expect(fake.groupUpdate).toHaveBeenCalledTimes(1);
  });

  // every move that is not allowed gives 409 and saves nothing.
  it.each([
    ['closeGroup', GroupStatus.closed, GROUP_NOT_OPEN_FOR_CLOSING_MESSAGE],
    ['closeGroup', GroupStatus.archived, GROUP_NOT_OPEN_FOR_CLOSING_MESSAGE],
    ['archiveGroup', GroupStatus.archived, GROUP_ALREADY_ARCHIVED_MESSAGE],
    ['reopenGroup', GroupStatus.active, GROUP_NOT_CLOSED_MESSAGE],
    ['reopenGroup', GroupStatus.archived, GROUP_NOT_CLOSED_MESSAGE],
  ] as const)('%s refuses a %s group', async (action, status, message) => {
    const fake = makeService(status);

    const result = fake.service[action](GROUP_ID, LEADER_ID);

    await expect(result).rejects.toThrow(ConflictException);
    await expect(result).rejects.toThrow(message);
    expect(fake.groupUpdate).not.toHaveBeenCalled();
    expect(fake.createMany).not.toHaveBeenCalled();
  });

  // safety: only the leader may change the status.
  it('gives a member 403 and a stranger 404', async () => {
    const fake = makeService(GroupStatus.active);

    const member = fake.service.closeGroup(GROUP_ID, MEMBER_ID);
    await expect(member).rejects.toThrow(ForbiddenException);
    await expect(member).rejects.toThrow(LEADER_ONLY_MESSAGE);

    const stranger = fake.service.archiveGroup(GROUP_ID, STRANGER_ID);
    await expect(stranger).rejects.toThrow(NotFoundException);
    await expect(stranger).rejects.toThrow(GROUP_NOT_FOUND_MESSAGE);

    expect(fake.groupUpdate).not.toHaveBeenCalled();
  });
});
