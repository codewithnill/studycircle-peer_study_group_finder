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
    return paginated(rows, params, total);
  }
}
