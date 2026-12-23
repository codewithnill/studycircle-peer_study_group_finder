// borrows the logger class, so its error line can be silenced in one test.
import { Logger } from '@nestjs/common';
// borrows the settings reader type, so a small stand-in can be passed to the service.
import type { ConfigService } from '@nestjs/config';
// borrows the tools that make and delete a temporary folder.
import { mkdtemp, readFile, rm } from 'node:fs/promises';
// borrows the temporary folder of the computer, and the path builder.
import { tmpdir } from 'node:os';
import { join } from 'node:path';
// borrows the class under test.
import { StorageService } from './storage.service';

// tests of the file service, on a real temporary folder.
describe('StorageService', () => {
  let folder: string;
  let storage: StorageService;

  // a new empty folder for every test.
  beforeEach(async () => {
    folder = await mkdtemp(join(tmpdir(), 'studycircle-'));
    // the stand-in answers every setting question with the temporary folder.
    storage = new StorageService({ get: () => folder } as unknown as ConfigService);
  });

  // removes the folder again.
  afterEach(async () => {
    await rm(folder, { recursive: true, force: true });
  });

  it('saves under a random name, then reads and deletes', async () => {
    // hides the expected "file is missing" log line, so the test output stays clean.
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const name = await storage.save('group-files', Buffer.from('abc'));
    expect(name).toMatch(/^[0-9a-f-]{36}$/);
    expect(await readFile(join(folder, 'group-files', name), 'utf8')).toBe('abc');

    const opened = await storage.open('group-files', name);
    expect(opened.size).toBe(3);
    // closes the stream before the file is deleted. windows needs this.
    await new Promise<void>((done) => opened.stream.on('close', () => done()).destroy());

    await storage.remove('group-files', name);
    await expect(storage.open('group-files', name)).rejects.toThrow('This file does not exist');
    // deleting twice is fine.
    await expect(storage.remove('group-files', name)).resolves.toBeUndefined();
  });

  // safety: a path can never be used as a name.
  it('refuses a name that is not a random id', async () => {
    await expect(storage.open('group-files', '../../.env')).rejects.toThrow('invalid stored file name.');
    await expect(storage.remove('group-files', '..')).rejects.toThrow('invalid stored file name.');
  });
});