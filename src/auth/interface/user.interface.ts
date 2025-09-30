import { User as PrismaUser } from '@prisma/client';

export interface Permission {
  action: string;
  subject: string;
}

export interface Role {
  id: number;
  identifier: string;
  label: string;
  createdAt: string;
  updatedAt: string;
  permission: Permission[];
}

export interface User extends PrismaUser {
  id: number;
  role: Role;
}
