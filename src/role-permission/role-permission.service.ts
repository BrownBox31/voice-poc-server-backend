import { Injectable } from '@nestjs/common';
import { CreateRolePermissionDto } from './dto/create-role-permission.dto';
import { UpdateRolePermissionDto } from './dto/update-role-permission.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import { NotFoundException } from '@nestjs/common';

@Injectable()
export class RolePermissionService {
  constructor(private prisma: PrismaService) {}

  async create(createRolePermissionDto: CreateRolePermissionDto) {
    // return 'This action adds a new rolePermission';
    const newRole = await this.prisma.role.create({
      data: {
        identifier: createRolePermissionDto.roleName,
        label: createRolePermissionDto.roleName,
      },
    });
    // this goes into a loop
    // figure out a better way to iterate over actions
    // with rollback
    const newPermissions = [];
    for (const actionId of createRolePermissionDto.actionIds) {
      const newPermission = await this.prisma.permission.create({
        data: {
          subject: createRolePermissionDto.subject,
          // actionId: actionId,
          role: newRole.id,
        },
      });
      newPermissions.push(newPermission);
    }
    if (!newRole) {
      throw new Error('Unable to create role');
    }
    // return newRole;
    return {
      role: newRole,
      permissions: newPermissions,
    };
  }

  async findAll() {
    const allRoles = await this.prisma.role.findMany();
    if (!allRoles) {
      throw new NotFoundException('roles not found');
    }
    return allRoles;
  }

  async findOne(id: number) {
    const role = await this.prisma.role.findUnique({
      where: {
        id: id,
      },
    });
    if (!role) {
      throw new NotFoundException('role not found');
    }
    return role;
  }

  // find out if this is required
  update(id: number, updateRolePermissionDto: UpdateRolePermissionDto) {
    return `This action updates a #${id} rolePermission`;
  }

  // remove(id: number) {
  //   return `This action removes a #${id} rolePermission`;
  // }
}
