import mongoose, { Document, Schema } from 'mongoose';

export interface IWorkspaceDoc extends Document {
  name: string;
  industry?: string;
  currency: string;
  timezone: string;
  teamSize?: string;
  planId: 'free' | 'starter' | 'growth' | 'pro';
  status: 'active' | 'suspended' | 'trial';
  onboarding: {
    firstContactAdded: boolean;
    firstDealCreated: boolean;
    teammateInvited: boolean;
    emailConnected: boolean;
  };
  createdAt: Date;
  updatedAt: Date;
}

const WorkspaceSchema = new Schema<IWorkspaceDoc>(
  {
    name: { type: String, required: true, trim: true },
    industry: { type: String, trim: true },
    currency: { type: String, required: true, default: 'USD', uppercase: true },
    timezone: { type: String, required: true, default: 'UTC' },
    teamSize: { type: String },
    planId: {
      type: String,
      enum: ['free', 'starter', 'growth', 'pro'],
      default: 'free',
    },
    status: {
      type: String,
      enum: ['active', 'suspended', 'trial'],
      default: 'active',
    },
    onboarding: {
      firstContactAdded: { type: Boolean, default: false },
      firstDealCreated: { type: Boolean, default: false },
      teammateInvited: { type: Boolean, default: false },
      emailConnected: { type: Boolean, default: false },
    },
  },
  {
    timestamps: true,
  }
);

export const Workspace = mongoose.model<IWorkspaceDoc>('Workspace', WorkspaceSchema);
