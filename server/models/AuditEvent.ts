import mongoose, { Schema, type Document } from 'mongoose';

export interface AuditEventDoc extends Document {
  id: string;
  timestamp: string;
  action: string;
  reason: string;
  actor: string;
  actorId?: string;
  actorRole?: string;
  targetSummary?: string;
  requestId?: string;
  createdAt: Date;
}

const auditEventSchema = new Schema<AuditEventDoc>(
  {
    id: { type: String, required: true, unique: true, index: true },
    timestamp: { type: String, required: true },
    action: { type: String, required: true },
    reason: { type: String, required: true },
    actor: { type: String, required: true },
    actorId: { type: String, required: false },
    actorRole: { type: String, required: false },
    targetSummary: { type: String, required: false },
    requestId: { type: String, required: false },
  },
  { timestamps: { createdAt: true, updatedAt: false }, collection: 'audit_events' }
);

auditEventSchema.index({ createdAt: -1 });

export const AuditEventModel = mongoose.model<AuditEventDoc>('AuditEvent', auditEventSchema);
