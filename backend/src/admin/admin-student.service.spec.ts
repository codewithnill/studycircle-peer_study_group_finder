// imports the 404 error type.
import { NotFoundException } from '@nestjs/common';
// imports the service under test and its field list.
import { ADMIN_STUDENT_SELECT, AdminStudentService } from './admin-student.service';
// imports the database type, so a fake can stand in for it.
import type { PrismaService } from '../prisma/prisma.service';

// unit tests. a fake database is used, so no server is needed.
describe('AdminStudentService', () => {
  // a fixed moment, so the months never change from one test run to the next.
  const now = new Date('2026-12-20T06:00:00Z');
  // one stored person.
  const row = {
    id: 7,
    name: 'Anika Rahman',
    role: 'student',
    status: 'active',
    department: 'CSE',
    academicYear: 3,
    bio: null,
    createdAt: now,
    avatarPath: 'abcdefgh-1.png',
    coverPath: null,
    userSubjects: [{ subject: { id: 1, name: 'Calculus' } }],
  };

  // builds a fake database that gives the chosen person.
  function setUp(user: object | null) {
    const prisma = {
      user: { findFirst: jest.fn().mockResolvedValue(user) },
      groupMember: { count: jest.fn().mockResolvedValue(2), findMany: jest.fn().mockResolvedValue([]) },
      sessionAttendance: {
        count: jest.fn().mockResolvedValue(4),
        findMany: jest.fn().mockResolvedValue([
          // 30 november 19:00 utc is still november, although it is already december in bangladesh.
          { session: { scheduledAt: new Date('2026-11-30T19:00:00Z') } },
        ]),
      },
      groupPost: { count: jest.fn().mockResolvedValue(3) },
      groupFile: { count: jest.fn().mockResolvedValue(1) },
    };
    return { prisma, service: new AdminStudentService(prisma as unknown as PrismaService) };
  }

  // safety: the email and the password must never be read for this page.
  it('never selects the email or the password', () => {
    expect(ADMIN_STUDENT_SELECT).not.toHaveProperty('email');
    expect(ADMIN_STUDENT_SELECT).not.toHaveProperty('passwordHash');
  });

  it('gives the counts, the photo address and six months', async () => {
    const { service } = setUp(row);
    const result = await service.getStudent(7, now);

    expect(result.stats).toEqual({ groupsNow: 2, groupsLed: 2, sessionsMarked: 4, sessionsAttended: 4, postsShared: 3, filesShared: 1 });
    expect(result.avatarUrl).toBe('/api/v1/users/7/avatar?v=abcdefgh');
    expect(result).not.toHaveProperty('avatarPath');
    expect(result.attendanceByMonth).toHaveLength(6);
    expect(result.attendanceByMonth[4]).toEqual({ start: '2026-11-01', attended: 1 });
    expect(result.attendanceByMonth[5]).toEqual({ start: '2026-12-01', attended: 0 });
  });

  it('sends no photo address for a suspended account', async () => {
    const { service } = setUp({ ...row, status: 'suspended' });
    expect((await service.getStudent(7, now)).avatarUrl).toBeNull();
  });

  it('gives 404 for an unknown person, on both reads', async () => {
    const { service } = setUp(null);
    await expect(service.getStudent(99, now)).rejects.toThrow(NotFoundException);
    await expect(service.listStudentGroups(99, {})).rejects.toThrow(NotFoundException);
  });
});
