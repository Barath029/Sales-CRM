import mongoose from 'mongoose';
import { IUserDoc, IUserMembership } from '../modules/auth/user.model.js';

declare global {
  namespace Express {
    interface Request {
      user?: IUserDoc;
      workspaceId?: mongoose.Types.ObjectId;
      membership?: IUserMembership;
    }
  }
}
