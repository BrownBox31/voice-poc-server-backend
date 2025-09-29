import { User } from '../auth/interface/user.interface';
import { reqUser } from '../interfaces/req.user.interface';

declare global {
  namespace Express {
    export interface Request {
      user?: reqUser;
    }
  }
}
