import mongoose, { Document, Schema } from 'mongoose';

export interface IDealDoc extends Document {
  workspaceId: mongoose.Types.ObjectId;
  name: string;
  amount: number;
  currency: string;
  pipelineId?: mongoose.Types.ObjectId;
  stageId: string; // 'new' | 'contacted' | 'meeting' | 'proposal_sent' | 'negotiation' | 'won' | 'lost'
  companyId?: mongoose.Types.ObjectId;
  contactId?: mongoose.Types.ObjectId;
  ownerId: mongoose.Types.ObjectId;
  expectedClose?: Date;
  closedAt?: Date;
  lostReason?: string;
  probability: number;
  lastActivityAt?: Date;
  custom: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

const DealSchema = new Schema<IDealDoc>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    name: { type: String, required: true, trim: true },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, required: true, default: 'INR' },
    pipelineId: { type: Schema.Types.ObjectId, ref: 'Pipeline' },
    stageId: { type: String, required: true, default: 'new', index: true },
    companyId: { type: Schema.Types.ObjectId, ref: 'Company', index: true },
    contactId: { type: Schema.Types.ObjectId, ref: 'Contact', index: true },
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    expectedClose: { type: Date },
    closedAt: { type: Date },
    lostReason: { type: String, trim: true },
    probability: { type: Number, default: 10, min: 0, max: 100 },
    lastActivityAt: { type: Date, default: Date.now },
    custom: { type: Schema.Types.Mixed, default: {} },
  },
  {
    timestamps: true,
  }
);

DealSchema.index({ workspaceId: 1, stageId: 1 });
DealSchema.index({ workspaceId: 1, ownerId: 1 });

export const Deal = mongoose.model<IDealDoc>('Deal', DealSchema);
