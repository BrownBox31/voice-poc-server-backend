import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { CreateAuthDto } from './dto/create-auth.dto';
import { UpdateAuthDto } from './dto/update-auth.dto';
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

  create(createAuthDto: CreateAuthDto) {
    return 'This action adds a new auth';
  }

  findAll() {
    return `This action returns all auth`;
  }

  findOne(id: number) {
    return `This action returns a #${id} auth`;
  }

  update(id: number, updateAuthDto: UpdateAuthDto) {
    return `This action updates a #${id} auth`;
  }

  remove(id: number) {
    return `This action removes a #${id} auth`;
  }

  async signIn(
    email: string,
    password: string,
    workstation?: number,
  ): Promise<LoginResponse> {
    // try {
    console.log(
      'inside signin service username and password is',
      email,
      password,
    );
    // const user = await this.prisma.user.findUnique({
    //   where: {
    //     email: username,
    //   },
    // });
    const user = await this.prisma.user.findUnique({
      where: {
        email: email,
      },
      include: {
        role: {
          include: {
            permission: true,
          },
        },
        // companyId: true,
      },
    });
    console.dir(user, { depth: null });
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

  // catch (error) {
  //   console.log('error in signin service', error);
  //   throw new Error('Invalid username or password. Please try again');
  // }
  // }

  generateTokens(
    user: {
      [x: string]: any;
    } & {
      id: number;
      email: string;
      firstName: string | null;
      lastName: string | null;
      password: string;
      roleId: number;
      createdAt: Date;
      updatedAt: Date | null;
      company: number;
    },
    workstation?: Workstation | null,
  ): { accessToken: string; refreshToken: string } {
    // console.dir(user, { depth: null });
    const payload: AccessTokenPayload = {
      userId: user.id,
      email: user.email,
      role: user.roleId,
      workstation: workstation?.id || null,
      companyId: user.company,
      // permissions:
      //   user.role.permission.map(
      //     (permission: {
      //       id: number;
      //       subject: string;
      //       actionId: number;
      //       role: number;
      //       action: {
      //         id: number;
      //         name: string;
      //       };
      //     }) => ({
      //       action: permission.action.name,
      //       subject: permission.subject,
      //     }),
      //   ),
    };
    console.log('user in generate tokens is ', user);
    console.log('payload is ', payload);
    console.log(
      'access token secret',
      this.configService.get('ACCESS_TOKEN_SECRET'),
    );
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
    accessToken: string;
    refreshToken: string;
  }> {
    const decodedRefreshToken = this.jwtService.verify(token, {
      secret: this.configService.get('REFRESH_TOKEN_SECRET'),
    });

    if (!decodedRefreshToken || !decodedRefreshToken.userId) {
      throw new UnauthorizedException('Invalid token please login again');
    }

    const userId = decodedRefreshToken?.userId;
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User with given id not found');
    }
    return this.generateTokens(user);
  }
}
