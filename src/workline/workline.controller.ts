import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Request,
  UseGuards,
} from '@nestjs/common';
import { WorklineService } from './workline.service';
import { CreateWorklineDto } from './dto/create-workline.dto';
import { JwtAuthGuard } from '../auth/guards/jwt.auth.guard';
import { PoliciesGuard } from '../auth/guards/policies.guard';
import { CheckPolicies } from '../auth/decorators/policy.decorator';
import {
  Action,
  Subjects,
} from '../casl/casl-ability.factory/casl-ability.factory';
import { Request as ExpressRequest } from 'express';
import { UpdateWorklineDto } from './dto/update-workline.dto';
import { BadRequestException, UnauthorizedException } from '@nestjs/common';

@Controller('workline')
@UseGuards(JwtAuthGuard, PoliciesGuard)
export class WorklineController {
  constructor(private readonly worklineService: WorklineService) {}

  @CheckPolicies((ability) => ability.can(Action.create, Subjects.Workline))
  @Post('create')
  create(
    @Body() createWorklineDto: CreateWorklineDto,
    @Request() req: ExpressRequest,
  ) {
    try {
      return this.worklineService.create(createWorklineDto, req);
    } catch (error) {
      return error;
    }
  }

  @CheckPolicies((ability) => ability.can(Action.read_all, Subjects.Workline))
  @Get('all')
  findAll(
    @Query() queryParams: Record<string, any>,
    @Request() req: ExpressRequest,
  ) {
    try {
      let take = 200;
      let skip = 0;
      if (queryParams.take) {
        take = Number(queryParams.take);
      }
      if (queryParams.skip) {
        skip = Number(queryParams.skip);
      }
      if (!queryParams.plant) {
        throw new BadRequestException('plant id is required');
      }
      const plantId = Number(queryParams.plant);
      return this.worklineService.findAll(req, skip, take, plantId);
    } catch (error) {
      return error;
    }
  }

  @CheckPolicies((ability) => ability.can(Action.read, Subjects.Workline))
  @Get(':id')
  findOne(@Param('id') id: string, @Request() req: ExpressRequest) {
    try {
      return this.worklineService.findOne(req, +id);
    } catch (error) {
      return error;
    }
  }

  @CheckPolicies((ability) => ability.can(Action.update, Subjects.Workline))
  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateWorklineDto: UpdateWorklineDto,
    @Request() req: ExpressRequest,
  ) {
    return this.worklineService.update(+id, updateWorklineDto, req);
  }

  @CheckPolicies((ability) => ability.can(Action.delete, Subjects.Workline))
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.worklineService.remove(+id);
  }
}
