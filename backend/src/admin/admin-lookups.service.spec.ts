// imports the service under test.
import { AdminLookupsService } from './admin-lookups.service';
// imports the database service type, so the fake can stand in for it.
import type { PrismaService } from '../prisma/prisma.service';

// a saved subject, used by the tests.
const PHYSICS = { id: 1, name: 'Physics', category: null, courseCode: null, isActive: true };

// builds a fake database. the fake transaction simply runs the given function with the same fake.
function fakePrisma() {
  const fake = {
    subject: {
      findMany: jest.fn().mockResolvedValue([{ id: 1, name: 'Physics' }]),
      findUnique: jest.fn().mockResolvedValue(PHYSICS),
      create: jest.fn().mockResolvedValue({ ...PHYSICS, id: 2, name: 'Algebra' }),
      update: jest.fn().mockResolvedValue({ ...PHYSICS, isActive: false }),
    },
    adminAction: { create: jest.fn() },
    $transaction: jest.fn(),
  };
  fake.$transaction.mockImplementation((work: (tx: unknown) => unknown) => work(fake));
  return fake;
}

// unit tests for the subject rules. levels follow the same steps and are covered by the e2e tests.
describe('AdminLookupsService', () => {
  let prisma: ReturnType<typeof fakePrisma>;
  let service: AdminLookupsService;

  beforeEach(() => {
    prisma = fakePrisma();
    service = new AdminLookupsService(prisma as unknown as PrismaService);
  });

  // a new subject writes exactly one log row.
  it('logs a created subject', async () => {
    await service.createSubject(9, { name: 'Algebra' });

    expect(prisma.adminAction.create).toHaveBeenCalledWith({
      data: {
        adminId: 9,
        action: 'created_subject',
        targetType: 'subject',
        targetId: 2n,
        details: { name: 'Algebra' },
      },
    });
  });

  // the same name in other capital letters is refused, and nothing is saved.
  it('refuses a name that differs only in capitals', async () => {
    await expect(service.createSubject(9, { name: 'PHYSICS' })).rejects.toThrow(
      'A subject with this name already exists',
    );
    expect(prisma.subject.create).not.toHaveBeenCalled();
  });

  // hiding is logged with its own word.
  it('logs hiding as deactivated', async () => {
    await service.updateSubject(9, 1, { isActive: false });

    expect(prisma.adminAction.create.mock.calls[0][0].data.action).toBe('deactivated_subject');
  });

  // a request that changes nothing writes nothing.
  it('does not write when nothing differs', async () => {
    await service.updateSubject(9, 1, { name: 'Physics' });

    expect(prisma.subject.update).not.toHaveBeenCalled();
    expect(prisma.adminAction.create).not.toHaveBeenCalled();
  });

  // an empty request and an unknown id are refused.
  it('refuses an empty change and an unknown id', async () => {
    await expect(service.updateSubject(9, 1, {})).rejects.toThrow('Send at least one field to change');

    prisma.subject.findUnique.mockResolvedValue(null);
    await expect(service.updateSubject(9, 99, { name: 'X' })).rejects.toThrow('This subject does not exist');
  });
});
