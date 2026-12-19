import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';

export function verifyHMAC(sharedSecret: string) {
  return (req: Request, res: Response, next: NextFunction) => {
    const timestamp = req.headers['x-timestamp'] as string;
    const signature = req.headers['x-signature'] as string;
    const robloxServer = req.headers['x-roblox-server'] as string;

    if (!timestamp || !signature) {
      return res.status(401).json({ error: 'Missing HMAC headers' });
    }

    // Check timestamp is recent (within 5 minutes)
    const now = Math.floor(Date.now() / 1000);
    const requestTime = parseInt(timestamp, 10);
    if (isNaN(requestTime) || Math.abs(now - requestTime) > 300) {
      return res.status(401).json({ error: 'Request timestamp expired' });
    }

    // Get raw body for verification
    const payload = JSON.stringify(req.body);
    const message = `${timestamp}.${payload}`;
    const expectedSignature = crypto.createHmac('sha256', sharedSecret).update(message).digest('hex');

    if (signature !== expectedSignature) {
      return res.status(401).json({ error: 'Invalid signature' });
    }

    // Store verified roblox server info
    (req as any).robloxServer = robloxServer;
    next();
  };
}
