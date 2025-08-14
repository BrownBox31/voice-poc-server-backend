export interface reqUser {
  id: number;
  email: string;
  firstName: string | null;
  lastName: string | null;
  password: string;
  roleId: number;
  createdAt: Date;
  updatedAt: Date | null;
}
