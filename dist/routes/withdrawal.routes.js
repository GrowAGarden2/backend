"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const client_1 = require("@prisma/client");
const withdrawal_service_1 = require("../services/withdrawal.service");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
const prisma = new client_1.PrismaClient();
const WithdrawalStatus = {
    PENDING: 'PENDING',
    APPROVED: 'APPROVED',
    REJECTED: 'REJECTED',
    PAID: 'PAID',
    FAILED: 'FAILED',
    CANCELLED: 'CANCELLED',
    REQUIRES_RECONCILIATION: 'REQUIRES_RECONCILIATION',
};
// Rate limit for public withdrawal endpoint
const withdrawalAttempts = new Map();
const WITHDRAWAL_RATE_LIMIT = 10; // per minute
const WITHDRAWAL_WINDOW_MS = 60 * 1000;
function checkRateLimit(ip) {
    const now = Date.now();
    const record = withdrawalAttempts.get(ip);
    if (!record || now > record.resetAt) {
        withdrawalAttempts.set(ip, { count: 1, resetAt: now + WITHDRAWAL_WINDOW_MS });
        return true;
    }
    if (record.count >= WITHDRAWAL_RATE_LIMIT) {
        return false;
    }
    record.count++;
    return true;
}
// POST /api/v1/withdrawal/request - Public endpoint for Roblox game servers
router.post('/request', async (req, res, next) => {
    try {
        const ip = req.ip || req.socket.remoteAddress || 'unknown';
        if (!checkRateLimit(ip)) {
            return res.status(429).json({ ok: false, error: 'Rate limited. Try again later.' });
        }
        const { player, amountCredits, idempotencyKey, metadata } = req.body;
        if (!player || !player.userId || !player.username) {
            return res.status(400).json({ ok: false, error: 'Invalid player data' });
        }
        if (typeof amountCredits !== 'number' || amountCredits <= 0) {
            return res.status(400).json({ ok: false, error: 'Invalid amount' });
        }
        if (!idempotencyKey || typeof idempotencyKey !== 'string') {
            return res.status(400).json({ ok: false, error: 'Missing idempotency key' });
        }
        const result = await withdrawal_service_1.withdrawalService.createWithdrawal({ player, amountCredits, idempotencyKey, metadata });
        if (!result.ok) {
            return res.status(400).json(result);
        }
        res.status(201).json(result);
    }
    catch (error) {
        next(error);
    }
});
// GET /api/v1/withdrawal/wallet/:robloxUserId - Public endpoint for wallet sync
router.get('/wallet/:robloxUserId', async (req, res, next) => {
    try {
        const { robloxUserId } = req.params;
        if (!robloxUserId || robloxUserId.length > 20) {
            return res.status(400).json({ ok: false, error: 'Invalid user ID' });
        }
        const wallet = await prisma.playerWallet.findUnique({ where: { robloxUserId } });
        if (!wallet) {
            return res.json({ ok: true, wallet: null });
        }
        res.json({ ok: true, wallet });
    }
    catch (error) {
        next(error);
    }
});
// POST /api/v1/withdrawal/sync - Webhook for game server to push wallet updates
router.post('/sync', async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        const expectedSecret = process.env.ROBLOX_BACKEND_SECRET;
        if (!expectedSecret || authHeader !== `Bearer ${expectedSecret}`) {
            return res.status(401).json({ ok: false, error: 'Unauthorized' });
        }
        const { robloxUserId, wallet } = req.body;
        if (!robloxUserId || !wallet) {
            return res.status(400).json({ ok: false, error: 'Invalid payload' });
        }
        const upserted = await prisma.playerWallet.upsert({
            where: { robloxUserId },
            update: {
                availableCredits: wallet.availableCredits ?? 0,
                pendingWithdrawal: wallet.pendingWithdrawal ?? 0,
                lifetimeEarned: wallet.lifetimeEarned ?? 0,
                lifetimeWithdrawn: wallet.lifetimeWithdrawn ?? 0,
                eligiblePlaytime: wallet.eligiblePlaytime ?? 0,
                lastRewardTime: wallet.lastRewardTime ? new Date(wallet.lastRewardTime) : new Date(),
                lastSyncedAt: new Date(),
            },
            create: {
                robloxUserId,
                robloxUsername: wallet.username || 'Unknown',
                robloxDisplayName: wallet.displayName || 'Unknown',
                availableCredits: wallet.availableCredits ?? 0,
                pendingWithdrawal: wallet.pendingWithdrawal ?? 0,
                lifetimeEarned: wallet.lifetimeEarned ?? 0,
                lifetimeWithdrawn: wallet.lifetimeWithdrawn ?? 0,
                eligiblePlaytime: wallet.eligiblePlaytime ?? 0,
                lastRewardTime: wallet.lastRewardTime ? new Date(wallet.lastRewardTime) : new Date(),
            },
        });
        res.json({ ok: true, wallet: upserted });
    }
    catch (error) {
        next(error);
    }
});
// Operator endpoints (require authentication)
router.use((0, auth_1.requireRole)(auth_1.Role.ADMIN, auth_1.Role.OPERATOR, auth_1.Role.VIEWER));
// GET /api/v1/withdrawal - List pending withdrawals
router.get('/', async (req, res, next) => {
    try {
        const page = Math.max(1, parseInt(req.query.page) || 1);
        const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 50));
        const status = req.query.status;
        const validStatus = Object.values(WithdrawalStatus).includes(status) ? status : undefined;
        const result = await withdrawal_service_1.withdrawalService.getPendingWithdrawals(page, limit, validStatus);
        res.json({ ok: true, ...result });
    }
    catch (error) {
        next(error);
    }
});
// GET /api/v1/withdrawal/:id - Get withdrawal details
router.get('/:id', async (req, res, next) => {
    try {
        const withdrawal = await withdrawal_service_1.withdrawalService.getWithdrawalById(req.params.id);
        if (!withdrawal) {
            return res.status(404).json({ ok: false, error: 'Withdrawal not found' });
        }
        res.json({ ok: true, withdrawal });
    }
    catch (error) {
        next(error);
    }
});
// GET /api/v1/withdrawal/:id/status - Get withdrawal status (for polling)
router.get('/:id/status', async (req, res, next) => {
    try {
        const status = await withdrawal_service_1.withdrawalService.getWithdrawalStatus(req.params.id);
        if (!status) {
            return res.status(404).json({ ok: false, error: 'Withdrawal not found' });
        }
        res.json({ ok: true, ...status });
    }
    catch (error) {
        next(error);
    }
});
// POST /api/v1/withdrawal/:id/approve - Approve withdrawal
router.post('/:id/approve', (0, auth_1.requireRole)(auth_1.Role.ADMIN, auth_1.Role.OPERATOR), async (req, res, next) => {
    try {
        const result = await withdrawal_service_1.withdrawalService.approveWithdrawal(req.params.id, req.user.userId);
        if (!result.ok)
            return res.status(400).json(result);
        res.json(result);
    }
    catch (error) {
        next(error);
    }
});
// POST /api/v1/withdrawal/:id/reject - Reject withdrawal
router.post('/:id/reject', (0, auth_1.requireRole)(auth_1.Role.ADMIN, auth_1.Role.OPERATOR), async (req, res, next) => {
    try {
        const { reason } = req.body;
        const result = await withdrawal_service_1.withdrawalService.rejectWithdrawal(req.params.id, req.user.userId, reason);
        if (!result.ok)
            return res.status(400).json(result);
        res.json(result);
    }
    catch (error) {
        next(error);
    }
});
// POST /api/v1/withdrawal/:id/mark-paid - Mark withdrawal as paid
router.post('/:id/mark-paid', (0, auth_1.requireRole)(auth_1.Role.ADMIN, auth_1.Role.OPERATOR), async (req, res, next) => {
    try {
        const { reference } = req.body;
        if (!reference || typeof reference !== 'string') {
            return res.status(400).json({ ok: false, error: 'Reference required' });
        }
        const result = await withdrawal_service_1.withdrawalService.markWithdrawalPaid(req.params.id, req.user.userId, reference);
        if (!result.ok)
            return res.status(400).json(result);
        res.json(result);
    }
    catch (error) {
        next(error);
    }
});
// POST /api/v1/withdrawal/:id/mark-failed - Mark withdrawal as failed
router.post('/:id/mark-failed', (0, auth_1.requireRole)(auth_1.Role.ADMIN, auth_1.Role.OPERATOR), async (req, res, next) => {
    try {
        const { errorMessage } = req.body;
        if (!errorMessage || typeof errorMessage !== 'string') {
            return res.status(400).json({ ok: false, error: 'Error message required' });
        }
        const result = await withdrawal_service_1.withdrawalService.markWithdrawalFailed(req.params.id, req.user.userId, errorMessage);
        if (!result.ok)
            return res.status(400).json(result);
        res.json(result);
    }
    catch (error) {
        next(error);
    }
});
// GET /api/v1/withdrawal/user/:robloxUserId - Get withdrawals by user
router.get('/user/:robloxUserId', async (req, res, next) => {
    try {
        const withdrawals = await withdrawal_service_1.withdrawalService.getWithdrawalsByUser(req.params.robloxUserId);
        res.json({ ok: true, withdrawals });
    }
    catch (error) {
        next(error);
    }
});
exports.default = router;
//# sourceMappingURL=withdrawal.routes.js.map