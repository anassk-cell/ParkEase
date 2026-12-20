import mongoose from 'mongoose';

let memoryServer = null;

/**
 * Connects to MongoDB via MONGODB_URI. If local/remote MongoDB is unavailable
 * and USE_IN_MEMORY_FALLBACK is enabled, starts an in-memory MongoDB instance
 * so Mongoose models and queries continue working seamlessly.
 */
export async function connectDatabase() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/parkease';
  const allowFallback = process.env.USE_IN_MEMORY_FALLBACK !== 'false';

  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 2500 });
    console.log(`[DB] Connected to MongoDB at ${uri}`);
    return { mode: 'external', uri };
  } catch (err) {
    if (!allowFallback) {
      throw err;
    }
    console.warn(`[DB] Could not reach ${uri} (${err.message}). Starting mongodb-memory-server fallback...`);
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create({
      instance: {
        launchTimeout: 60000,
      },
    });
    const memUri = memoryServer.getUri('parkease');
    await mongoose.connect(memUri);
    console.log(`[DB] Connected to in-memory MongoDB (${memUri})`);
    return { mode: 'memory', uri: memUri };
  }
}

export async function disconnectDatabase() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
