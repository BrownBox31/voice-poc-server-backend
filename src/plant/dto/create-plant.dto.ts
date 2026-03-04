import { IsString } from 'class-validator';

export class CreatePlantDto {
  @IsString()
  name: string;

  @IsString()
  address: string;

  @IsString()
  description: string;
}
