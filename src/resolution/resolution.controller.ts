import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Request,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ResolutionService } from './resolution.service';
import { UpdateResolutionDto } from './dto/update-resolution.dto';
import { JwtAuthGuard } from '../auth/guards/jwt.auth.guard';
import { PoliciesGuard } from '../auth/guards/policies.guard';
import { CheckPolicies } from '../auth/decorators/policy.decorator';
import {
  Action,
  Subjects,
} from '../casl/casl-ability.factory/casl-ability.factory';
import { Request as ExpressRequest } from 'express';
import { CreateResolutionTrailDto } from './dto/create-resolution-trail.dto';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { CreateResolutionDto } from './dto/create-resolution.dto';
import { UpdateCommentDto } from './dto/update-comment.dto';

@UseGuards(JwtAuthGuard, PoliciesGuard)
@Controller('resolution')
export class ResolutionController {
  constructor(private readonly resolutionService: ResolutionService) { }

  // TODO: add Resolution as CASL subject
  @CheckPolicies((ability) => ability.can(Action.create, Subjects.Inspection))
  @UseInterceptors(
    FileFieldsInterceptor([{ name: 'images' }, { name: 'resolutionAudio' }]),
  )
  @Post('create')
  create(
    @Body() createResolutionTrailDto: CreateResolutionTrailDto,
    @Request() req: ExpressRequest,
    @UploadedFiles()
    files: {
      images?: Express.Multer.File[];
      resolutionAudio?: Express.Multer.File;
    },
  ) {
    return this.resolutionService.createResolutionTrail(
      createResolutionTrailDto,
      req,
      files.images,
      files.resolutionAudio,
    );
  }

  @Post('create/issue')
  createTrailDescriptionOnly(
  @Body() dto: CreateResolutionDto,
  @Request() req: ExpressRequest,
) {
  return this.resolutionService.createIssueWithComment(dto, req);
}


  @Get()
  findAll() {
    return this.resolutionService.findAll();
  }

  @CheckPolicies((ability) => ability.can(Action.read, Subjects.Inspection))
  @Get('issues/:id')
  findOne(@Param('vin') vin: string, @Param('id') id: string) {
    return this.resolutionService.findOne(vin, +id);
  }

  // list all inspections

  // get issues for a specific vin
  @CheckPolicies((ability) => ability.can(Action.read, Subjects.Inspection))
  // TODO: add resolution as a subject for CASL
  @Get('issues/vin/:vin')
  findIssuesforVin(
    @Param('vin') vin: string,
    @Query() queryParams: Record<string, any>,
  ) {
    // , order = 'id', dir = 'asc'
    const { take = 200, skip = 0 } = queryParams;
    const parsedTake = Number(take);
    const parsedSkip = Number(skip);
    if (isNaN(parsedTake) || isNaN(parsedSkip)) {
      throw new BadRequestException('Invalid pagination parameters');
    }
    console.log('vin for this service is ', vin);
    return this.resolutionService.findIssuesForvin(vin, parsedTake, parsedSkip);
  }

  /**
   * get issues for vin POC implementation
   * @param id
   * @param updateResolutionDto
   * @param req
   */
  @CheckPolicies((ability) => ability.can(Action.read, Subjects.Inspection))
  @Get('issues/v2/vin/:vin')
  findIssuesForVinV2(
    @Param('vin') vin: string,
    @Query() queryParams: Record<string, any>,
  ) {
    const { take = 100, skip = 0 } = queryParams;
    const parsedTake = Number(take);
    const parsedSkip = Number(skip);
    if (isNaN(parsedTake) || isNaN(parsedSkip)) {
      throw new BadRequestException('Invalid pagination parameters');
    }
    console.log('vin for this service is ', vin);
    return this.resolutionService.findIssuesForvinV2(
      vin,
      parsedTake,
      parsedSkip,
    );
  }

  @Patch('issues/:id')
  update(
    @Param('id') id: string,
    @Body() updateResolutionDto: UpdateResolutionDto,
    @Request() req: ExpressRequest,
  ) {
    return this.resolutionService.update(+id, updateResolutionDto, req);
  }

  // @Delete(':id')
  // remove(@Param('id') id: string) {
  //   return this.resolutionService.remove(+id);
  // }

@Delete(':id')
async deleteIssue(@Param('id') id: string) {
  return this.resolutionService.softDeleteIssue(Number(id));
}

@Patch('issue/:inspectionIssueId/comment')
updateCommentByIssue(
  @Param('inspectionIssueId') inspectionIssueId: string,
  @Body() dto: UpdateCommentDto,
 // @Request() req: Request,
) {
  return this.resolutionService.updateCommentByInspectionIssueId(
    Number(inspectionIssueId),
    dto
  );
}

@Patch('issues/:id/rework-station')
updateReworkStation(
  @Param('id') id: string,
  @Body('reworkStationId') reworkStationId: number,
  @Request() req: ExpressRequest,
) {
  if (!reworkStationId) {
    throw new BadRequestException('reworkStationId is required');
  }

  return this.resolutionService.updateReworkStation(
    Number(id),
    Number(reworkStationId),
    req,
  );
}



  @CheckPolicies((ability) => ability.can(Action.read, Subjects.Inspection))
  @Get('issues/:id/trail')
  fetchIssueTrail(@Param('id') id: string) {
    const issueNo = Number(id);
    return this.resolutionService.fetchIssueTrail(issueNo);
  }
}

