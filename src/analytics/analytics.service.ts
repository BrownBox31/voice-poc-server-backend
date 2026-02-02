import {
    Injectable,
    InternalServerErrorException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
//import { DefectCountDto } from './dto/defect-count.dto';

@Injectable()
export class AnalyticsService {
    constructor(private readonly prisma: PrismaService) { }


async getCommentCountsPaginated(
  page = 1,
  limit = 20,
  search?: string,
) {
  try {
    const offset = (page - 1) * limit;
    const searchValue =
      search && search.trim().length > 0 ? search.trim() : null;

    const rows = await this.prisma.$queryRaw<
      {
        comment: string;
        comment_count: number;
        total_count: bigint; // 👈 IMPORTANT
      }[]
    >`
      SELECT * FROM public.get_comment_counts_paginated(
        ${limit},
        ${offset},
        ${searchValue}
      )
    `;

    const total = rows.length
      ? Number(rows[0].total_count)
      : 0;

    return {
      data: rows.map(r => ({
        comment: r.comment,
        comment_count: r.comment_count,
      })),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  } catch (error) {
    console.error('DB ERROR:', error);
    throw new InternalServerErrorException(
      'Failed to fetch paginated comment counts',
    );
  }
}
async getDefectCountsPaginated(
  page = 1,
  limit?: number,
  search?: string,
) {
  const safeLimit =
    limit && limit > 0 ? limit : null;

  const offset =
    safeLimit ? (page - 1) * safeLimit : 0;

  const rows = await this.prisma.$queryRaw<any[]>`
    SELECT * FROM public.get_defect_counts_paginated(
      ${safeLimit},
      ${offset},
      ${search ?? null}
    )
  `;

  const total = rows.length
    ? Number(rows[0].total_count)
    : 0;

  return {
    data: rows.map(r => ({
      day: r.day,
      comment: r.comment,
      defect_count: r.defect_count,
    })),
    meta: {
      page,
      limit: safeLimit,
      total,
      totalPages: safeLimit
        ? Math.ceil(total / safeLimit)
        : 1,
    },
  };
}

}
