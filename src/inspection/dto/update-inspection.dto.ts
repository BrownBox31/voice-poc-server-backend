import { PartialType } from '@nestjs/swagger';
import { CreatePassedInspectionDto } from './create-passed-inspection.dto';

export class UpdateInspectionDto extends PartialType(
  CreatePassedInspectionDto,
) {}
