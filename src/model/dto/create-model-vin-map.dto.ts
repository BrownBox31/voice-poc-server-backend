import { IsArray, IsNotEmpty, IsNumber, IsString } from 'class-validator';

export class CreateModelVinMapDto {
  /**
   * array of vin number to map
   * @example ['1HGCM82633A123456',4Y1SL65848Z411439]
   */
  @IsNotEmpty()
  @IsArray()
  @IsString({ each: true })
  vins: string[];

  /**
   * model Primary key
   * @example 1
   */
  @IsNotEmpty()
  @IsNumber()
  modelId: number;
}
