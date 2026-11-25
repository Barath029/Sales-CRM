import mongoose from 'mongoose';
import { config } from './config.js';

let isConnected = false;

export async function connectDB(): Promise<void> {
  if (isConnected) return;

  try {
    // Attempt standard connection first with 3s timeout
    await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 3000 });
    isConnected = true;
    console.log(`[DB] Connected to MongoDB at ${config.mongoUri}`);
  } catch (err) {
    console.warn(`[DB] Direct connection failed, starting embedded in-memory MongoDB fallback...`);
    try {
      const { MongoMemoryServer } = await import('mongodb-memory-server');
      const mongod = await MongoMemoryServer.create();
      const uri = mongod.getUri();
      await mongoose.connect(uri);
      isConnected = true;
      console.log(`[DB] Connected to In-Memory MongoDB at ${uri}`);
    } catch (memErr) {
      console.error('[DB] Failed to start MongoDB connection:', memErr);
      throw memErr;
    }
  }
}

export async function disconnectDB(): Promise<void> {
  if (!isConnected) return;
  await mongoose.disconnect();
  isConnected = false;
  console.log('[DB] Disconnected from MongoDB');
}
