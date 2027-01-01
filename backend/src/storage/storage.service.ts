// borrows "Injectable" so nestjs can create this class and hand it to other classes.
// "Logger" writes messages to the server terminal. "NotFoundException" makes a 404 reply.
import { Injectable, Logger, NotFoundException } from '@nestjs/common';
// borrows "ConfigService" to read settings from the backend/.env file.
import { ConfigService } from '@nestjs/config';
// borrows a function that makes a long random id, used as the file name on disk.
import { randomUUID } from 'node:crypto';
// borrows the tool that opens a file as a stream. a stream sends a file in small pieces.
import { createReadStream } from 'node:fs';
// borrows the general stream type. "Readable" can also turn bytes in memory into a stream.
import { Readable } from 'node:stream';
// borrows the tools that make folders, read, write, check and delete files.
import { mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
// borrows the tools that build file paths safely on every computer.
import { join, resolve } from 'node:path';
// borrows the client of the online file storage.
import { SupabaseBucket } from './supabase-bucket';

// the folder names inside the upload folder. each kind of file has its own folder.
export type StorageArea = 'group-files' | 'profile-photos' | 'cover-photos';

// the upload folder used when UPLOAD_DIR is not set. it is inside backend/ and ignored by git.
export const DEFAULT_UPLOAD_DIR = 'uploads';

// the message for a file that the database knows but the disk does not have.
export const STORED_FILE_MISSING_MESSAGE = 'This file does not exist';

// the exact shape of a random id. only names of this shape are accepted.
const STORED_NAME_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

// the only class in the project that touches uploaded files.
// files go to the disk of this computer, or to online storage when STORAGE_DRIVER is "supabase".
// the online storage is for hosts that wipe their disk on every restart.
// @Injectable() is the decorator that lets nestjs create this class and share one copy of it.
@Injectable()
export class StorageService {
  // the logger puts the class name in front of each message.
  private readonly logger = new Logger(StorageService.name);
  // the full path of the upload folder.
  private readonly root: string;
  // the online storage, or null when files are kept on disk.
  private readonly bucket: SupabaseBucket | null;

  // nestjs passes in the settings reader.
  constructor(config: ConfigService) {
    // "resolve" turns a short path like "uploads" into a full path, starting at the backend folder.
    // safety: this folder is never served as public files. a file leaves only through a checked route.
    this.root = resolve(config.get<string>('UPLOAD_DIR') || DEFAULT_UPLOAD_DIR);
    // only the exact word "supabase" turns the online storage on. the start-up check has tested the other settings.
    this.bucket =
      config.get<string>('STORAGE_DRIVER') === 'supabase'
        ? new SupabaseBucket(
            config.get<string>('SUPABASE_URL') ?? '',
            config.get<string>('SUPABASE_SERVICE_KEY') ?? '',
            config.get<string>('SUPABASE_BUCKET') ?? '',
          )
        : null;
  }

  // saves the bytes under a new random name, and gives that name back.
  async save(area: StorageArea, content: Buffer): Promise<string> {
    // safety: the name the user gave is never used on disk, so it cannot point at another folder.
    const storedName = randomUUID();
    // sends the bytes online when the online storage is on.
    if (this.bucket) {
      await this.bucket.upload(this.keyOf(area, storedName), content);
      return storedName;
    }
    // makes the folder when it is missing. "recursive" also means no error when it already exists.
    await mkdir(join(this.root, area), { recursive: true });
    // writes the file. the "wx" flag refuses to overwrite a file that already exists.
    await writeFile(this.pathOf(area, storedName), content, { flag: 'wx' });
    return storedName;
  }

  // opens a saved file for sending, and tells its size.
  async open(area: StorageArea, storedName: string): Promise<{ stream: Readable; size: number }> {
    // online: the whole file is fetched first (10 mb at most), then sent on as a stream.
    if (this.bucket) {
      const content = await this.bucket.download(this.keyOf(area, storedName));
      if (!content) {
        this.logger.error(`stored file is missing: ${area}/${storedName}`);
        throw new NotFoundException(STORED_FILE_MISSING_MESSAGE);
      }
      return { stream: Readable.from(content, { objectMode: false }), size: content.length };
    }
    // builds the full path, after the name is checked.
    const path = this.pathOf(area, storedName);
    // asks the disk about the file. a missing file gives "undefined" here instead of a crash.
    const info = await stat(path).catch(() => undefined);
    if (!info?.isFile()) {
      // writes the problem to the server log only.
      this.logger.error(`stored file is missing: ${area}/${storedName}`);
      // safety: the reply never shows a folder path.
      throw new NotFoundException(STORED_FILE_MISSING_MESSAGE);
    }
    return { stream: createReadStream(path), size: info.size };
  }

  // tells whether a saved file holds exactly these bytes.
  async hasSameContent(area: StorageArea, storedName: string, content: Buffer): Promise<boolean> {
    // reads the whole saved file. a missing file gives "undefined", so it matches nothing.
    const saved = this.bucket
      ? await this.bucket.download(this.keyOf(area, storedName))
      : await readFile(this.pathOf(area, storedName)).catch(() => undefined);
    // "equals" compares byte by byte. "?? false" covers the missing file.
    return saved?.equals(content) ?? false;
  }

  // deletes a saved file. a file that is already gone is not an error.
  async remove(area: StorageArea, storedName: string): Promise<void> {
    if (this.bucket) {
      await this.bucket.remove(this.keyOf(area, storedName));
      return;
    }
    // "force" means "do not complain when the file is missing".
    await rm(this.pathOf(area, storedName), { force: true });
  }

  // builds the full path of one stored file on disk.
  private pathOf(area: StorageArea, storedName: string): string {
    this.checkName(storedName);
    return join(this.root, area, storedName);
  }

  // builds the name of one stored file in the online storage, such as "group-files/<id>".
  private keyOf(area: StorageArea, storedName: string): string {
    this.checkName(storedName);
    return `${area}/${storedName}`;
  }

  // refuses any name that is not a random id.
  private checkName(storedName: string): void {
    // safety: a name such as "../.env" does not match the pattern, so it can never leave the folder.
    if (!STORED_NAME_PATTERN.test(storedName)) {
      throw new Error('invalid stored file name.');
    }
  }
}
