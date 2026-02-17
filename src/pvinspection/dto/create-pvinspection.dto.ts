import { IsNotEmpty, IsNumber, IsString } from 'class-validator';

export class CreatePVInspectionDto {
  @IsNotEmpty()
  @IsString()
  engineNumber: string;

  @IsNotEmpty()
  @IsString()
  material: string;

  @IsNotEmpty()
  @IsNumber()
  smoke: number;

  @IsNotEmpty()
  @IsNumber()
  hcPpm: number;

  @IsNotEmpty()
  @IsString()
  vinNumber: string;
}
 