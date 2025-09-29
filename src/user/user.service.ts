import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcryptjs';
import prisma from '@prisma/client';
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
        company: createUserDto.companyId,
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
      include: { role: true },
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

    if (updateUserDto.subjectAndActions) {
      const validActions = await this.prisma.permission.findMany({
        select: { action: true },
        distinct: ['action'],
      });
      const validSubjects = await this.prisma.permission.findMany({
        select: { subject: true },
        distinct: ['subject'],
      });

      const validActionSet = new Set(validActions.map((a) => a.action));
      const validSubjectSet = new Set(validSubjects.map((s) => s.subject));

      for (const obj of updateUserDto.subjectAndActions) {
        const { subject, type, actions } = obj;

        if (!validSubjectSet.has(subject)) {
          throw new BadRequestException(`Invalid subject: ${subject}`);
        }

        for (const action of actions) {
          if (!validActionSet.has(action)) {
            throw new BadRequestException(`Invalid action: ${action}`);
          }

          if (type === 'addition') {
            // Check if already exists
            const exists = await this.prisma.permission.findFirst({
              where: { role: existingUser.roleId, subject, action },
            });

            if (!exists) {
              await this.prisma.permission.create({
                data: {
                  role: existingUser.roleId,
                  subject,
                  action,
                },
              });
            }
          } else if (type === 'removal') {
            await this.prisma.permission.deleteMany({
              where: { role: existingUser.roleId, subject, action },
            });
          }
        }
      }
    }

    const updatedUser = await this.prisma.user.update({
      where: { id },
      data: {
        firstName: existingUser.firstName,
        lastName: existingUser.lastName,
        password: existingUser.password,
        roleId: existingUser.roleId,
        updatedAt: new Date(),
      },
    });

    return updatedUser;
  }

  /**
   *
   * @param userId
   * returns: payload in req.user
   */
  async findIdWithRoleAndPermissions(userId: number): Promise<reqUser | null> {
    const userWithRoleAndPermissions: any = await this.prisma.user.findUnique({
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
        password: true,
      },
    });

    return userWithRoleAndPermissions;
  }

  remove(id: number) {
    return `This action removes a #${id} user`;
  }
}
