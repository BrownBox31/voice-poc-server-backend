// import { PassportStrategy } from '@nestjs/passport';
// import { Injectable } from '@nestjs/common';
// import { Strategy, ExtractJwt } from 'passport-jwt';
// import { UnauthorizedException } from '@nestjs/common';
// import { ConfigService } from '@nestjs/config';
// import { reqUser } from '../../interfaces/req.user.interface';
//
// @Injectable()
// export class JwtStrategy extends PassportStrategy(Strategy) {
//   constructor(configService: ConfigService) {
//     super({
//       jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
//       ignoreExpiration: false,
//       secretOrKey: configService.getOrThrow<string>('ACCESS_TOKEN_SECRET'),
//     });
//   }
//
//   async validate(payload: any) {
//     if (!payload?.userId) {
//       throw new UnauthorizedException('invalid token payload');
//     }
//     console.log("payload", payload);
//     return {
//       id: payload.userId,
//       email: payload.email,
//       firstName: payload.firstName,
//       lastName: payload.lastName,
//       roleId: payload.roleId,
//       company: payload.company
//     };
//   }
// }
