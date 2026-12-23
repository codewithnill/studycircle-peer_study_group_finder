// borrows the errors (400, 404), the logger and the "Injectable" mark.
import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
// borrows the type of a file stream.
import type { ReadStream } from 'node:fs';
// borrows the account status words and the database types.
import { Prisma, UserStatus } from '../../generated/prisma/client';
// borrows the helper that runs a transaction safely.
import { runSerializable } from '../../common/database/run-serializable';
// borrows the shared database service.
import { PrismaService } from '../../prisma/prisma.service';
// borrows the service that saves and reads files on disk.
import { StorageService } from '../../storage/storage.service';
// borrows the picture cleaner.
import { processPhoto } from './photo-image';
// borrows the settings and messages of the photos.
import { PHOTO_KINDS, PHOTO_NOT_FOUND_MESSAGE, PHOTO_REQUIRED_MESSAGE, PhotoKind, photoUrl } from './photo-kinds';

// the two photo columns of a user.
// safety: these hold names on disk. they are read here and never sent out.
const PHOTO_SELECT = { avatarPath: true, coverPath: true } satisfies Prisma.UserSelect;

// @Injectable() lets nestjs create this class. it holds the rules of the profile and cover photos.
@Injectable()
export class PhotosService {
  // the logger puts the class name in front of each message.
  private readonly logger = new Logger(PhotosService.name);

  // nestjs passes in the database service and the storage service.
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  // uploads or changes one photo of the logged-in person, and gives its new address.
  async setPhoto(userId: number, kind: PhotoKind, content: Buffer | undefined): Promise<string | null> {
    if (!content) {
      throw new BadRequestException(PHOTO_REQUIRED_MESSAGE);
    }
    const { area } = PHOTO_KINDS[kind];
    // cleans and resizes first. only the new clean picture is ever written to disk.
    const storedName = await this.storage.save(area, await processPhoto(content, kind));

    // the name of the photo that is being replaced.
    let oldName: string | null;
    try {
      oldName = await this.swapName(userId, kind, storedName);
    } catch (error) {
      // the database was not changed, so the new file is removed again.
      await this.discard(kind, storedName);
      throw error;
    }
    // the old file is no longer used by anyone.
    if (oldName) {
      await this.discard(kind, oldName);
    }
    return photoUrl(userId, kind, storedName);
  }

  // removes one photo of the logged-in person.
  async removePhoto(userId: number, kind: PhotoKind): Promise<void> {
    const oldName = await this.swapName(userId, kind, null);
    if (!oldName) {
      throw new NotFoundException(PHOTO_NOT_FOUND_MESSAGE);
    }
    await this.discard(kind, oldName);
  }

  // opens a person's photo for viewing by any logged-in user.
  async openPhoto(userId: number, kind: PhotoKind): Promise<{ stream: ReadStream; size: number }> {
    // safety: a suspended or deleted account is not found, so its photos are never sent.
    const user = await this.prisma.user.findFirst({
      where: { id: userId, deletedAt: null, status: UserStatus.active },
      select: PHOTO_SELECT,
    });
    const { area, column } = PHOTO_KINDS[kind];
    const storedName = user?.[column];
    if (!storedName) {
      throw new NotFoundException(PHOTO_NOT_FOUND_MESSAGE);
    }
    return this.storage.open(area, storedName);
  }

  // writes the new name (or null) into the user row, and gives back the old one.
  // both steps are in one transaction, so two uploads at once cannot leave a lost file behind.
  private swapName(userId: number, kind: PhotoKind, newName: string | null): Promise<string | null> {
    const { column } = PHOTO_KINDS[kind];
    return runSerializable(this.prisma, async (tx) => {
      const user = await tx.user.findFirst({ where: { id: userId, deletedAt: null }, select: PHOTO_SELECT });
      if (!user) {
        throw new NotFoundException(PHOTO_NOT_FOUND_MESSAGE);
      }
      // nothing to write when a missing photo is removed.
      if (newName !== null || user[column] !== null) {
        await tx.user.update({ where: { id: userId }, data: { [column]: newName } });
      }
      return user[column];
    });
  }

  // deletes a file that is no longer needed. a failure is only logged,
  // because the person's change has already succeeded.
  private async discard(kind: PhotoKind, storedName: string): Promise<void> {
    try {
      await this.storage.remove(PHOTO_KINDS[kind].area, storedName);
    } catch {
      this.logger.error(`could not delete an old ${kind} photo: ${storedName}`);
    }
  }
}
