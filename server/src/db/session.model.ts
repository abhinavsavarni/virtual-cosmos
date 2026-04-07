import { Schema, model } from 'mongoose';

const SessionSchema = new Schema(
  {
    socketId: { type: String, required: true, unique: true },
    userId: { type: String, required: true },
    name: { type: String, required: true },
    color: { type: String, required: true },
    position: {
      x: { type: Number, required: true },
      y: { type: Number, required: true },
    },
    activeConnections: { type: [String], default: [] },
  },
  {
    timestamps: true,
  },
);

export const SessionModel = model('Session', SessionSchema);
