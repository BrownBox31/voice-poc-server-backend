// import { User } from '@prisma/client';
import { User } from '../auth/interface/user.interface';

declare global {
  namespace Express {
    export interface Request {
      user?: User;
    }
  }
}
