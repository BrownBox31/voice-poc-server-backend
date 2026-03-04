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
import { WorkstationService } from './workstation.service';
import { CreateWorkstationDto } from './dto/create-workstation.dto';
import { UpdateWorkstationDto } from './dto/update-workstation.dto';
import { JwtAuthGuard } from '../auth/guards/jwt.auth.guard';
import { PoliciesGuard } from '../auth/guards/policies.guard';
import { CheckPolicies } from '../auth/decorators/policy.decorator';
import {
  Action,
  Subjects,
} from '../casl/casl-ability.factory/casl-ability.factory';
import { Request as ExpressRequest } from 'express';

@Controller('workstation')
@UseGuards(JwtAuthGuard, PoliciesGuard)
export class WorkstationController {
  constructor(private readonly workstationService: WorkstationService) {}

  @CheckPolicies((ability) => ability.can(Action.create, Subjects.Workstation))
  @Post('create')
  create(
    @Body() createWorkstationDto: CreateWorkstationDto,
    @Request() req: ExpressRequest,
  ) {
    try {
      return this.workstationService.create(createWorkstationDto, req);
    } catch (error) {
      return error;
    }
  }

  @CheckPolicies((ability) =>
    ability.can(Action.read_all, Subjects.Workstation),
  )
  @Get('all')
  findAll(@Query() queryParams: Record<string, any>) {
    try {
      let take: number = 200;
      let skip: number = 0;
      if (queryParams.take) {
        take = Number(queryParams.take);
      }
      if (queryParams.skip) {
        skip = Number(queryParams.skip);
      }
      return this.workstationService.findAll(skip, take);
    } catch (error) {
      return error;
    }
  }

  @CheckPolicies((ability) => ability.can(Action.read, Subjects.Workstation))
  @Get(':id')
  findOne(@Param('id') id: string) {
    try {
      return this.workstationService.findOne(+id);
    } catch (error) {
      return error;
    }
  }

  @CheckPolicies((ability) => ability.can(Action.update, Subjects.Workstation))
  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateWorkstationDto: UpdateWorkstationDto,
    @Request() req: ExpressRequest,
  ) {
    try {
      return this.workstationService.update(+id, updateWorkstationDto, req);
    } catch (error) {
      return error;
    }
  }

  @CheckPolicies((ability) => ability.can(Action.delete, Subjects.Workstation))
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.workstationService.remove(+id);
  }
}
