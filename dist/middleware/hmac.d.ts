import { Request, Response, NextFunction } from 'express';
export declare function verifyHMAC(sharedSecret: string): (req: Request, res: Response, next: NextFunction) => Response<any, Record<string, any>> | undefined;
//# sourceMappingURL=hmac.d.ts.map