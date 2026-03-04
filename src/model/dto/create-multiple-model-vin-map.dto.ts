import {
  IsArray,
  IsNotEmpty,
  IsNumber,
  IsObject,
  IsString,
} from 'class-validator';

class ModelVinMap {
  @IsNumber()
  @IsNotEmpty() /**
   * model Primary key
   * @example 1
   */
  modelId: number;

  @IsArray()
  @IsNotEmpty()
  @IsString({ each: true }) /**
   * array of vin number to map
   * @example ['1HGCM82633A123456',4Y1SL65848Z411439]
   */
  vins: string[];
}

/**
 * @example
 * {
 *  modelVinMaps: [
 *    {
 *      modelId: 1,
 *      vins: ['1HGCM82633A123456',4Y1SL65848Z411439]
 *    }
 *  ]
 * }
 *
 */
export class CreateMultipleModelVinMapDto {
  @IsArray()
  @IsNotEmpty()
  @IsObject({ each: true })
  modelVinMaps: ModelVinMap[];
}
