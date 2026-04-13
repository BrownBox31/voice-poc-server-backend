import {
  IsNotEmpty,
  IsNumber,
  IsObject,
  IsString,
  IsBoolean,
  IsOptional,
} from 'class-validator';
class Checklist {
  @IsNotEmpty()
  @IsString()
  itemName: string;

  @IsNotEmpty()
  @IsString()
  itemDescription: string;

  @IsNotEmpty()
  @IsString()
  view: string;

  @IsNotEmpty()
  @IsBoolean()
  isParent: boolean;

  @IsNumber()
  @IsOptional()
  parentId: number;

  @IsString()
  group: string;

  @IsNotEmpty()
  @IsNumber()
  order: number;
}

export class CreateChecklistDto {
  @IsNotEmpty()
  @IsNumber()
  modelId: number;
  @IsObject({ each: true })
  checklist: Checklist[];
}

/**
 * item_name
 * description
 * modelId FK
 * view
 * parentId optional self reference
 * group part of group
 * order in group
 * checklistId
 */
