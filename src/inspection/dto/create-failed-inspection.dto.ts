import { IsNotEmpty, IsNumber, IsString, IsBoolean } from 'class-validator';

export class CreateFailedInspectionDto {
  // @IsNotEmpty()
  // @IsNumber()
  checklistItemId: number;

  // @IsNotEmpty()
  // @IsBoolean()
  inspectionResult: boolean;

  // @IsNotEmpty()
  // @IsNumber()
  workstationId: number;

  // @IsNotEmpty()
  // @IsString()
  vinNumber: string;

  // This should be generated from the recorded audio file
  // issueDescription: string;
}
