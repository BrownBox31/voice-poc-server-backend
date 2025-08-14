import { Module } from '@nestjs/common';
import { RolePermissionService } from './role-permission.service';
import { RolePermissionController } from './role-permission.controller';
import { PrismaService } from '../prisma/prisma.service';
import { CaslAbilityFactory } from '../casl/casl-ability.factory/casl-ability.factory';

@Module({
  controllers: [RolePermissionController],
  providers: [RolePermissionService, PrismaService, CaslAbilityFactory],
})
export class RolePermissionModule {}
