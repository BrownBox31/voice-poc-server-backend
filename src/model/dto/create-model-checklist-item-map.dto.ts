import {
  IsNotEmpty,
  IsString,
  IsNumber,
  IsArray,
  IsObject,
  IsOptional,
} from 'class-validator';

class ChecklistMapItem {
  @IsNotEmpty()
  @IsNumber()
  checklistItemId: number;

  @IsNotEmpty()
  @IsNumber()
  xCord: number;

  @IsNotEmpty()
  @IsNumber()
  yCord: number;

  // @IsNotEmpty()
  // @IsString()
  // view: string;

  @IsOptional()
  @IsString()
  color?: string;
}

export class CreateModelChecklistItemMapDto {
  @IsNotEmpty()
  @IsNumber()
  modelId: number;

  @IsNotEmpty()
  @IsString()
  view: string;

  @IsNotEmpty()
  @IsArray()
  @IsObject({ each: true })
  checklistItems: ChecklistMapItem[];
}
