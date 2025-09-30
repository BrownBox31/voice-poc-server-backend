// import {
//   Injectable,
//   NestMiddleware,
//   UnauthorizedException,
// } from '@nestjs/common';
// import { Request, Response, NextFunction } from 'express';
// import { UserService } from '../user/user.service';
// import { JwtService } from '@nestjs/jwt';
// import { ConfigService } from '@nestjs/config';
// import { reqUser } from '../interfaces/req.user.interface';
//
// @Injectable()
// export class AttachUserMiddleware implements NestMiddleware {
//   constructor(
//     private readonly userService: UserService,
//     private readonly jwtService: JwtService,
//     private readonly configService: ConfigService,
//   ) {}
//
//   async use(req: Request & { user?: any }, res: Response, next: NextFunction) {
//     try {
//       console.log("incoming request", req)
//       const authHeader = req.headers.authorization;
//       if (!authHeader || !authHeader.startsWith('Bearer')) {
//         console.warn('No authorization header found');
//         return next();
//       }
//
//       const token = authHeader.split(' ')[1];
//       // this is what performs validate on jwt token
//       const decodedToken: reqUser = this.jwtService.verify(token, {
//         secret: this.configService.getOrThrow<string>('ACCESS_TOKEN_SECRET'),
//       });
//
//       if (!decodedToken || !decodedToken.userId) {
//         throw new UnauthorizedException('Invalid token');
//       }
//
//       const user: reqUser | null =
//         await this.userService.findIdWithRoleAndPermissions(
//           decodedToken.userId,
//         );
//       if (!user) {
//         return next();
//       }
//       req.user = user;
//       return next();
//     } catch (error) {
//       console.log('error in attach user middleware', error);
//       return next();
//     }
//   }
// }
