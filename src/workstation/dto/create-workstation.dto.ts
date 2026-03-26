import { IsNotEmpty, IsNumber, IsString } from 'class-validator';

export class CreateWorkstationDto {
  @IsNotEmpty()
  @IsNumber()
  worklineId: number;

  @IsNotEmpty()
  @IsNumber()
  stationNo: number;

  @IsNotEmpty()
  @IsString()
  stationName: string;

  @IsNotEmpty()
  @IsNumber()
  order: number;

  @IsNotEmpty()
  @IsString()
  status: string;
}
