// import {
//   IsNotEmpty,
//   IsNumber,
//   IsString,
//   IsBoolean,
// IsOptional} from 'class-validator';

export class CreatePassOrFailedInspectionDto {
  // @IsOptional()
  // @IsNumber()
  checklistItemId: number;

  // @IsBoolean()
  // @IsNotEmpty()
  inspectionResult: string;

  // @IsNumber()
  // @IsNotEmpty()
  workstationId: number;

  // @IsString()
  // @IsNotEmpty()
  vinNumber: string;

  // @IsNotEmpty()
  // @IsBoolean()
  // passed: boolean;

  view: string;
}
