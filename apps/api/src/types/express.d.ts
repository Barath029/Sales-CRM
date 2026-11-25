import mongoose from 'mongoose';
import { IUserDoc, IUserMembership } from '../models/User.js';

declare global {
  namespace Express {
    interface Request {
      user?: IUserDoc;
      workspaceId?: mongoose.Types.ObjectId;
      membership?: IUserMembership;
    }
  }
}
