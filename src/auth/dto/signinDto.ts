import { IsString, IsNumber, IsOptional } from 'class-validator';

export class signinDto {
  @IsString()
  email: string;

  @IsString()
  password: string;

  @IsNumber()
  @IsOptional()
  workstation?: number;
}
