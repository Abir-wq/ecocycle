import mongoose from 'mongoose';
import { env } from './env.js';

let connecting = null;

export async function connectDB() {
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  if (!env.mongoUri) throw new Error('MONGODB_URI is not set');
  if (!connecting) {
    connecting = mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 10000 }).catch((err) => {
      connecting = null;
      throw err;
    });
  }
  await connecting;
  return mongoose.connection;
}
