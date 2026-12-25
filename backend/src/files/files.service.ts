// loads the upload file type (Express.Multer.File) that "@types/multer" adds. it is for the editor and the type check only.
/// <reference types="multer" />
// borrows the ready-made error replies (400, 403, 404, 409) and the "Injectable" mark.
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
// borrows the type of a file stream.
import type { ReadStream } from 'node:fs';
// borrows the fixed words and database types from the generated prisma client.
import { GroupMemberStatus, GroupStatus, Prisma, UserStatus } from '../generated/prisma/client';
// borrows the helper that runs a transaction safely and retries after a clash.
// a transaction is a set of database steps that all happen together or not at all.
import { runSerializable } from '../common/database/run-serializable';
// borrows the page helpers and the page query shape.
import { getPaginationParams, paginated, PaginatedResult } from '../common/pagination/pagination';
import { PaginationQueryDto } from '../common/pagination/pagination-query.dto';
// borrows the shared database service.
import { PrismaService } from '../prisma/prisma.service';
// borrows the shared "group not found" message.
import { GROUP_NOT_FOUND_MESSAGE } from '../groups/groups.constants';
// borrows the service that saves and reads files on disk.
import { StorageService } from '../storage/storage.service';
// borrows the shape of the upload text fields.
import { UploadFileDto } from './dto/upload-file.dto';
// borrows the content check and the name cleaner.
import { allowedMimeType, contentMatches, zipProblem } from './file-content';
import { cleanFileName } from './file-name';
// borrows the messages and limits of the files.
import {
  ALLOWED_FILE_TYPES,
  FILE_CONTENT_MISMATCH_MESSAGE,
  fileDuplicateMessage,
  FILE_DELETE_NOT_ALLOWED_MESSAGE,
  FILE_EMPTY_MESSAGE,
  FILE_GROUP_ARCHIVED_MESSAGE,
  FILE_NOT_FOUND_MESSAGE,
  FILE_REQUIRED_MESSAGE,
  FILE_TITLE_MAX_LENGTH,
  FILE_TYPE_NOT_ALLOWED_MESSAGE,
} from './files.constants';

// files of a suspended or deleted account are hidden, the same as their posts.
const VISIBLE_UPLOADER = { status: UserStatus.active, deletedAt: null } satisfies Prisma.UserWhereInput;

// the group columns needed for the access checks.
const GROUP_ACCESS_SELECT = { id: true, leaderId: true, status: true } satisfies Prisma.GroupSelect;
type GroupAccess = Prisma.GroupGetPayload<{ select: typeof GROUP_ACCESS_SELECT }>;

// the file columns that are safe to send out.
// safety: "storedName" is not in this list, so the name on disk never leaves the server.
const FILE_VIEW_SELECT = {
  id: true,
  groupId: true,
  uploadedBy: true,
  title: true,
  description: true,
  originalName: true,
  mimeType: true,
  sizeBytes: true,
  createdAt: true,
  uploader: { select: { id: true, name: true } },
} satisfies Prisma.GroupFileSelect;
type FileViewRow = Prisma.GroupFileGetPayload<{ select: typeof FILE_VIEW_SELECT }>;

// the part of multer's file object that the service uses.
export type IncomingFile = Pick<Express.Multer.File, 'originalname' | 'buffer' | 'size'>;

// the shape of one file in a reply.
export interface FileView {
  id: number;
  groupId: number;
  title: string;
  description: string | null;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  uploader: { id: number; name: string };
  canDelete: boolean;
  createdAt: Date;
}

// what the controller needs to send a file to the browser.
export interface FileDownload {
  stream: ReadStream;
  size: number;
  fileName: string;
  mimeType: string;
}

// turns a database row into the reply shape, for one viewer.
function toFileView(row: FileViewRow, group: GroupAccess, viewerId: number): FileView {
  return {
    id: row.id,
    groupId: row.groupId,
    title: row.title,
    description: row.description,
    originalName: row.originalName,
    mimeType: row.mimeType,
    sizeBytes: row.sizeBytes,
    uploader: { id: row.uploader.id, name: row.uploader.name },
    // tells the frontend whether to show a delete button. the server still checks again on delete.
    canDelete: group.status !== GroupStatus.archived && (row.uploadedBy === viewerId || group.leaderId === viewerId),
    createdAt: row.createdAt,
  };
}

// stops any change inside an archived group.
function assertGroupNotArchived(group: GroupAccess): void {
  if (group.status === GroupStatus.archived) {
    throw new ConflictException(FILE_GROUP_ARCHIVED_MESSAGE);
  }
}

// checks the uploaded file and gives back its content type and safe name.
function checkFile(file: IncomingFile | undefined): { mimeType: string; originalName: string } {
  if (!file) {
    throw new BadRequestException(FILE_REQUIRED_MESSAGE);
  }
  if (file.size === 0) {
    throw new BadRequestException(FILE_EMPTY_MESSAGE);
  }
  // cleans the name first, then reads the ending from the clean name.
  const originalName = cleanFileName(file.originalname);
  const mimeType = allowedMimeType(originalName);
  if (!mimeType) {
    throw new BadRequestException(FILE_TYPE_NOT_ALLOWED_MESSAGE);
  }
  // a zip gets its own check first, so the reply can say what is wrong with it.
  const problem = mimeType === ALLOWED_FILE_TYPES['zip'] ? zipProblem(file.buffer) : null;
  if (problem) {
    throw new BadRequestException(problem);
  }
  // safety: the bytes must fit the ending. a renamed file is refused here.
  if (!contentMatches(file.buffer, mimeType)) {
    throw new BadRequestException(FILE_CONTENT_MISMATCH_MESSAGE);
  }
  // the content type comes from the server's own list, never from what the browser claimed.
  return { mimeType, originalName };
}

// @Injectable() lets nestjs create this class and pass it to the controller.
// this class holds all the rules of the group files.
@Injectable()
export class FilesService {
  // nestjs passes in the database service and the storage service.
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  // saves a new file in a group.
  async uploadFile(
    groupId: number,
    userId: number,
    dto: UploadFileDto,
    file: IncomingFile | undefined,
  ): Promise<FileView> {
    // safety: the person is checked before the file, so a stranger always gets the same 404.
    assertGroupNotArchived(await this.loadGroupForMember(this.prisma, groupId, userId));
    const { mimeType, originalName } = checkFile(file);
    // "checkFile" has already refused a missing file, so the "!" is safe.
    const content = file!.buffer;
    // writes the bytes to disk under a random name.
    const storedName = await this.storage.save('group-files', content);

    try {
      return await runSerializable(this.prisma, async (tx) => {
        // checks again inside the transaction, in case the person was removed during the upload.
        const group = await this.loadGroupForMember(tx, groupId, userId);
        assertGroupNotArchived(group);
        // stops the same file from being shared twice. it sits inside the transaction,
        // so two equal uploads at the same moment cannot both get through.
        await this.assertNotDuplicate(tx, groupId, content);
        // writes the row that describes the file.
        const row = await tx.groupFile.create({
          data: {
            groupId,
            uploadedBy: userId,
            // without a title, the file name is used, cut to the column size.
            title: dto.title ?? Array.from(originalName).slice(0, FILE_TITLE_MAX_LENGTH).join(''),
            description: dto.description ?? null,
            originalName,
            storedName,
            mimeType,
            sizeBytes: content.length,
          },
          select: FILE_VIEW_SELECT,
        });
        return toFileView(row, group, userId);
      });
    } catch (error) {
      // the row was not saved, so the bytes on disk are removed again.
      await this.storage.remove('group-files', storedName);
      throw error;
    }
  }

  // gives one page of a group's files, newest first.
  async listFiles(groupId: number, viewerId: number, dto: PaginationQueryDto): Promise<PaginatedResult<FileView>> {
    // cleans the page numbers.
    const params = getPaginationParams({ page: dto.page, limit: dto.limit });
    const group = await this.loadGroupForMember(this.prisma, groupId, viewerId);
    // soft-deleted files and hidden accounts are left out.
    const where: Prisma.GroupFileWhereInput = { groupId, deletedAt: null, uploader: VISIBLE_UPLOADER };

    // counts all matches and reads one page, both at the same time.
    const [total, rows] = await Promise.all([
      this.prisma.groupFile.count({ where }),
      this.prisma.groupFile.findMany({
        where,
        orderBy: [{ createdAt: Prisma.SortOrder.desc }, { id: Prisma.SortOrder.desc }],
        skip: params.skip,
        take: params.take,
        select: FILE_VIEW_SELECT,
      }),
    ]);

    return paginated(
      rows.map((row) => toFileView(row, group, viewerId)),
      params,
      total,
    );
  }

  // finds a file for download, after the membership check.
  async getDownload(fileId: number, viewerId: number): Promise<FileDownload> {
    const { file } = await this.loadFileForMember(this.prisma, fileId, viewerId);
    // opens the bytes only after every check has passed.
    const { stream, size } = await this.storage.open('group-files', file.storedName);
    return { stream, size, fileName: file.originalName, mimeType: file.mimeType };
  }

  // soft deletes a file: the row is marked, and the bytes stay on disk for admin checks.
  async deleteFile(fileId: number, userId: number): Promise<{ id: number; deleted: boolean }> {
    await runSerializable(this.prisma, async (tx) => {
      const { file, group } = await this.loadFileForMember(tx, fileId, userId);
      // only the uploader or the leader may delete.
      if (file.uploadedBy !== userId && group.leaderId !== userId) {
        throw new ForbiddenException(FILE_DELETE_NOT_ALLOWED_MESSAGE);
      }
      assertGroupNotArchived(group);
      // "deletedAt" hides the file from every list and download.
      await tx.groupFile.update({ where: { id: fileId }, data: { deletedAt: new Date() } });
    });

    return { id: fileId, deleted: true };
  }

  // refuses a file whose bytes are already shared in this group, under any name.
  private async assertNotDuplicate(client: Prisma.TransactionClient, groupId: number, content: Buffer): Promise<void> {
    // only files of the same size can be equal, so no other file has to be read.
    // deleted files are left out, so a deleted file can be uploaded again.
    const sameSize = await client.groupFile.findMany({
      where: { groupId, sizeBytes: content.length, deletedAt: null, uploader: VISIBLE_UPLOADER },
      select: { originalName: true, storedName: true },
    });

    // compares the saved bytes with the new bytes, one file at a time.
    for (const other of sameSize) {
      if (await this.storage.hasSameContent('group-files', other.storedName, content)) {
        throw new ConflictException(fileDuplicateMessage(other.originalName));
      }
    }
  }

  // gives the group only when it is live and the person is an active member.
  private async findGroupForMember(
    client: Prisma.TransactionClient,
    groupId: number,
    userId: number,
  ): Promise<GroupAccess | null> {
    // a deleted or removed group counts as missing.
    const group = await client.group.findFirst({
      where: { id: groupId, deletedAt: null, status: { not: GroupStatus.removed } },
      select: GROUP_ACCESS_SELECT,
    });
    if (!group) {
      return null;
    }
    // safety: this is read from the database on every request, so a removed member loses access at once.
    const membership = await client.groupMember.findFirst({
      where: { groupId, userId, status: GroupMemberStatus.active },
      select: { id: true },
    });
    return membership ? group : null;
  }

  // the same check, with a 404 reply for the group routes.
  private async loadGroupForMember(
    client: Prisma.TransactionClient,
    groupId: number,
    userId: number,
  ): Promise<GroupAccess> {
    const group = await this.findGroupForMember(client, groupId, userId);
    if (!group) {
      throw new NotFoundException(GROUP_NOT_FOUND_MESSAGE);
    }
    return group;
  }

  // finds one visible file and its group, or replies 404.
  private async loadFileForMember(client: Prisma.TransactionClient, fileId: number, userId: number) {
    const file = await client.groupFile.findFirst({
      where: { id: fileId, deletedAt: null, uploader: VISIBLE_UPLOADER },
      select: { groupId: true, uploadedBy: true, storedName: true, originalName: true, mimeType: true },
    });
    // checks the membership only when the file exists.
    const group = file ? await this.findGroupForMember(client, file.groupId, userId) : null;
    // safety: "no such file" and "not your group" give the same reply.
    if (!file || !group) {
      throw new NotFoundException(FILE_NOT_FOUND_MESSAGE);
    }
    return { file, group };
  }
}