import { ClientSession } from 'mongoose';
export declare function withMongoTransaction<T>(fn: (session: ClientSession | undefined) => Promise<T>): Promise<T>;
