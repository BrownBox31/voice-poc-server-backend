import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import { JsonWebTokenError, TokenExpiredError } from 'jsonwebtoken';
import { UserService } from '../../user/user.service';
import { ConfigService } from '@nestjs/config';
import { reqUser } from '../../interfaces/req.user.interface';
import { AccessTokenPayload } from '../interface/access.token.payload';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private jwtService: JwtService,
    private readonly userService: UserService,
    private readonly configService: ConfigService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request: Request = context.switchToHttp().getRequest();
    const token = this.extractTokenFromHeader(request);
    const ACCESS_TOKEN_SECRET: string | undefined = this.configService.get(
      'ACCESS_TOKEN_SECRET',
    );
    // console.log('request', request);
    // this is what actually decodes token
    if (!token) {
      throw new UnauthorizedException();
    }
    try {
      const payload: AccessTokenPayload = await this.jwtService.verifyAsync(
        token,
        {
          secret: this.configService.get('ACCESS_TOKEN_SECRET'),
        },
      );
      // request['user'] = payload;
      const user: reqUser | null =
        await this.userService.findIdWithRoleAndPermissions(
          Number(payload.userId),
        );
      if (!user) {
        throw new UnauthorizedException('User not found');
      }
      // if (typeof user.id === 'string') {
      //   user.id = parseInt(user.id, 10); // Convert user.id to a number if it's a string
      // }
      request['user'] = user;
    } catch (error) {
      if (error instanceof TokenExpiredError) {
        console.log('token expired');
        throw new UnauthorizedException('Token expired');
      }
      if (error instanceof JsonWebTokenError) {
        throw new UnauthorizedException('Invalid token');
      }
    }
    return true;
  }

  private extractTokenFromHeader(request: Request): string | undefined {
    const [type, token] = request.headers.authorization?.split(' ') ?? [];
    return type === 'Bearer' ? token : undefined;
  }
}
