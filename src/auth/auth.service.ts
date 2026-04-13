import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { LoginResponse } from './interface/response.login.interface';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcryptjs';
import { JwtService } from '@nestjs/jwt';
import { Workstation } from '@prisma/client';
import { AccessTokenPayload } from './interface/access.token.payload';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {}

  async signIn(
    email: string,
    password: string,
    workstation?: number,
  ): Promise<LoginResponse> {
    const user = await this.prisma.user.findUnique({
      where: {
        email: email,
      },
      include: {
        role: {
          include: {
            permission: true,
          },
          omit: {
            createdAt: true,
            updatedAt: true,
          },
        },
      },
      omit: {
        createdAt: true,
        updatedAt: true,
      },
    });
    if (!user) {
      throw new NotFoundException('user not found');
    }
    const validUser = await bcrypt.compare(password, user.password);
    //TODO: add station in token from where the login was initiated
    let validWorkstation = null;
    if (workstation) {
      validWorkstation = await this.prisma.workstation.findUnique({
        where: {
          id: workstation,
        },
      });
      if (!validWorkstation) {
        // throw new NotFoundException('Workstation not found');
        console.error('workstation not found');
      }
    }
    if (!validUser) {
      throw new UnauthorizedException(
        'Invalid username or password. Please try again',
      );
    }
    return this.generateTokens(user, validWorkstation);
  }

  generateTokens(
    user: {
      [x: string]: any;
    } & {
      id: number;
      email: string;
      firstName: string | null;
      lastName: string | null;
      roleId: number;
      company: number;
      // roleIdentifier: string;
    },
    workstation?: Workstation | null,
  ): { accessToken: string; refreshToken: string } | any {
    try {
      const payload: AccessTokenPayload = {
        userId: user.id,
        email: user.email,
        role: user.roleId,
        workstation: workstation?.id || null,
        companyId: user.company,
        roleIdentifier: user.role.identifier,
        // permissions: user.role.permission.map(
        //   (permission: {
        //     id: number;
        //     subject: string;
        //     actionId: number;
        //     role: number;
        //     action: {
        //       id: number;
        //       name: string;
        //     };
        //   }) => ({
        //     action: permission.action.name,
        //     subject: permission.subject,
        //   }),
        // ),
      };
      const accessToken = this.jwtService.sign(payload, {
        secret: this.configService.get('ACCESS_TOKEN_SECRET'),
        expiresIn: this.configService.get('ACCESS_TOKEN_EXPIRES_IN'),
      });

      const refreshToken = this.jwtService.sign(payload, {
        secret: this.configService.get('REFRESH_TOKEN_SECRET'),
        expiresIn: this.configService.get('REFRESH_TOKEN_EXPIRES_IN'),
      });

      if (!accessToken) {
        throw new Error('Token generation failed');
      }
      return { accessToken, refreshToken };
    } catch (err) {
      console.error('error in generate tokens', err);
    }
  }

  verifyToken(token: string, isAccessToken: boolean) {
    try {
      const secret: string | undefined = isAccessToken
        ? this.configService.get('ACCESS_TOKEN_SECRET')
        : this.configService.get('REFRESH_TOKEN_SECRET');
      return this.jwtService.verify(token, { secret });
    } catch (error) {
      console.log('error in verify token', error);
      throw new UnauthorizedException('Token verification failed', error);
    }
  }

  async validateRefreshToken(token: string): Promise<{
    // accessToken: string;
    refreshToken: string;
  }> {
    const decodedRefreshToken = this.jwtService.verify(token, {
      secret: this.configService.get('REFRESH_TOKEN_SECRET'),
    });

    if (!decodedRefreshToken || !decodedRefreshToken.userId) {
      throw new UnauthorizedException('Invalid token please login again');
    }

    const userId = decodedRefreshToken?.userId;
    const user = await this.prisma.user.findUnique({
      where: {
        id: userId,
      },
      include: {
        role: {
          include: {
            permission: true,
          },
          omit: {
            createdAt: true,
            updatedAt: true,
          },
        },
      },
      omit: {
        createdAt: true,
        updatedAt: true,
      },
    });
    if (!user) {
      throw new NotFoundException('User with given id not found');
    }
    return this.generateTokens(user);
  }

  async getUserPermissions(req: any) {
    const user:any = req.user;
    if (!user) throw new UnauthorizedException('user not found in request');

    try {
      console.log("req.user", req.user)
      const userPermissions = this.prisma.user.findUnique({
        where: {
          id: user.id,
          // id: 1
        },
        include: {
          role: {
            include: {
              permission: true,
            },
            omit: {
              createdAt: true,
              updatedAt: true,
            },
          },
        },
        omit: {
          createdAt: true,
          updatedAt: true,
          password: true,
          email: true,
          firstName: true,
          lastName: true
        },
      });

      if (!userPermissions) throw new NotFoundException('user not found');
      return userPermissions
    } catch (e) {
      return e;
    }
  }
}
