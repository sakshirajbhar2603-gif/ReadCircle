import mongoose, { Schema, type Document } from 'mongoose';

export interface RevokedTokenDoc extends Document {
  jti: string;
  expiresAt: Date;
}

const revokedTokenSchema = new Schema<RevokedTokenDoc>(
  {
    jti: { type: String, required: true, unique: true },
    expiresAt: { type: Date, required: true },
  },
  { collection: 'revoked_tokens' }
);

revokedTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const RevokedTokenModel = mongoose.model<RevokedTokenDoc>(
  'RevokedToken',
  revokedTokenSchema
);
