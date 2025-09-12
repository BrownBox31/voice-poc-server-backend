// import {
//   IsNotEmpty,
//   IsNumber,
//   IsString,
//   IsBoolean,
// IsOptional} from 'class-validator';

export class CreateGroupInspectionDto {
  // @IsOptional()
  // @IsNumber()
  // checklistItemId: number;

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

  group: string;
}
