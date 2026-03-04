import { IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';

export class CreateWorklineDto {
  /**
   * line no
   * @example "1"
   */
  @IsNotEmpty()
  @IsNumber()
  lineNo: number;

  /**
   * line name
   * @example "assembly-line 1"
   */
  @IsOptional()
  @IsString()
  lineName: string;

  /**
   * line description
   * @example "assembly line 1 for engine block"
   */
  @IsOptional()
  @IsString()
  description: string;

  /**
   * work line status
   * @example "ACTIVE|INACTIVE"
   */
  @IsOptional()
  @IsString()
  active: string;

  /**
   * plant no
   * @example 1
   */
  @IsNumber()
  plantNo: number;
}
