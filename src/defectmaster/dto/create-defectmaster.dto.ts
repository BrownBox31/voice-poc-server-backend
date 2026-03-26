import {
  IsArray,
  IsBoolean,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';

export class CreateDefectmasterDto {
  @IsNotEmpty()
  @IsString()
  defectName: string;

  @IsNotEmpty()
  @IsNumber()
  reworkStationId: number;

  @IsBoolean()
  @IsOptional()
  isDeleted: boolean;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  mispronouncedWords?: string[];
}
