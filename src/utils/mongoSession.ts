import mongoose, { ClientSession } from 'mongoose';

export async function withMongoTransaction<T>(fn: (session: ClientSession | undefined) => Promise<T>): Promise<T> {
  const session = await mongoose.startSession();
  try {
    let result!: T;
    await session.withTransaction(async () => {
      result = await fn(session);
    });
    return result;
  } catch (err: any) {
    // Standalone MongoDB doesn't support transactions; fallback to no-session.
    const msg = String(err?.message || '');
    if (msg.includes('Transaction numbers are only allowed') || msg.includes('replica set') || err?.codeName === 'IllegalOperation') {
      return fn(undefined);
    }
    throw err;
  } finally {
    await session.endSession();
  }
}
