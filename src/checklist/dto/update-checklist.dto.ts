import {
  IsNotEmpty,
  IsNumber,
  IsObject,
  IsString,
  IsBoolean,
  IsOptional,
} from 'class-validator';

export class UpdateChecklistDto {
  // @IsNotEmpty()
  // @IsNumber()
  // modelId: number;

  @IsNotEmpty()
  @IsString()
  @IsOptional()
  itemName: string;

  @IsNotEmpty()
  @IsString()
  @IsOptional()
  itemDescription: string;

  @IsNotEmpty()
  @IsString()
  @IsOptional()
  view: string;

  @IsNotEmpty()
  @IsBoolean()
  @IsOptional()
  isParent: boolean;

  @IsNumber()
  @IsOptional()
  parentId: number;

  // @IsNotEmpty()
  @IsString()
  @IsOptional()
  group: string;

  @IsNotEmpty()
  @IsNumber()
  @IsOptional()
  order: number;

  @IsNumber()
  @IsOptional()
  modelId: number;

  // @IsNumber()
  // checklistId: number;
}
