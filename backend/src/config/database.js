import mongoose from 'mongoose';
import { env } from './env.js';

mongoose.set('strictQuery', true);

export const connectDatabase = async (uri) => {
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  const connectionUri = uri || process.env.MONGODB_URI || env.mongodbUri;
  await mongoose.connect(connectionUri, {
    maxPoolSize: 10
  });
  return mongoose.connection;
};

export const disconnectDatabase = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
};
