import type { NextFunction, Request, Response } from 'express';
export declare function requireObjectIdParam(param?: string): (req: Request, res: Response, next: NextFunction) => void;
export declare function adminMutationOriginCheck(req: Request, res: Response, next: NextFunction): void;
export declare function sensitiveAdminRateLimit(max: number, windowMs?: number): import("express-rate-limit").RateLimitRequestHandler;
export declare function auditAdmin(action: string, entityType?: string): (req: Request, res: Response, next: NextFunction) => void;
