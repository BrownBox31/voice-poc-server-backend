import {
  AbilityBuilder,
  createMongoAbility,
  MongoAbility,
} from '@casl/ability';
import { Permission, Role, User } from '@prisma/client';
import { Injectable } from '@nestjs/common';

export enum Action {
  manage = 'manage',
  create = 'create',
  read = 'read',
  update = 'update',
  delete = 'delete',
  read_all = 'read_all',
}

export enum Subjects {
  Checklist = 'checklist',
  Inspection = 'inspection',
  Model = 'model',
  ModelVinMap = 'modelVinMap',
  Role = 'role',
  Permission = 'permission',
  Workline = 'workline',
  Workstation = 'workstation',
  User = 'user',
  Pvinspection = 'pvinspection',
  DefectMaster = 'defectmaster',
}

export type AppAbility = MongoAbility<[Action, Subjects]>;

@Injectable()
export class CaslAbilityFactory {
  createForUser(
    user: User & {
      role: Role & {
        permission: Permission[];
      };
    },
  ): AppAbility {
    const { can, build } = new AbilityBuilder<AppAbility>(createMongoAbility);

    if (user?.role?.permission?.length) {
      for (const permission of user.role.permission) {
        const action = permission.action as Action;
        const subject = permission.subject as Subjects;

        if (
          Object.values(Action).includes(action) &&
          typeof subject === 'string'
        ) {
          can(action, subject);
        } else {
          console.warn('invalid permissions detected', permission);
        }
      }
    } else {
      console.warn('No role or permissions found. Applying fallback rules.');
      // can(Action.read, 'Checklist');
    }

    return build();
  }
}
