import { IsNotEmpty, IsString } from 'class-validator';

export class CreateModelDto {
  /**
   * Model name
   * @exmaple "Fireblade"
   */
  @IsNotEmpty() @IsString() modelName: string;

  // @IsString()
  // modelDescription: string;

  /**
   * Model maker
   * @exmaple "Honda"
   */
  @IsNotEmpty() @IsString() modelMaker: string;

  /**
   * Model code
   * @exmaple "CBR1000RR"
   */
  @IsNotEmpty() @IsString() modelCode: string;

  /**
   * Model year
   * @exmaple "2010"
   */
  @IsNotEmpty()
  // @IsDate()
  //TODO: find a better way to handle dates in validation
  modelYear: Date;

  // @IsNotEmpty()
  // companyId: number;
}
