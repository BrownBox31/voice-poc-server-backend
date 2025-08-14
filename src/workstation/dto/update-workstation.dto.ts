import { PartialType } from '@nestjs/swagger';
import { CreateWorkstationDto } from './create-workstation.dto';

export class UpdateWorkstationDto extends PartialType(CreateWorkstationDto) {}
