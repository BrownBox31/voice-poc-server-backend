import { PartialType } from '@nestjs/swagger';
import { CreateDefectmasterDto } from './create-defectmaster.dto';
import { IsArray, IsNotEmpty, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class UpdateDefectmasterDto extends PartialType(CreateDefectmasterDto) {
  @IsOptional()
  @IsNotEmpty()
  @IsString()
  defectName?: string;

  @IsOptional()
  @Min(1)
  @IsNumber()
  reworkStationId?: number;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  mispronouncedWords?: string[];
}
