import { BadRequestException, Injectable } from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcryptjs';
import prisma from '@prisma/client';
import { NotFoundException } from '@nestjs/common';
import { reqUser } from '../interfaces/req.user.interface';

@Injectable()
export class UserService {
  constructor(private prisma: PrismaService) {}

  async create(createUserDto: CreateUserDto): Promise<prisma.User> {
    // return 'This action adds a new user';
    console.log('creatUserDto role id is', createUserDto.roleId);
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(
      createUserDto.password,
      saltRounds,
    );
    if (!hashedPassword) {
      throw new Error('Password hashing failed');
    }
    return this.prisma.user.create({
      data: {
        firstName: createUserDto.firstName,
        lastName: createUserDto.lastName,
        email: createUserDto.email,
        password: hashedPassword,
        roleId: createUserDto.roleId,
      },
    });
  }

  findAll(user: any, skip: number, take: number): Promise<prisma.User[]> {
    return this.prisma.user.findMany({
      skip: skip,
      take: take,
    });
  }

  async findOne(id: number): Promise<prisma.User> {
    const existingUser = await this.prisma.user.findUnique({
      where: {
        id: id,
      },
    });
    if (!existingUser) {
      throw new NotFoundException('user not found');
    }
    return existingUser;
  }

  async update(id: number, updateUserDto: UpdateUserDto): Promise<prisma.User> {
    const existingUser = await this.prisma.user.findUnique({
      where: { id },
    });

    if (!existingUser) {
      throw new NotFoundException('User not found');
    }

    // Check if password is provided and needs to be updated
    if (updateUserDto.password && updateUserDto.password.length > 0) {
      if (updateUserDto.password !== updateUserDto.confirmPassword) {
        throw new BadRequestException(
          'New password and confirm password do not match',
        );
      }
      //TODO: read salt from env instead of magic number
      existingUser.password = await bcrypt.hash(updateUserDto.password, 10);
    }

    if (updateUserDto.firstName && updateUserDto.firstName.length > 0) {
      existingUser.firstName = updateUserDto.firstName;
    }
    if (updateUserDto.lastName && updateUserDto.lastName.length > 0) {
      existingUser.lastName = updateUserDto.lastName;
    }
    if (updateUserDto.roleId) {
      existingUser.roleId = updateUserDto.roleId;
    }

    const updatedUser = await this.prisma.user.update({
      where: { id },
      data: {
        firstName: existingUser.firstName,
        lastName: existingUser.lastName,
        password: existingUser.password,
        roleId: existingUser.roleId,
      },
    });

    return updatedUser;
  }

  async findIdWithRoleAndPermissions(userId: number): Promise<
    | ({
        [x: string]: any;
      } & reqUser)
    | null
  > {
    const userWithRoleAndPermissions = await this.prisma.user.findUnique({
      where: {
        id: userId,
      },
      include: {
        role: {
          include: {
            permission: true,
          },
        },
      },
    });

    return userWithRoleAndPermissions;
  }

  remove(id: number) {
    return `This action removes a #${id} user`;
  }
}
