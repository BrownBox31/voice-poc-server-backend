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
import { PlantService } from './plant.service';
import { CreatePlantDto } from './dto/create-plant.dto';
import { UpdatePlantDto } from './dto/update-plant.dto';
import { CheckPolicies } from '../auth/decorators/policy.decorator';
import {
  Action,
  Subjects,
} from '../casl/casl-ability.factory/casl-ability.factory';
import { JwtAuthGuard } from '../auth/guards/jwt.auth.guard';
import { PoliciesGuard } from '../auth/guards/policies.guard';
import { Request as ExpressRequest } from 'express';

@Controller('plant')
@UseGuards(JwtAuthGuard, PoliciesGuard)
export class PlantController {
  constructor(private readonly plantService: PlantService) {}

  // TODO: replace each subject in this controller with plant subject
  @CheckPolicies((ability) => ability.can(Action.create, Subjects.User))
  @Post('create')
  create(
    @Body() createPlantDto: CreatePlantDto,
    @Request() req: ExpressRequest,
  ) {
    return this.plantService.create(createPlantDto, req);
  }

  @Get('all')
  findAll() {
    return this.plantService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string, @Request() req: ExpressRequest) {
    try {
      return this.plantService.findOne(+id, req);
    } catch (error) {
      return error;
    }
  }

  @Patch('update/:id')
  update(@Param('id') id: string, @Body() updatePlantDto: UpdatePlantDto) {
    return this.plantService.update(+id, updatePlantDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.plantService.remove(+id);
  }
}
