import { Request } from 'express';
export interface JWTPayload {
    userId: string;
    username: string;
    role: string;
}
export interface AuthRequest extends Request {
    user?: JWTPayload;
}
export declare const config: {
    JWT_SECRET: string;
    JWT_EXPIRES_IN: string;
    BCRYPT_ROUNDS: number;
};
export declare function generateToken(payload: JWTPayload): string;
export declare function verifyToken(token: string): JWTPayload | null;
export declare function hashPassword(password: string): Promise<string>;
export declare function verifyPassword(password: string, hash: string): Promise<boolean>;
export declare function extractTokenFromHeader(authHeader: string | undefined): string | null;
//# sourceMappingURL=auth.d.ts.map