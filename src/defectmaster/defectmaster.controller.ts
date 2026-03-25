import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  Request,
  UseGuards,
} from '@nestjs/common';
import { DefectmasterService } from './defectmaster.service';
import { CreateDefectmasterDto } from './dto/create-defectmaster.dto';
import { UpdateDefectmasterDto } from './dto/update-defectmaster.dto';
import { CheckPolicies } from 'src/auth/decorators/policy.decorator';
import {
  Action,
  Subjects,
} from '../casl/casl-ability.factory/casl-ability.factory';
import { Request as ExpressRequest } from 'express';
import { JwtAuthGuard } from 'src/auth/guards/jwt.auth.guard';
import { PoliciesGuard } from 'src/auth/guards/policies.guard';

@Controller('defectmaster')
@UseGuards(JwtAuthGuard, PoliciesGuard)
export class DefectmasterController {
  constructor(private readonly defectmasterService: DefectmasterService) {}

  @CheckPolicies((ability) => ability.can(Action.create, Subjects.DefectMaster))
  @Post('create')
  create(
    @Body() createDefectmasterDto: CreateDefectmasterDto,
    @Request() req: ExpressRequest,
  ) {
    try {
      return this.defectmasterService.create(createDefectmasterDto, req);
    } catch (error) {
      throw error;
    }
  }

  @CheckPolicies((ability) =>
    ability.can(Action.read_all, Subjects.DefectMaster),
  )
  @Get('all')
  findAll(@Query() queryParams: Record<string, any>) {
    try {
      let page: number = 1;
      let pageSize: number = 50;
      let search: string = '';

      if (queryParams.page) {
        page = Number(queryParams.page);
      }

      if (queryParams.pageSize) {
        pageSize = Number(queryParams.pageSize);
      }

      if (queryParams.search) {
        search = queryParams.search.trim();
      }

      return this.defectmasterService.findAll(page, pageSize, search);
    } catch (error) {
      throw error;
    }
  }

  @CheckPolicies((ability) => ability.can(Action.update, Subjects.DefectMaster))
  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateDefectmasterDto: UpdateDefectmasterDto,
    @Request() req: ExpressRequest,
  ) {
    try {
      return this.defectmasterService.update(+id, updateDefectmasterDto, req);
    } catch (error) {
      throw error;
    }
  }

  @CheckPolicies((ability) => ability.can(Action.delete, Subjects.DefectMaster))
  @Delete(':id')
  remove(@Param('id') id: string, @Request() req: ExpressRequest) {
    return this.defectmasterService.softDeleteDefect(+id, req);
  }
}
