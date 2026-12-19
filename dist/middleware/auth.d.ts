import { Request, Response, NextFunction } from 'express';
import { JWTPayload } from '../utils/auth';
export interface AuthRequest extends Request {
    user?: JWTPayload;
}
declare const Role: {
    readonly ADMIN: "ADMIN";
    readonly OPERATOR: "OPERATOR";
    readonly VIEWER: "VIEWER";
};
type Role = typeof Role[keyof typeof Role];
export declare function requireAuth(req: AuthRequest, res: Response, next: NextFunction): Response<any, Record<string, any>> | undefined;
export declare function requireRole(...roles: Role[]): (req: AuthRequest, res: Response, next: NextFunction) => Response<any, Record<string, any>> | undefined;
export declare function optionalAuth(req: AuthRequest, res: Response, next: NextFunction): void;
export { Role };
//# sourceMappingURL=auth.d.ts.map