import mongoose, { Document, Schema } from 'mongoose';

export type ActivityType = 'task' | 'note' | 'call' | 'meeting' | 'email';
export type ActivityPriority = 'low' | 'medium' | 'high';
export type ActivityStatus = 'pending' | 'completed' | 'overdue';

export interface IActivityDoc extends Document {
  workspaceId: mongoose.Types.ObjectId;
  type: ActivityType;
  subject: string;
  body?: string;
  dueAt?: Date;
  completedAt?: Date;
  status: ActivityStatus;
  priority: ActivityPriority;
  outcome?: string; // For calls ('connected', 'no_answer', 'voicemail')
  durationMinutes?: number;
  assigneeId: mongoose.Types.ObjectId;
  contactId?: mongoose.Types.ObjectId;
  companyId?: mongoose.Types.ObjectId;
  dealId?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const ActivitySchema = new Schema<IActivityDoc>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    type: {
      type: String,
      enum: ['task', 'note', 'call', 'meeting', 'email'],
      required: true,
      index: true,
    },
    subject: { type: String, required: true, trim: true },
    body: { type: String, trim: true },
    dueAt: { type: Date, index: true },
    completedAt: { type: Date },
    status: {
      type: String,
      enum: ['pending', 'completed', 'overdue'],
      default: 'pending',
      index: true,
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high'],
      default: 'medium',
    },
    outcome: { type: String },
    durationMinutes: { type: Number },
    assigneeId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    contactId: { type: Schema.Types.ObjectId, ref: 'Contact', index: true },
    companyId: { type: Schema.Types.ObjectId, ref: 'Company', index: true },
    dealId: { type: Schema.Types.ObjectId, ref: 'Deal', index: true },
  },
  {
    timestamps: true,
  }
);

ActivitySchema.index({ workspaceId: 1, assigneeId: 1, status: 1 });
ActivitySchema.index({ workspaceId: 1, dueAt: 1 });

export const Activity = mongoose.model<IActivityDoc>('Activity', ActivitySchema);
