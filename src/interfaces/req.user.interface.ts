import { User as PrismaUser } from '@prisma/client';

// export interface reqUser extends PrismaUser {
export interface reqUser {
  userId: number;
  email: string;
  firstName: string | null;
  lastName: string | null;
  roleId: number;
  company: number;
}
