import {
  IsNotEmpty,
  IsNumber,
  IsString,
  IsBoolean,
  IsOptional,
  IsArray,
  IsObject,
} from 'class-validator';
import { ParseIntPipe } from '@nestjs/common';

class InspectionChecklistItem {
  @IsNotEmpty()
  @IsNumber()
  checklistItemId: number;

  @IsNotEmpty()
  @IsBoolean()
  // @IsOptional()
  inspectionResult: boolean;

  // @IsOptional()

  // @IsOptional()
  // @IsString()
  // issueDescription?: string;

  // @IsOptional()
  // @IsString()
  // issueImageUrl?: string;
}

export class CreatePassedInspectionDto {
  // @IsOptional()
  // @IsNumber()
  // checklistItemId?: number;

  // @IsBoolean()
  // @IsNotEmpty()
  // inspectionResult?: boolean;

  @IsNumber()
  @IsNotEmpty()
  workstationId: number;

  @IsString()
  @IsNotEmpty()
  vinNumber: string;

  // @IsNotEmpty()
  // @IsBoolean()
  // passed: boolean;

  // @IsOptional()
  // @IsString()
  // failureReason?: string;

  // @IsOptional()
  // @IsString()
  issueDescription?: string;

  // @IsOptional()
  // @IsArray()
  // @IsObject({ each: true })
  checklistItems: InspectionChecklistItem[];
}

export class SampleDto {
  name: string;
}
