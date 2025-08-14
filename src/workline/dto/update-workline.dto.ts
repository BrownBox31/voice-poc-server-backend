import { PartialType } from '@nestjs/mapped-types';
import { CreateWorklineDto } from './create-workline.dto';

export class UpdateWorklineDto extends PartialType(CreateWorklineDto) {}
