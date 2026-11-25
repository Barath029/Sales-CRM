import mongoose, { Document, Schema } from 'mongoose';

export interface ICompanyDoc extends Document {
  workspaceId: mongoose.Types.ObjectId;
  name: string;
  domain?: string;
  industry?: string;
  size?: string;
  phone?: string;
  ownerId: mongoose.Types.ObjectId;
  annualRevenue?: number;
  city?: string;
  country?: string;
  tags: string[];
  custom: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

const CompanySchema = new Schema<ICompanyDoc>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    name: { type: String, required: true, trim: true, index: true },
    domain: { type: String, trim: true, lowercase: true, index: true },
    industry: { type: String, trim: true },
    size: { type: String, trim: true },
    phone: { type: String, trim: true },
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    annualRevenue: { type: Number },
    city: { type: String, trim: true },
    country: { type: String, trim: true },
    tags: [{ type: String, trim: true }],
    custom: { type: Schema.Types.Mixed, default: {} },
  },
  {
    timestamps: true,
  }
);

// Compound index for fast domain lookup in workspace
CompanySchema.index({ workspaceId: 1, domain: 1 });
CompanySchema.index({ workspaceId: 1, name: 1 });

export const Company = mongoose.model<ICompanyDoc>('Company', CompanySchema);
