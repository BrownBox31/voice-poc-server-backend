import { Controller, Get, Query } from '@nestjs/common';
import { AnalyticsService } from './analytics.service';

@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

@Get('defect-counts')
async getDefectCounts(
  @Query('page') page = '1',
  @Query('limit') limit = '20',
  @Query('search') search = '',
) {
  const result =
    await this.analyticsService.getDefectCountsPaginated(
      Number(page),
      Number(limit),
      search,
    );

  return {
    success: true,
    data: result.data,
    meta: result.meta,
  };
}


  @Get('comment-counts')
async getCommentCounts(
  @Query('page') page = '1',
  @Query('limit') limit = '20',
  @Query('search') search?: string,
) {
  const result = await this.analyticsService.getCommentCountsPaginated(
    Number(page),
    Number(limit),
    search,
  );

  return {
    success: true,
    ...result,
  };
}

}
