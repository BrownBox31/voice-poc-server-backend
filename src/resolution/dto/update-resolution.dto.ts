import { PartialType } from '@nestjs/swagger';
import { CreateResolutionDto } from './create-resolution.dto';
import { IsString, IsOptional } from 'class-validator';

export class UpdateResolutionDto extends PartialType(CreateResolutionDto) {
  @IsOptional()
  @IsString()
  status: string;

  @IsOptional()
  @IsString()
  issueDescription: string;

  @IsOptional()
  @IsString()
  comments: string;
}
