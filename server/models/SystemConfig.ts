import mongoose, { Schema, type Document } from 'mongoose';

export interface SystemConfigDoc extends Document {
  key: string;
  moderatorPasscodeHash: string | null;
  nextReportNumber: number;
  updatedAt: Date;
}

const systemConfigSchema = new Schema<SystemConfigDoc>(
  {
    key: { type: String, required: true, unique: true },
    moderatorPasscodeHash: { type: String, default: null },
    nextReportNumber: { type: Number, default: 410 },
  },
  { timestamps: true, collection: 'system_configs' }
);

export const SystemConfigModel = mongoose.model<SystemConfigDoc>(
  'SystemConfig',
  systemConfigSchema
);
