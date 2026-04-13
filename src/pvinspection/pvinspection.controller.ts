import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Request,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from 'src/auth/guards/jwt.auth.guard';
import { PoliciesGuard } from 'src/auth/guards/policies.guard';
import { PvinspectionService } from './pvinspection.service';
import { CheckPolicies } from 'src/auth/decorators/policy.decorator';
import {
  Action,
  Subjects,
} from '../casl/casl-ability.factory/casl-ability.factory';
import { CreatePVInspectionDto } from './dto/create-pvinspection.dto';
import { Request as ExpressRequest } from 'express';

@Controller('pvinspection')
@UseGuards(JwtAuthGuard, PoliciesGuard)
export class PvinspectionController {
  constructor(private readonly pvinspectionService: PvinspectionService) {}

  @CheckPolicies((ability) => ability.can(Action.create, Subjects.Pvinspection))
  @Post('create')
  create(
    @Body() createPVInspectionDto: CreatePVInspectionDto,
    @Request() req: ExpressRequest,
  ) {
    console.log(req.user);

    try {
      return this.pvinspectionService.create(createPVInspectionDto, req);
    } catch (error) {
      return error;
    }
  }

  @CheckPolicies((ability) => ability.can(Action.read, Subjects.Pvinspection))
  @Get(':vinNumber')
  findOne(@Param('vinNumber') vinNumber: string) {
    try {
      return this.pvinspectionService.findOne(vinNumber);
    } catch (error) {
      return error;
    }
  }

  @Get('check/:vin')
async checkVin(@Param('vin') vin: string) {
    return this.pvinspectionService.checkVinExists(vin);
}

}
 