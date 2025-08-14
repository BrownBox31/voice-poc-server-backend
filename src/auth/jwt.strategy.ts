import { PassportStrategy } from '@nestjs/passport';
import { Injectable } from '@nestjs/common';
import { Strategy, ExtractJwt } from 'passport-jwt';
import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(readonly configService: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.getOrThrow('ACCESS_TOKEN_SECRET'),
    });
  }

  async validate(payload: any) {
    // try {
    console.log('inside validate payload');
    if (!payload) {
      throw new UnauthorizedException('invalid token payload');
    }
    return {
      // define a type for payload to avoid eslint issues
      userId: payload.userId,
      email: payload.email,
      role: payload.role,
    };
    // }
  }
}
