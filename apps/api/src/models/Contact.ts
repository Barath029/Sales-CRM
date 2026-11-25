import mongoose, { Document, Schema } from 'mongoose';

export type LifecycleStage = 'Lead' | 'Qualified' | 'Customer' | 'Lost / Inactive';

export interface IContactDoc extends Document {
  workspaceId: mongoose.Types.ObjectId;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  jobTitle?: string;
  companyId?: mongoose.Types.ObjectId;
  ownerId: mongoose.Types.ObjectId;
  lifecycleStage: LifecycleStage;
  source: string;
  tags: string[];
  doNotContact: boolean;
  address?: {
    street?: string;
    city?: string;
    state?: string;
    country?: string;
    postalCode?: string;
  };
  custom: Record<string, any>;
  lastActivityAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const ContactSchema = new Schema<IContactDoc>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, default: '', trim: true },
    email: { type: String, lowercase: true, trim: true, index: true },
    phone: { type: String, trim: true, index: true },
    jobTitle: { type: String, trim: true },
    companyId: { type: Schema.Types.ObjectId, ref: 'Company', index: true },
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    lifecycleStage: {
      type: String,
      enum: ['Lead', 'Qualified', 'Customer', 'Lost / Inactive'],
      default: 'Lead',
      index: true,
    },
    source: { type: String, default: 'Manual', trim: true },
    tags: [{ type: String, trim: true }],
    doNotContact: { type: Boolean, default: false },
    address: {
      street: String,
      city: String,
      state: String,
      country: String,
      postalCode: String,
    },
    custom: { type: Schema.Types.Mixed, default: {} },
    lastActivityAt: { type: Date },
  },
  {
    timestamps: true,
  }
);

// Compound indexes for rapid prefix search and unique deduplication queries per tenant
ContactSchema.index({ workspaceId: 1, email: 1 });
ContactSchema.index({ workspaceId: 1, phone: 1 });
ContactSchema.index({ workspaceId: 1, firstName: 1, lastName: 1 });

export const Contact = mongoose.model<IContactDoc>('Contact', ContactSchema);
