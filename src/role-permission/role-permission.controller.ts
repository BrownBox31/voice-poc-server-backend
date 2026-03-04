import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  NotFoundException,
} from '@nestjs/common';
import { RolePermissionService } from './role-permission.service';
import { CreateRolePermissionDto } from './dto/create-role-permission.dto';
import { UpdateRolePermissionDto } from './dto/update-role-permission.dto';
import { UseGuards } from '@nestjs/common';
// import { JwtAuthGuard } from '../auth/guards/jwt.auth.guard';
import { PoliciesGuard } from '../auth/guards/policies.guard';
import { CheckPolicies } from '../auth/decorators/policy.decorator';
import { Action } from '../casl/casl-ability.factory/casl-ability.factory';

// @UseGuards(JwtAuthGuard, PoliciesGuard)
// @UseGuards(PoliciesGuard)
@Controller('role-permission')
export class RolePermissionController {
  constructor(private readonly rolePermissionService: RolePermissionService) {}

  @Post('create')
  create(@Body() createRolePermissionDto: CreateRolePermissionDto) {
    try {
      console.log('create role permission dto', createRolePermissionDto);
      return this.rolePermissionService.create(createRolePermissionDto);
    } catch (error) {
      if (error instanceof NotFoundException) {
        return error;
      } else {
        return error;
      }
    }
  }

  // fetch all roles across the app
  // @CheckPolicies((ability) => ability.can(Action.read_all, 'Role'))
  @Get('roles/all')
  findAll() {
    return this.rolePermissionService.findAll();
  }

  @Get('roles/:id')
  findOne(@Param('id') id: string) {
    try {
      return this.rolePermissionService.findOne(+id);
    } catch (error) {
      if (error instanceof NotFoundException) {
        return error;
      }
    }
  }

  @Patch('roles/:id')
  update(
    @Param('id') id: string,
    @Body() updateRolePermissionDto: UpdateRolePermissionDto,
  ) {
    try {
      return this.rolePermissionService.update(+id, updateRolePermissionDto);
    } catch (error) {
      if (error instanceof NotFoundException) {
        return error;
      }
    }
  }

  // @Delete(':id')
  // remove(@Param('id') id: string) {
  //   return this.rolePermissionService.remove(+id);
  // }
}
