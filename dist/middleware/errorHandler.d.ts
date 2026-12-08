import { Request, Response, NextFunction } from 'express';
import { ZodSchema } from 'zod';
export declare class AppError extends Error {
    statusCode: number;
    constructor(message: string, statusCode?: number);
}
export declare function validateBody<T>(schema: ZodSchema<T>): (req: Request, res: Response, next: NextFunction) => void;
export declare function validateQuery<T>(schema: ZodSchema<T>): (req: Request, res: Response, next: NextFunction) => void;
export declare function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void;
export declare function slugify(input: string): string;
