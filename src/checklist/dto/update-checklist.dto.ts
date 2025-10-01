import {
  IsNotEmpty,
  IsNumber,
  IsString,
  IsBoolean,
  IsOptional,
} from 'class-validator';

export class UpdateChecklistDto {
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
}
