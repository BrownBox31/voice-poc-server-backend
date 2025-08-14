import {
  IsBoolean,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';

export class CreateChecklistItemDto {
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

  @IsString()
  group: string;

  @IsNotEmpty()
  @IsNumber()
  order: number;

  @IsNumber()
  @IsOptional()
  modelId: number;

  @IsNumber()
  @IsOptional()
  parentId: number;
}
