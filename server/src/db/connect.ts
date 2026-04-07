import mongoose from 'mongoose';
import { config } from '../config';

export const connectDatabase = async () => {
  if (!config.mongoUri) {
    return false;
  }

  await mongoose.connect(config.mongoUri);
  return true;
};
