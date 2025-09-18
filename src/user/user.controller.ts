import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpException,
  HttpStatus,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { UserService } from './user.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt.auth.guard';
import { PoliciesGuard } from '../auth/guards/policies.guard';
import { CheckPolicies } from '../auth/decorators/policy.decorator';
import {
  Action,
  Subjects,
} from '../casl/casl-ability.factory/casl-ability.factory';
import { reqUser } from '../interfaces/req.user.interface';

@Controller('user')
@UseGuards(JwtAuthGuard, PoliciesGuard)
export class UserController {
  constructor(private readonly userService: UserService) {}

  // @CheckPolicies((ability) => ability.can(Action.create, Subjects.User))
  @Post('create')
  create(@Body() createUserDto: CreateUserDto) {
    try {
      return this.userService.create(createUserDto);
    } catch (error) {
      console.log('error in create user controller', error);
      return error;
    }
  }

  @CheckPolicies((ability) => ability.can(Action.read_all, Subjects.User))
  @Get('all')
  findAll(@Query() queryParams: Record<string, any>, @Req() req: Request) {
    try {
      console.log('on 49');
      let take = 200;
      let skip = 0;
      if (queryParams.take) {
        take = Number(queryParams.take);
      }
      if (queryParams.skip) {
        skip = Number(queryParams.skip);
      }
      return this.userService.findAll(req.user, skip, take);
    } catch (error) {
      console.log('error in find all user controller', error);
      return error;
    }
  }

  // fetch the role and permissions associated with logged in user
  @Get('role-and-permissions')
  async findRoleAndPermissions(@Req() req: Request) {
    try {
      // extract user id from req.user
      // console.log("req user is ", req?.user?.id)
      // const requestUser: Express.User | undefined = req?.user;
      const requestUser: any | undefined = req?.user;
      if (requestUser === undefined) {
        throw new UnauthorizedException('user is required');
      }
      // console.log("req.user", req?.user)
      // console.log("id is", requestUser.id)
      // return "user roles"
      const userId: number = Number(requestUser.id);
      // TODO: find out how to create nested object interface for response
      // const userData: Promise<
      //   | ({
      //       [x: string]: any;
      //     } & reqUser)
      //   | null
      // > = this.userService.findIdWithRoleAndPermissions(userId);
      // return this.userService.findIdWithRoleAndPermissions(userId);
      const userData: any =
        await this.userService.findIdWithRoleAndPermissions(userId);
      // return this.userService.findIdWithRoleAndPermissions(userId);
      console.log('userdata is ', userData);
      return userData.role;
    } catch (error) {
      return error;
    }
  }

  @CheckPolicies((ability) => ability.can(Action.read, Subjects.User))
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.userService.findOne(+id);
  }

  @CheckPolicies((ability) => ability.can(Action.update, Subjects.User))
  @Patch(':id')
  update(@Param('id') id: string, @Body() updateUserDto: UpdateUserDto) {
    try {
      console.log("udpate user dto is ", updateUserDto);
      return this.userService.update(+id, updateUserDto);
    } catch (error) {
      console.log('error in update user controller patch', error);
      if (error instanceof NotFoundException) {
        return error;
      }
      if (error instanceof BadRequestException) {
        return error;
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

  @CheckPolicies((ability) => ability.can(Action.delete, Subjects.User))
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.userService.remove(+id);
  }
}
