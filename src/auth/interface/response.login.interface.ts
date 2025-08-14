import { ApiProperty } from '@nestjs/swagger';

export class LoginResponse {
  @ApiProperty()
  accessToken: string;
  // idToken: string;
  @ApiProperty()
  refreshToken: string;
}
