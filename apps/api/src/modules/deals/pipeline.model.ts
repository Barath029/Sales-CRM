import mongoose, { Document, Schema } from 'mongoose';

export interface IPipelineStage {
  id: string;
  name: string;
  position: number;
  probability: number;
  type: 'open' | 'won' | 'lost';
  requiredFields?: string[];
}

export interface IPipelineDoc extends Document {
  workspaceId: mongoose.Types.ObjectId;
  name: string;
  isDefault: boolean;
  stages: IPipelineStage[];
  createdAt: Date;
  updatedAt: Date;
}

const PipelineStageSchema = new Schema<IPipelineStage>(
  {
    id: { type: String, required: true },
    name: { type: String, required: true },
    position: { type: Number, required: true },
    probability: { type: Number, required: true, min: 0, max: 100 },
    type: { type: String, enum: ['open', 'won', 'lost'], default: 'open' },
    requiredFields: [{ type: String }],
  },
  { _id: false }
);

const PipelineSchema = new Schema<IPipelineDoc>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    name: { type: String, required: true, trim: true },
    isDefault: { type: Boolean, default: false },
    stages: [PipelineStageSchema],
  },
  {
    timestamps: true,
  }
);

export const Pipeline = mongoose.model<IPipelineDoc>('Pipeline', PipelineSchema);

export const DEFAULT_PIPELINE_STAGES: IPipelineStage[] = [
  { id: 'new', name: 'New', position: 1, probability: 10, type: 'open' },
  { id: 'contacted', name: 'Contacted', position: 2, probability: 20, type: 'open' },
  { id: 'meeting', name: 'Meeting / Demo', position: 3, probability: 40, type: 'open' },
  { id: 'proposal_sent', name: 'Proposal Sent', position: 4, probability: 60, type: 'open', requiredFields: ['expectedClose'] },
  { id: 'negotiation', name: 'Negotiation', position: 5, probability: 80, type: 'open' },
  { id: 'won', name: 'Won', position: 6, probability: 100, type: 'won' },
  { id: 'lost', name: 'Lost', position: 7, probability: 0, type: 'lost', requiredFields: ['lostReason'] },
];
