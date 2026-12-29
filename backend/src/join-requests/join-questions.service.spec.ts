// imports the errors the service throws.
import { ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
// imports the fixed words from the schema.
import { GroupStatus } from '../generated/prisma/client';
// imports the type of the database service. a small fake stands in for it.
import type { PrismaService } from '../prisma/prisma.service';
// imports the messages the tests check.
import { GROUP_NOT_FOUND_MESSAGE, LEADER_ONLY_MESSAGE } from '../groups/groups.constants';
import { DUPLICATE_PENDING_MESSAGE, GROUP_FULL_MESSAGE } from './join-requests.constants';
// imports the service under test.
import { JoinQuestionsService } from './join-questions.service';

// the people in the tests.
const LEADER_ID = 1;
const STUDENT_ID = 7;

// unit tests for reading a group's join questions.
describe('JoinQuestionsService', () => {
  const rows = [{ id: 11, question: 'Which topic is hard?' }];
  let groupFindFirst: jest.Mock;
  let memberFindFirst: jest.Mock;
  let memberCount: jest.Mock;
  let requestFindFirst: jest.Mock;
  let questionFindMany: jest.Mock;
  let service: JoinQuestionsService;

  // before every test: an open group with room, and a student who is outside it and not waiting.
  beforeEach(() => {
    groupFindFirst = jest.fn().mockResolvedValue({ leaderId: LEADER_ID, status: GroupStatus.active, maxSize: 5 });
    memberFindFirst = jest.fn().mockResolvedValue(null);
    memberCount = jest.fn().mockResolvedValue(2);
    requestFindFirst = jest.fn().mockResolvedValue(null);
    questionFindMany = jest.fn().mockResolvedValue(rows);
    service = new JoinQuestionsService({
      group: { findFirst: groupFindFirst },
      groupMember: { findFirst: memberFindFirst, count: memberCount },
      joinRequest: { findFirst: requestFindFirst },
      groupJoinQuestion: { findMany: questionFindMany },
    } as unknown as PrismaService);
  });

  it('gives the questions to a student who can ask to join', async () => {
    await expect(service.listForViewer(12, STUDENT_ID)).resolves.toEqual(rows);
  });

  // the leader may read them even when nobody can join.
  it('gives the questions to the leader of a closed group', async () => {
    groupFindFirst.mockResolvedValue({ leaderId: LEADER_ID, status: GroupStatus.closed, maxSize: 5 });
    await expect(service.listForViewer(12, LEADER_ID)).resolves.toEqual(rows);
  });

  // safety: each of these people is refused, and the questions are never read.
  it.each([
    ['a member', () => memberFindFirst.mockResolvedValue({ id: 1 }), ForbiddenException, LEADER_ONLY_MESSAGE],
    [
      'a closed group',
      () => groupFindFirst.mockResolvedValue({ leaderId: LEADER_ID, status: GroupStatus.closed, maxSize: 5 }),
      NotFoundException,
      GROUP_NOT_FOUND_MESSAGE,
    ],
    ['a full group', () => memberCount.mockResolvedValue(5), ConflictException, GROUP_FULL_MESSAGE],
    [
      'a waiting student',
      () => requestFindFirst.mockResolvedValue({ id: 40 }),
      ConflictException,
      DUPLICATE_PENDING_MESSAGE,
    ],
    ['an unknown group', () => groupFindFirst.mockResolvedValue(null), NotFoundException, GROUP_NOT_FOUND_MESSAGE],
  ])('refuses in the case of %s', async (_name, arrange, type, message) => {
    arrange();

    const result = service.listForViewer(12, STUDENT_ID);

    await expect(result).rejects.toThrow(type);
    await expect(result).rejects.toThrow(message);
    expect(questionFindMany).not.toHaveBeenCalled();
  });

  it('gives the admin the questions, and 404 for an unknown group', async () => {
    await expect(service.listForAdmin(12)).resolves.toEqual(rows);

    groupFindFirst.mockResolvedValue(null);
    await expect(service.listForAdmin(12)).rejects.toThrow(NotFoundException);
  });
});
