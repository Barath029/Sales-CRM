import mongoose, { Document, Schema } from 'mongoose';

export interface ITeamDoc extends Document {
  workspaceId: mongoose.Types.ObjectId;
  name: string;
  managerId?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const TeamSchema = new Schema<ITeamDoc>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    name: { type: String, required: true, trim: true },
    managerId: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  {
    timestamps: true,
  }
);

export const Team = mongoose.model<ITeamDoc>('Team', TeamSchema);
