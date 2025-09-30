// import { PassportStrategy } from '@nestjs/passport';
// import { Injectable, UnauthorizedException } from '@nestjs/common';
// import { ExtractJwt, Strategy } from 'passport-jwt';
// import { ConfigService } from '@nestjs/config';
// import { reqUser } from '../interfaces/req.user.interface';
//
// @Injectable()
// export class JwtStrategy extends PassportStrategy(Strategy) {
//   constructor(readonly configService: ConfigService) {
//     super({
//       jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
//       ignoreExpiration: false,
//       secretOrKey: configService.getOrThrow('ACCESS_TOKEN_SECRET'),
//     });
//   }
//
//   // TODO: replace this reqUser with actual token paylaod's user
//   //  because this one is extended based on prisma user model
//   async validate(payload: any): Promise<reqUser> {
//     // try {
//     console.log('inside validate payload');
//     if (!payload) {
//       throw new UnauthorizedException('invalid token payload');
//     }
//     return {
//       // define a type for payload to avoid eslint issues
//       id: payload.userId,
//       email: payload.email,
//       roleId: payload.role,
//       firstName: payload.firstName,
//       lastName: payload.lastName,
//       company: payload.company,
//     };
//     // }
//   }
// }
