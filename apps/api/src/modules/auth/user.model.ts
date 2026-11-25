import mongoose, { Document, Schema } from 'mongoose';
import bcrypt from 'bcryptjs';

export interface IUserMembership {
  workspaceId: mongoose.Types.ObjectId;
  role: 'admin' | 'sales_manager' | 'sales_rep' | 'viewer';
  teamId?: mongoose.Types.ObjectId;
  scope: 'own' | 'team' | 'all';
}

export interface IUserDoc extends Document {
  name: string;
  email: string;
  passwordHash: string;
  photoUrl?: string;
  timezone: string;
  workingHours?: {
    start: string;
    end: string;
  };
  emailSignature?: string;
  twoFactorEnabled: boolean;
  status: 'active' | 'invited' | 'disabled';
  memberships: IUserMembership[];
  createdAt: Date;
  updatedAt: Date;
  comparePassword(candidatePassword: string): Promise<boolean>;
}

const UserMembershipSchema = new Schema<IUserMembership>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    role: {
      type: String,
      enum: ['admin', 'sales_manager', 'sales_rep', 'viewer'],
      default: 'sales_rep',
    },
    teamId: { type: Schema.Types.ObjectId, ref: 'Team' },
    scope: {
      type: String,
      enum: ['own', 'team', 'all'],
      default: 'own',
    },
  },
  { _id: false }
);

const UserSchema = new Schema<IUserDoc>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    passwordHash: { type: String, required: true },
    photoUrl: { type: String },
    timezone: { type: String, default: 'UTC' },
    workingHours: {
      start: { type: String, default: '09:00' },
      end: { type: String, default: '17:00' },
    },
    emailSignature: { type: String },
    twoFactorEnabled: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ['active', 'invited', 'disabled'],
      default: 'active',
    },
    memberships: [UserMembershipSchema],
  },
  {
    timestamps: true,
  }
);

UserSchema.methods.comparePassword = async function (candidatePassword: string): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this.passwordHash);
};

export const User = mongoose.model<IUserDoc>('User', UserSchema);
