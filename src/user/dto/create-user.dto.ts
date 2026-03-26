import { IsString, IsEmail, MinLength, IsNumber } from 'class-validator';
import { IsEqualTo } from 'src/decorators/matching.field.decorator';

export class CreateUserDto {
  @IsString()
  'firstName': string;

  @IsString()
  'lastName': string;

  @IsEmail()
  'email': string;

  @IsString()
  @MinLength(8)
  'password': string;

  @IsString()
  @IsEqualTo('password')
  confirmPassword: string;

  @IsNumber()
  'roleId': number;

  @IsNumber()
  'companyId': number;
}
