import { IsInt, IsNotEmpty, IsString, Min, Length } from 'class-validator';

export class CreateResolutionDto {
  @IsInt()
  @Min(1)
  inspectionId: number;

  @IsString()
  @IsNotEmpty()
  vin: string;

  @IsString()
  @IsNotEmpty()
  issueDescription: string;
}


