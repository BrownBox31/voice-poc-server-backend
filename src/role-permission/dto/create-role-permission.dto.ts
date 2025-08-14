import { IsString, IsNumber, IsArray } from 'class-validator';

export class CreateRolePermissionDto {
  @IsString()
  roleName: string;

  @IsArray()
  actionIds: number[];

  @IsString()
  subject: string;
}
