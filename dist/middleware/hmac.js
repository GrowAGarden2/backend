"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.verifyHMAC = verifyHMAC;
const crypto_1 = __importDefault(require("crypto"));
function verifyHMAC(sharedSecret) {
    return (req, res, next) => {
        const timestamp = req.headers['x-timestamp'];
        const signature = req.headers['x-signature'];
        const robloxServer = req.headers['x-roblox-server'];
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
        const expectedSignature = crypto_1.default.createHmac('sha256', sharedSecret).update(message).digest('hex');
        if (signature !== expectedSignature) {
            return res.status(401).json({ error: 'Invalid signature' });
        }
        // Store verified roblox server info
        req.robloxServer = robloxServer;
        next();
    };
}
//# sourceMappingURL=hmac.js.map