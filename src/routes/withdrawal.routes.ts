import { Router, Request, Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import { withdrawalService, WithdrawalRequest } from '../services/withdrawal.service';
import { configService } from '../services/config.service';
import { requireRole, AuthRequest, Role } from '../middleware/auth';

const router = Router();
const prisma = new PrismaClient();

const WithdrawalStatus = {
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
  PAID: 'PAID',
  FAILED: 'FAILED',
  CANCELLED: 'CANCELLED',
  REQUIRES_RECONCILIATION: 'REQUIRES_RECONCILIATION',
} as const;

// Rate limit for public withdrawal endpoint
const withdrawalAttempts = new Map<string, { count: number; resetAt: number }>();
const WITHDRAWAL_RATE_LIMIT = 10; // per minute
const WITHDRAWAL_WINDOW_MS = 60 * 1000;

function checkRateLimit(ip: string): boolean {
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
router.post('/request', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    if (!checkRateLimit(ip)) {
      return res.status(429).json({ ok: false, error: 'Rate limited. Try again later.' });
    }

    const { player, amountCredits, idempotencyKey, metadata } = req.body as WithdrawalRequest;
    
    if (!player || !player.userId || !player.username) {
      return res.status(400).json({ ok: false, error: 'Invalid player data' });
    }
    if (typeof amountCredits !== 'number' || amountCredits <= 0) {
      return res.status(400).json({ ok: false, error: 'Invalid amount' });
    }
    if (!idempotencyKey || typeof idempotencyKey !== 'string') {
      return res.status(400).json({ ok: false, error: 'Missing idempotency key' });
    }

    const result = await withdrawalService.createWithdrawal({ player, amountCredits, idempotencyKey, metadata });
    
    if (!result.ok) {
      return res.status(400).json(result);
    }

    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
});

// GET /api/v1/withdrawal/wallet/:robloxUserId - Public endpoint for wallet sync
router.get('/wallet/:robloxUserId', async (req: Request, res: Response, next: NextFunction) => {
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
  } catch (error) {
    next(error);
  }
});

// POST /api/v1/withdrawal/sync - Webhook for game server to push wallet updates
router.post('/sync', async (req: Request, res: Response, next: NextFunction) => {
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
  } catch (error) {
    next(error);
  }
});

// Operator endpoints (require authentication)
router.use(requireRole(Role.ADMIN, Role.OPERATOR, Role.VIEWER));

// GET /api/v1/withdrawal - List pending withdrawals
router.get('/', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 50));
    const status = req.query.status as string;
    
    const validStatus = Object.values(WithdrawalStatus).includes(status as any) ? status : undefined;
    
    const result = await withdrawalService.getPendingWithdrawals(page, limit, validStatus as any);
    res.json({ ok: true, ...result });
  } catch (error) {
    next(error);
  }
});

// GET /api/v1/withdrawal/:id - Get withdrawal details
router.get('/:id', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const withdrawal = await withdrawalService.getWithdrawalById(req.params.id);
    if (!withdrawal) {
      return res.status(404).json({ ok: false, error: 'Withdrawal not found' });
    }
    res.json({ ok: true, withdrawal });
  } catch (error) {
    next(error);
  }
});

// GET /api/v1/withdrawal/:id/status - Get withdrawal status (for polling)
router.get('/:id/status', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const status = await withdrawalService.getWithdrawalStatus(req.params.id);
    if (!status) {
      return res.status(404).json({ ok: false, error: 'Withdrawal not found' });
    }
    res.json({ ok: true, ...status });
  } catch (error) {
    next(error);
  }
});

// POST /api/v1/withdrawal/:id/approve - Approve withdrawal
router.post('/:id/approve', requireRole(Role.ADMIN, Role.OPERATOR), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const result = await withdrawalService.approveWithdrawal(req.params.id, req.user!.userId);
    if (!result.ok) return res.status(400).json(result);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

// POST /api/v1/withdrawal/:id/reject - Reject withdrawal
router.post('/:id/reject', requireRole(Role.ADMIN, Role.OPERATOR), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { reason } = req.body;
    const result = await withdrawalService.rejectWithdrawal(req.params.id, req.user!.userId, reason);
    if (!result.ok) return res.status(400).json(result);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

// POST /api/v1/withdrawal/:id/mark-paid - Mark withdrawal as paid
router.post('/:id/mark-paid', requireRole(Role.ADMIN, Role.OPERATOR), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { reference } = req.body;
    if (!reference || typeof reference !== 'string') {
      return res.status(400).json({ ok: false, error: 'Reference required' });
    }
    const result = await withdrawalService.markWithdrawalPaid(req.params.id, req.user!.userId, reference);
    if (!result.ok) return res.status(400).json(result);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

// POST /api/v1/withdrawal/:id/mark-failed - Mark withdrawal as failed
router.post('/:id/mark-failed', requireRole(Role.ADMIN, Role.OPERATOR), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { errorMessage } = req.body;
    if (!errorMessage || typeof errorMessage !== 'string') {
      return res.status(400).json({ ok: false, error: 'Error message required' });
    }
    const result = await withdrawalService.markWithdrawalFailed(req.params.id, req.user!.userId, errorMessage);
    if (!result.ok) return res.status(400).json(result);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

// GET /api/v1/withdrawal/user/:robloxUserId - Get withdrawals by user
router.get('/user/:robloxUserId', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const withdrawals = await withdrawalService.getWithdrawalsByUser(req.params.robloxUserId);
    res.json({ ok: true, withdrawals });
  } catch (error) {
    next(error);
  }
});

export default router;
