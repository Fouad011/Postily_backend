import { Request, Response, NextFunction } from 'express';
import { AdminRole } from '../models/index.js';
export interface AuthAdmin {
    id: string;
    email: string;
    name: string;
    role: AdminRole;
    mustChangePassword: boolean;
}
declare global {
    namespace Express {
        interface Request {
            admin?: AuthAdmin;
        }
    }
}
export declare function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void>;
export declare function requirePasswordChanged(req: Request, res: Response, next: NextFunction): void;
export declare function requireRole(...roles: AdminRole[]): (req: Request, res: Response, next: NextFunction) => void;
