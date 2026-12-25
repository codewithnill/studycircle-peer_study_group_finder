// borrows the fixed words from the generated client.
import { GroupStatus } from '../generated/prisma/client';
// borrows the types of the two services that are replaced by stand-ins.
import type { PrismaService } from '../prisma/prisma.service';
import type { StorageService } from '../storage/storage.service';
// borrows the class under test.
import { FilesService } from './files.service';
// borrows a tiny sample file.
import { PDF } from '../../test/support/sample-files';

// tests of the file rules, with a stand-in database and a stand-in disk.
describe('FilesService', () => {
  // one upload that passes every file check.
  const file = { originalname: 'notes.pdf', buffer: PDF, size: PDF.length };

  // builds the service. "group" and "member" set what the database answers.
  function setup(group: object | null, member: object | null) {
    // the stand-in database. "jest.fn" records how each method was called.
    const tables = {
      group: { findFirst: jest.fn().mockResolvedValue(group) },
      groupMember: { findFirst: jest.fn().mockResolvedValue(member) },
      groupFile: {
        create: jest.fn().mockRejectedValue(new Error('database is down')),
        findFirst: jest.fn(),
        // no file of the same size exists, unless a test says so.
        findMany: jest.fn().mockResolvedValue([]),
      },
    };
    // runs the transaction work straight away, with the same stand-in tables.
    const db = {
      ...tables,
      $transaction: jest.fn((work: (tx: typeof tables) => unknown) => Promise.resolve(work(tables))),
    };
    const storage = {
      save: jest.fn().mockResolvedValue('random-name'),
      remove: jest.fn(),
      open: jest.fn(),
      hasSameContent: jest.fn().mockResolvedValue(false),
    };
    const service = new FilesService(db as unknown as PrismaService, storage as unknown as StorageService);
    return { db, storage, service };
  }

  const liveGroup = { id: 1, leaderId: 9, status: GroupStatus.active };

  it('gives 404 to a non-member and writes nothing', async () => {
    const { service, storage } = setup(liveGroup, null);
    await expect(service.uploadFile(1, 2, {}, file)).rejects.toThrow('This group does not exist');
    expect(storage.save).not.toHaveBeenCalled();
  });

  it('gives 409 in an archived group and writes nothing', async () => {
    const { service, storage } = setup({ ...liveGroup, status: GroupStatus.archived }, { id: 1 });
    await expect(service.uploadFile(1, 2, {}, file)).rejects.toThrow('Files cannot be changed');
    expect(storage.save).not.toHaveBeenCalled();
  });

  it('refuses a missing file and an empty file', async () => {
    const { service } = setup(liveGroup, { id: 1 });
    await expect(service.uploadFile(1, 2, {}, undefined)).rejects.toThrow('Please choose a file');
    await expect(service.uploadFile(1, 2, {}, { ...file, size: 0 })).rejects.toThrow('The file is empty');
  });

  // no orphan files: the bytes go away when the row cannot be saved.
  it('removes the saved bytes when the database write fails', async () => {
    const { service, storage } = setup(liveGroup, { id: 1 });
    await expect(service.uploadFile(1, 2, {}, file)).rejects.toThrow('database is down');
    expect(storage.remove).toHaveBeenCalledWith('group-files', 'random-name');
  });

  // the same bytes twice in one group are refused, and the new copy is removed from disk.
  it('gives 409 for a file that is already in the group', async () => {
    const { service, storage, db } = setup(liveGroup, { id: 1 });
    db.groupFile.findMany.mockResolvedValue([{ originalName: 'old.pdf', storedName: 'old-name' }]);
    storage.hasSameContent.mockResolvedValue(true);
    await expect(service.uploadFile(1, 2, {}, file)).rejects.toThrow('already in this group as "old.pdf"');
    expect(db.groupFile.create).not.toHaveBeenCalled();
    expect(storage.remove).toHaveBeenCalledWith('group-files', 'random-name');
  });

  it('gives 404 for a download of an unknown file and opens nothing', async () => {
    const { service, storage, db } = setup(liveGroup, { id: 1 });
    db.groupFile.findFirst.mockResolvedValue(null);
    await expect(service.getDownload(5, 2)).rejects.toThrow('This file does not exist');
    expect(storage.open).not.toHaveBeenCalled();
  });
});