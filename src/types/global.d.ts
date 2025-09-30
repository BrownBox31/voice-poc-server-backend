import { User } from '../auth/interface/user.interface';
import { reqUser } from '../interfaces/req.user.interface';

declare global {
  namespace Express {
    export interface Request {
      // user key has to be in lowercase to be picked by express
      // request interface
      user?: reqUser;
    }
  }
}
