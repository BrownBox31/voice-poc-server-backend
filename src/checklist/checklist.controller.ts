import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Request,
  UseGuards,
} from '@nestjs/common';
import { ChecklistService } from './checklist.service';
import { CreateChecklistDto } from './dto/create-checklist.dto';
import { UpdateChecklistDto } from './dto/update-checklist.dto';
import { JwtAuthGuard } from '../auth/guards/jwt.auth.guard';
import { PoliciesGuard } from '../auth/guards/policies.guard';
import { CheckPolicies } from '../auth/decorators/policy.decorator';
import {
  Action,
  Subjects,
} from '../casl/casl-ability.factory/casl-ability.factory';
import { Request as ExpressRequest } from 'express';
import { CreateChecklistItemDto } from './dto/create-checklist-item.dto';
import { Query } from '@nestjs/common';

@UseGuards(JwtAuthGuard, PoliciesGuard)
@Controller('checklist')
export class ChecklistController {
  constructor(private readonly checklistService: ChecklistService) {}

  /**
   * Create a new checklist with items
   * @param createChecklistDto
   * @param req
   */
  @CheckPolicies((ability) => ability.can(Action.create, Subjects.Checklist))
  @Post('create')
  create(
    @Body() createChecklistDto: CreateChecklistDto,
    @Request() req: ExpressRequest,
  ) {
    return this.checklistService.create(createChecklistDto, req);
  }

  /**
   * create a new item dependant or independant of a checklist
   * @param createChecklistItemDto
   * @param req
   */
  @CheckPolicies((ability) => ability.can(Action.create, Subjects.Checklist))
  @Post('item/create')
  createChecklistItem(
    @Body() createChecklistItemDto: CreateChecklistItemDto,
    @Request() req: ExpressRequest,
  ) {
    try {
      return this.checklistService.createSingleChecklistItem(
        createChecklistItemDto,
        req,
      );
    } catch (error) {
      return error;
    }
  }

  /**
   * not implemented yet
   */
  @CheckPolicies((ability) => ability.can(Action.read_all, Subjects.Checklist))
  @Get('all')
  findAll() {
    return this.checklistService.findAll();
  }

  /**
   * fetch checklist for a particular model
   * @param modelId
   * @QueryParam view
   */
  // @CheckPolicies((ability) => ability.can(Action.read, Subjects.Checklist))
  // @Get(':modelId')
  // findOne(@Param('modelId') modelId: string, @Query('view') view: string) {
  //   return this.checklistService.findOne(+modelId, view);
  // }
  @CheckPolicies((ability) => ability.can(Action.read, Subjects.Checklist))
  @Get(':modelId')
  findOne(@Param('modelId') modelId: string, @Query('view') view?: string) {
    console.log('at 88', modelId);
    return this.checklistService.findOne(modelId, view);
  }

  /**
   * update a checklist item
   * @param id
   * @param updateChecklistDto
   * @param req
   *
   * currently only allows updating a single checklist item
   */
  @CheckPolicies((ability) => ability.can(Action.update, Subjects.Checklist))
  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateChecklistDto: UpdateChecklistDto,
    @Request() req: ExpressRequest,
  ) {
    return this.checklistService.updateChecklistItem(
      +id,
      updateChecklistDto,
      req,
    );
  }

  /**
   * proof of concept for websocket implementation
   * @param id
   * @param modelid
   */
  // endpoint for TV display with image superimposed with checklist items
  @CheckPolicies((ability) => ability.can(Action.read, Subjects.Checklist))
  @Get('tv/:id/checklist/model/:modelid')
  getChecklistItemsForTV(
    @Param('id') id: string,
    @Query('modelid') modelid: string,
  ) {
    try {
      // Unimplemented
      return 0;
    } catch (error) {
      return error;
    }
  }
  @CheckPolicies((ability) => ability.can(Action.delete, Subjects.Checklist))
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.checklistService.remove(+id);
  }
}
