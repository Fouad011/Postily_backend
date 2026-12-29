import { Request, Response, NextFunction } from 'express';
export declare function requireAiConsent(req: Request, res: Response, next: NextFunction): Promise<void>;
