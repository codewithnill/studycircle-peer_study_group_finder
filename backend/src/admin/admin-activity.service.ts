// imports "Injectable". it marks a class so nestjs can create it.
import { Injectable } from '@nestjs/common';
// imports the type of a database filter.
import { Prisma } from '../generated/prisma/client';
// imports the paging helpers.
import { getPaginationParams, paginated } from '../common/pagination/pagination';
// imports the one shared database connection.
import { PrismaService } from '../prisma/prisma.service';
// imports the input shape.
import { ListActionsDto } from './dto/moderation.dto';

// @Injectable() tells nestjs that this class can be created by nestjs and given to other classes.
@Injectable()
// reads the activity log. rows are only ever added, never changed.
export class AdminActivityService {
  // the constructor receives the database connection.
  constructor(private readonly prisma: PrismaService) {}

  // one page of the log, newest first.
  async listActions(dto: ListActionsDto) {
    const params = getPaginationParams({ page: dto.page, limit: dto.limit });
    const where: Prisma.AdminActionWhereInput = { action: dto.action, targetType: dto.targetType };
    const [total, rows] = await Promise.all([
      this.prisma.adminAction.count({ where }),
      this.prisma.adminAction.findMany({
        where,
        // the id is given in order, so the newest action comes first.
        orderBy: { id: 'desc' },
        skip: params.skip,
        take: params.take,
        select: {
          id: true,
          action: true,
          targetType: true,
          targetId: true,
          details: true,
          createdAt: true,
          // safety: only the admin's id and name.
          admin: { select: { id: true, name: true } },
        },
      }),
    ]);
    // the log holds numbers only, so the words for each number are looked up now.
    const names = await this.findNames(rows);
    const items = rows.map((row) => ({ ...row, targetName: names.get(`${row.targetType}:${row.targetId}`) ?? null }));
    return paginated(items, params, total);
  }

  // gives a name or a title for the targets of one page. the key looks like "user:12".
  // one query per kind of target is used, so a long page does not mean many queries.
  // safety: only names and titles are read. message texts and emails are never read.
  private async findNames(rows: { targetType: string; targetId: bigint }[]) {
    const names = new Map<string, string>();
    // the ids of one kind of target.
    const idsOf = (type: string) => rows.filter((row) => row.targetType === type).map((row) => Number(row.targetId));
    // runs a query only when there is something to look for, then saves each answer.
    const collect = async <T extends { id: number | bigint }>(
      type: string,
      find: (ids: number[]) => Promise<T[]>,
      nameOf: (item: T) => string,
    ) => {
      const ids = idsOf(type);
      if (ids.length === 0) return;
      for (const item of await find(ids)) {
        names.set(`${type}:${item.id}`, nameOf(item));
      }
    };
    // "in" means "any of these ids". deleted rows are found too, because the log is history.
    const inIds = (ids: number[]) => ({ id: { in: ids } });

    await Promise.all([
      collect(
        'user',
        (ids) => this.prisma.user.findMany({ where: inIds(ids), select: { id: true, name: true } }),
        (user) => user.name,
      ),
      collect(
        'group',
        (ids) => this.prisma.group.findMany({ where: inIds(ids), select: { id: true, title: true } }),
        (group) => group.title,
      ),
      collect(
        'message',
        (ids) =>
          this.prisma.message.findMany({ where: inIds(ids), select: { id: true, user: { select: { name: true } } } }),
        (message) => `Message by ${message.user.name}`,
      ),
      collect(
        'post',
        (ids) =>
          this.prisma.groupPost.findMany({
            where: inIds(ids),
            select: { id: true, title: true, author: { select: { name: true } } },
          }),
        (post) => post.title || `Post by ${post.author.name}`,
      ),
      collect(
        'file',
        (ids) =>
          this.prisma.groupFile.findMany({ where: inIds(ids), select: { id: true, title: true, originalName: true } }),
        (file) => file.title || file.originalName,
      ),
      collect(
        'subject',
        (ids) => this.prisma.subject.findMany({ where: inIds(ids), select: { id: true, name: true } }),
        (subject) => subject.name,
      ),
      collect(
        'level',
        (ids) => this.prisma.level.findMany({ where: inIds(ids), select: { id: true, name: true } }),
        (level) => level.name,
      ),
    ]);
    return names;
  }
}
