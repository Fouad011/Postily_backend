import { ErrorLog } from '../models/index.js';

export async function logError(entry: {
  source: string;
  message: string;
  code?: string;
  status?: number;
  context?: string;
}): Promise<void> {
  try {
    await ErrorLog.create({
      source: entry.source.slice(0, 120),
      message: entry.message.slice(0, 2000),
      code: entry.code?.slice(0, 80),
      status: entry.status,
      context: entry.context?.slice(0, 2000),
    });
  } catch (err) {
    console.error('[ErrorLog] failed to persist:', err instanceof Error ? err.message : err);
  }
}
