import {
  Controller,
  Post,
  Body,
  NotFoundException,
  UnauthorizedException,
  Get,
  Request, UseGuards,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { signinDto } from './dto/signinDto';
import { HttpException, HttpStatus } from '@nestjs/common';
import { LoginResponse } from './interface/response.login.interface';
import { Request as ExpressRequest} from 'express';
import {JwtAuthGuard} from "./guards/jwt.auth.guard";

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  async signIn(@Body() signInDto: signinDto): Promise<LoginResponse> {
    console.log('inside login');
    try {
      return await this.authService.signIn(
        signInDto.email,
        signInDto.password,
        signInDto.workstation,
        //   TODO: add companyID if required
      );
    } catch (error) {
      console.log('caught the error', error);
      if (error instanceof NotFoundException) {
        throw new HttpException(
          {
            status: HttpStatus.NOT_FOUND,
            error: 'User not found',
          },
          HttpStatus.NOT_FOUND,
          {
            cause: error,
          },
        );
      } else if (error instanceof UnauthorizedException) {
        throw new HttpException(
          {
            status: HttpStatus.UNAUTHORIZED,
            error: 'Invalid username or password',
          },
          HttpStatus.UNAUTHORIZED,
        );
      }
      throw new HttpException(
        {
          status: HttpStatus.INTERNAL_SERVER_ERROR,
          error: 'This is a serious message',
        },
        HttpStatus.INTERNAL_SERVER_ERROR,
        {
          cause: error,
        },
      );
    }
  }

  @Post('refresh')
  refreshToken(@Body() refreshTokenDto: Record<string, any>) {
    try {
      return this.authService.validateRefreshToken(
        refreshTokenDto.refreshToken,
      );
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw new HttpException(
          {
            status: HttpStatus.NOT_FOUND,
            error: 'User not found',
          },
          HttpStatus.NOT_FOUND,
          {
            cause: error,
          },
        );
      } else {
        throw new HttpException(
          {
            status: HttpStatus.INTERNAL_SERVER_ERROR,
            error: 'INTERNAL SERVER ERROR',
          },
          HttpStatus.INTERNAL_SERVER_ERROR,
          {
            cause: error,
          },
        );
      }
    }
  }

  @UseGuards(JwtAuthGuard)
  @Get('user-permissions')
  async userPermissions(
    @Request() req:ExpressRequest
  ) : Promise<any> {
    console.log("inside user-permissions");
    // TODO: replace with actual service call
    // return 0
    return this.authService.getUserPermissions(req);
  }
}
