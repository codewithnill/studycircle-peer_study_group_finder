// imports the errors: 400, 409 and 404. "Injectable" marks a class that nestjs can create.
import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
// imports the one shared database connection.
import { PrismaService } from '../prisma/prisma.service';
// imports the prisma type tools.
import { Prisma } from '../generated/prisma/client';
// imports the fixed words of the activity log, so they are never typed by hand.
import { ADMIN_ACTION_TARGET_TYPE, ADMIN_ACTIONS, AdminAction } from '../common/constants';
// imports the paging helpers.
import { getPaginationParams, paginated, PaginatedResult } from '../common/pagination/pagination';
// imports the shared page query shape.
import { PaginationQueryDto } from '../common/pagination/pagination-query.dto';
// imports messages that already exist, so each text is written only once.
import { NOTHING_TO_UPDATE_MESSAGE, SUBJECT_NOT_FOUND_MESSAGE } from '../users/users.constants';
import { LEVEL_NOT_FOUND_MESSAGE } from '../groups/groups.constants';
// imports the "name is taken" messages.
// imports the course code "taken" message too.
import { courseCodeTakenMessage, LEVEL_NAME_TAKEN_MESSAGE, SUBJECT_NAME_TAKEN_MESSAGE } from './admin.constants';
// imports the input shapes.
import { CreateLevelDto } from './dto/create-level.dto';
import { CreateSubjectDto } from './dto/create-subject.dto';
import { ListSubjectsDto } from './dto/list-subjects.dto';
import { UpdateLevelDto } from './dto/update-level.dto';
import { UpdateSubjectDto } from './dto/update-subject.dto';

// the fields of one subject that the admin sees, hidden ones included.
export const ADMIN_SUBJECT_SELECT = {
  id: true,
  name: true,
  category: true,
  courseCode: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.SubjectSelect;

// the fields of one level that the admin sees.
export const ADMIN_LEVEL_SELECT = {
  id: true,
  name: true,
  description: true,
  sortOrder: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.LevelSelect;

// the row types are built from the selects above.
export type AdminSubject = Prisma.SubjectGetPayload<{ select: typeof ADMIN_SUBJECT_SELECT }>;
export type AdminLevel = Prisma.LevelGetPayload<{ select: typeof ADMIN_LEVEL_SELECT }>;

// "serializable" makes the database act as if changes happen one after another.
// it stops two requests from saving the same name at the same moment.
const SERIALIZABLE = { isolationLevel: Prisma.TransactionIsolationLevel.Serializable };

// keeps only the fields that were sent and really differ from the saved row.
// "data" goes to the database, and "changes" goes to the activity log.
function findChanges(before: object, dto: object) {
  const old = before as Record<string, unknown>;
  const data: Record<string, string | number | boolean | null> = {};
  const changes: Record<string, { from: unknown; to: unknown }> = {};

  // looks at every field of the request.
  for (const [key, value] of Object.entries(dto)) {
    // a missing field or an equal value changes nothing.
    if (value === undefined || value === old[key]) {
      continue;
    }
    data[key] = value as string | number | boolean | null;
    changes[key] = { from: old[key], to: value };
  }

  return { data, changes: changes as Prisma.InputJsonObject };
}

// says if a request holds no field at all.
function isEmptyBody(dto: object): boolean {
  return Object.values(dto).every((value) => value === undefined);
}

// says if a name is already used by another row. capital letters are ignored.
// the two lists are small, so comparing here is cheap, and signs like "%" or "_" need no special care.
function isNameTaken(rows: { id: number; name: string }[], name: string, ownId?: number): boolean {
  const wanted = name.toLowerCase();
  return rows.some((row) => row.id !== ownId && row.name.toLowerCase() === wanted);
}

// stops a course code that another subject already uses. "ownId" is the row being edited.
// capital letters are ignored here, because older rows may still hold small letters.
function assertCourseCodeFree(
  rows: { id: number; name: string; courseCode?: string | null }[],
  code: string | null | undefined,
  ownId?: number,
): void {
  // an empty code is allowed on any number of subjects.
  if (!code) {
    return;
  }
  const wanted = code.toUpperCase();
  // looks for another row with the same code. hidden subjects count too.
  const twin = rows.find((row) => row.id !== ownId && row.courseCode?.toUpperCase() === wanted);
  if (twin) {
    throw new ConflictException(courseCodeTakenMessage(code, twin.name));
  }
}

// @Injectable() tells nestjs that this class can be created by nestjs and given to other classes.
@Injectable()
// lets the admin list, add, edit and hide subjects and levels. nothing is ever deleted.
export class AdminLookupsService {
  // the constructor receives the database connection.
  constructor(private readonly prisma: PrismaService) {}

  // gives one page of the subjects, a to z. a search word narrows the list.
  async listSubjects(query: ListSubjectsDto): Promise<PaginatedResult<AdminSubject>> {
    const params = getPaginationParams(query);
    // an empty filter means "every subject".
    const where: Prisma.SubjectWhereInput = {};
    // searches three columns. "insensitive" ignores capital letters.
    // safety: prisma sends the text apart from the sql, so it cannot run as code.
    if (query.q) {
      const match = { contains: query.q, mode: Prisma.QueryMode.insensitive };
      where.OR = [{ name: match }, { category: match }, { courseCode: match }];
    }
    // the count uses the same filter, so the page numbers fit the search.
    const [total, rows] = await Promise.all([
      this.prisma.subject.count({ where }),
      this.prisma.subject.findMany({
        where,
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
        skip: params.skip,
        take: params.take,
        select: ADMIN_SUBJECT_SELECT,
      }),
    ]);
    return paginated(rows, params, total);
  }

  // gives one page of all levels, in menu order.
  async listLevels(query: PaginationQueryDto): Promise<PaginatedResult<AdminLevel>> {
    const params = getPaginationParams(query);
    const [total, rows] = await Promise.all([
      this.prisma.level.count(),
      this.prisma.level.findMany({
        orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
        skip: params.skip,
        take: params.take,
        select: ADMIN_LEVEL_SELECT,
      }),
    ]);
    return paginated(rows, params, total);
  }

  // adds a subject and writes the log row in one transaction, so both are saved or neither is.
  async createSubject(adminId: number, dto: CreateSubjectDto): Promise<AdminSubject> {
    return this.prisma.$transaction(async (tx) => {
      // reads the names and codes to look for a twin.
      const rows = await tx.subject.findMany({ select: { id: true, name: true, courseCode: true } });
      if (isNameTaken(rows, dto.name)) {
        throw new ConflictException(SUBJECT_NAME_TAKEN_MESSAGE);
      }
      assertCourseCodeFree(rows, dto.courseCode);
      // the fields are written out one by one, so no extra field can slip in.
      const subject = await tx.subject.create({
        data: { name: dto.name, category: dto.category, courseCode: dto.courseCode },
        select: ADMIN_SUBJECT_SELECT,
      });
      await this.log(tx, adminId, ADMIN_ACTIONS.CREATED_SUBJECT, subject.id, { name: subject.name });
      return subject;
    }, SERIALIZABLE);
  }

  // changes or hides a subject, and writes the log row in the same transaction.
  async updateSubject(adminId: number, id: number, dto: UpdateSubjectDto): Promise<AdminSubject> {
    // an empty request is most likely a mistake.
    if (isEmptyBody(dto)) {
      throw new BadRequestException(NOTHING_TO_UPDATE_MESSAGE);
    }
    return this.prisma.$transaction(async (tx) => {
      const before = await tx.subject.findUnique({ where: { id }, select: ADMIN_SUBJECT_SELECT });
      if (!before) {
        throw new NotFoundException(SUBJECT_NOT_FOUND_MESSAGE);
      }
      // a new name or course code must not belong to another subject.
      if (dto.name !== undefined || dto.courseCode) {
        const rows = await tx.subject.findMany({ select: { id: true, name: true, courseCode: true } });
        if (dto.name !== undefined && isNameTaken(rows, dto.name, id)) {
          throw new ConflictException(SUBJECT_NAME_TAKEN_MESSAGE);
        }
        assertCourseCodeFree(rows, dto.courseCode, id);
      }
      const { data, changes } = findChanges(before, dto);
      // nothing differs, so nothing is saved and nothing is logged.
      if (Object.keys(data).length === 0) {
        return before;
      }
      const subject = await tx.subject.update({ where: { id }, data, select: ADMIN_SUBJECT_SELECT });
      // hiding has its own word in the log. every other change is an update.
      const action =
        data['isActive'] === false ? ADMIN_ACTIONS.DEACTIVATED_SUBJECT : ADMIN_ACTIONS.UPDATED_SUBJECT;
      await this.log(tx, adminId, action, id, changes);
      return subject;
    }, SERIALIZABLE);
  }

  // adds a level and writes the log row.
  async createLevel(adminId: number, dto: CreateLevelDto): Promise<AdminLevel> {
    return this.prisma.$transaction(async (tx) => {
      const rows = await tx.level.findMany({ select: { id: true, name: true } });
      if (isNameTaken(rows, dto.name)) {
        throw new ConflictException(LEVEL_NAME_TAKEN_MESSAGE);
      }
      const level = await tx.level.create({
        data: { name: dto.name, description: dto.description, sortOrder: dto.sortOrder },
        select: ADMIN_LEVEL_SELECT,
      });
      await this.log(tx, adminId, ADMIN_ACTIONS.CREATED_LEVEL, level.id, { name: level.name });
      return level;
    }, SERIALIZABLE);
  }

  // changes or hides a level, and writes the log row.
  async updateLevel(adminId: number, id: number, dto: UpdateLevelDto): Promise<AdminLevel> {
    if (isEmptyBody(dto)) {
      throw new BadRequestException(NOTHING_TO_UPDATE_MESSAGE);
    }
    return this.prisma.$transaction(async (tx) => {
      const before = await tx.level.findUnique({ where: { id }, select: ADMIN_LEVEL_SELECT });
      if (!before) {
        throw new NotFoundException(LEVEL_NOT_FOUND_MESSAGE);
      }
      if (dto.name !== undefined) {
        const rows = await tx.level.findMany({ select: { id: true, name: true } });
        if (isNameTaken(rows, dto.name, id)) {
          throw new ConflictException(LEVEL_NAME_TAKEN_MESSAGE);
        }
      }
      const { data, changes } = findChanges(before, dto);
      if (Object.keys(data).length === 0) {
        return before;
      }
      const level = await tx.level.update({ where: { id }, data, select: ADMIN_LEVEL_SELECT });
      const action =
        data['isActive'] === false ? ADMIN_ACTIONS.DEACTIVATED_LEVEL : ADMIN_ACTIONS.UPDATED_LEVEL;
      await this.log(tx, adminId, action, id, changes);
      return level;
    }, SERIALIZABLE);
  }

  // writes one row in the activity log. "tx" is the running transaction.
  private async log(
    tx: Prisma.TransactionClient,
    adminId: number,
    action: AdminAction,
    targetId: number,
    details: Prisma.InputJsonObject,
  ): Promise<void> {
    await tx.adminAction.create({
      data: {
        adminId,
        action,
        // the shared table says which target type belongs to this action.
        targetType: ADMIN_ACTION_TARGET_TYPE[action],
        // the column is a bigint, so the number is changed to that type.
        targetId: BigInt(targetId),
        details,
      },
    });
  }
}
