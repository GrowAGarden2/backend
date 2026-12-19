"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.withdrawalService = void 0;
const client_1 = require("@prisma/client");
const config_service_1 = require("./config.service");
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
exports.withdrawalService = {
    async createWithdrawal(request) {
        const config = await config_service_1.configService.getWithdrawalConfig();
        // Validate amount
        if (request.amountCredits < config.minCredits) {
            return { ok: false, error: `Minimum withdrawal is ${config.minCredits} credits` };
        }
        if (request.amountCredits > config.maxCredits) {
            return { ok: false, error: `Maximum withdrawal is ${config.maxCredits} credits` };
        }
        // Check for existing withdrawal with same idempotency key
        const existing = await prisma.withdrawal.findUnique({
            where: { idempotencyKey: request.idempotencyKey },
        });
        if (existing) {
            return { ok: true, withdrawalId: existing.id };
        }
        // Ensure player wallet exists (create if missing)
        let wallet = await prisma.playerWallet.findUnique({
            where: { robloxUserId: request.player.userId },
        });
        if (!wallet) {
            wallet = await prisma.playerWallet.create({
                data: {
                    robloxUserId: request.player.userId,
                    robloxUsername: request.player.username,
                    robloxDisplayName: request.player.displayName,
                    availableCredits: 0,
                    pendingWithdrawal: 0,
                    lifetimeEarned: 0,
                    lifetimeWithdrawn: 0,
                    eligiblePlaytime: 0,
                },
            });
        }
        // Check available credits
        if (wallet.availableCredits < request.amountCredits) {
            return { ok: false, error: 'Insufficient credits' };
        }
        // Calculate Robux amount
        const amountRobux = Math.floor(request.amountCredits / config.creditsToRobuxRate);
        // Create withdrawal record and update wallet in transaction
        try {
            const result = await prisma.$transaction(async (tx) => {
                // Re-check wallet in transaction
                const currentWallet = await tx.playerWallet.findUnique({
                    where: { robloxUserId: request.player.userId },
                });
                if (!currentWallet || currentWallet.availableCredits < request.amountCredits) {
                    throw new Error('Insufficient credits');
                }
                // Update wallet: move credits from available to pending
                await tx.playerWallet.update({
                    where: { robloxUserId: request.player.userId },
                    data: {
                        availableCredits: { decrement: request.amountCredits },
                        pendingWithdrawal: { increment: request.amountCredits },
                    },
                });
                // Create withdrawal record
                const withdrawal = await tx.withdrawal.create({
                    data: {
                        robloxUserId: request.player.userId,
                        username: request.player.username,
                        amountCredits: request.amountCredits,
                        amountRobux,
                        status: WithdrawalStatus.PENDING,
                        idempotencyKey: request.idempotencyKey,
                        metadata: request.metadata ? JSON.stringify(request.metadata) : null,
                    },
                });
                // Audit log
                await tx.auditLog.create({
                    data: {
                        action: 'CREATE_WITHDRAWAL',
                        entityType: 'withdrawal',
                        entityId: withdrawal.id,
                        userId: 'system',
                        newValue: JSON.stringify({
                            robloxUserId: withdrawal.robloxUserId,
                            amountCredits: withdrawal.amountCredits,
                            amountRobux: withdrawal.amountRobux,
                            status: withdrawal.status,
                        }),
                    },
                });
                return withdrawal;
            });
            return { ok: true, withdrawalId: result.id };
        }
        catch (error) {
            if (error instanceof Error && error.message === 'Insufficient credits') {
                return { ok: false, error: 'Insufficient credits' };
            }
            console.error('Create withdrawal error:', error);
            return { ok: false, error: 'Internal server error' };
        }
    },
    async getWithdrawalById(id) {
        return prisma.withdrawal.findUnique({ where: { id } });
    },
    async getWithdrawalByIdempotencyKey(key) {
        return prisma.withdrawal.findUnique({ where: { idempotencyKey: key } });
    },
    async getWithdrawalStatus(withdrawalId) {
        const withdrawal = await prisma.withdrawal.findUnique({
            where: { id: withdrawalId },
            select: { id: true, status: true, amountCredits: true, amountRobux: true, reference: true, requestedAt: true, approvedAt: true, rejectedAt: true, paidAt: true },
        });
        if (!withdrawal)
            return null;
        return {
            withdrawalId: withdrawal.id,
            status: withdrawal.status,
            amountCredits: withdrawal.amountCredits,
            amountRobux: withdrawal.amountRobux,
            reference: withdrawal.reference,
            requestedAt: withdrawal.requestedAt,
            approvedAt: withdrawal.approvedAt,
            rejectedAt: withdrawal.rejectedAt,
            paidAt: withdrawal.paidAt,
        };
    },
    async approveWithdrawal(withdrawalId, operatorId) {
        const withdrawal = await prisma.withdrawal.findUnique({ where: { id: withdrawalId } });
        if (!withdrawal)
            return { ok: false, error: 'Withdrawal not found' };
        if (withdrawal.status !== WithdrawalStatus.PENDING) {
            return { ok: false, error: `Cannot approve withdrawal with status ${withdrawal.status}` };
        }
        const updated = await prisma.withdrawal.update({
            where: { id: withdrawalId },
            data: { status: WithdrawalStatus.APPROVED, approvedAt: new Date(), processedById: operatorId },
        });
        await prisma.auditLog.create({
            data: {
                action: 'APPROVE_WITHDRAWAL',
                entityType: 'withdrawal',
                entityId: withdrawalId,
                userId: operatorId,
                oldValue: JSON.stringify({ status: withdrawal.status }),
                newValue: JSON.stringify({ status: updated.status }),
            },
        });
        await prisma.operatorLog.create({
            data: { operatorId, action: 'APPROVE_WITHDRAWAL', targetUserId: withdrawal.robloxUserId, details: JSON.stringify({ withdrawalId, amountCredits: withdrawal.amountCredits }) },
        });
        return { ok: true, withdrawalId: updated.id };
    },
    async rejectWithdrawal(withdrawalId, operatorId, reason) {
        const withdrawal = await prisma.withdrawal.findUnique({ where: { id: withdrawalId } });
        if (!withdrawal)
            return { ok: false, error: 'Withdrawal not found' };
        if (withdrawal.status !== WithdrawalStatus.PENDING && withdrawal.status !== WithdrawalStatus.APPROVED) {
            return { ok: false, error: `Cannot reject withdrawal with status ${withdrawal.status}` };
        }
        const updated = await prisma.withdrawal.update({
            where: { id: withdrawalId },
            data: { status: WithdrawalStatus.REJECTED, rejectedAt: new Date(), processedById: operatorId, metadata: JSON.stringify({ ...(withdrawal.metadata ? JSON.parse(withdrawal.metadata) : {}), rejectionReason: reason }) },
        });
        // Return credits to available
        await prisma.playerWallet.update({
            where: { robloxUserId: withdrawal.robloxUserId },
            data: { availableCredits: { increment: withdrawal.amountCredits }, pendingWithdrawal: { decrement: withdrawal.amountCredits } },
        });
        await prisma.auditLog.create({
            data: {
                action: 'REJECT_WITHDRAWAL',
                entityType: 'withdrawal',
                entityId: withdrawalId,
                userId: operatorId,
                oldValue: JSON.stringify({ status: withdrawal.status }),
                newValue: JSON.stringify({ status: updated.status, rejectionReason: reason }),
            },
        });
        await prisma.operatorLog.create({
            data: { operatorId, action: 'REJECT_WITHDRAWAL', targetUserId: withdrawal.robloxUserId, details: JSON.stringify({ withdrawalId, amountCredits: withdrawal.amountCredits, reason }) },
        });
        return { ok: true, withdrawalId: updated.id };
    },
    async markWithdrawalPaid(withdrawalId, operatorId, reference) {
        const withdrawal = await prisma.withdrawal.findUnique({ where: { id: withdrawalId } });
        if (!withdrawal)
            return { ok: false, error: 'Withdrawal not found' };
        if (withdrawal.status !== WithdrawalStatus.APPROVED && withdrawal.status !== WithdrawalStatus.PENDING) {
            return { ok: false, error: `Cannot mark paid withdrawal with status ${withdrawal.status}` };
        }
        const updated = await prisma.withdrawal.update({
            where: { id: withdrawalId },
            data: { status: WithdrawalStatus.PAID, paidAt: new Date(), reference, processedById: operatorId },
        });
        // Log group payout
        await prisma.groupPayoutLog.create({
            data: {
                withdrawalId,
                groupId: process.env.GROUP_ID || '506432794',
                recipientUserId: withdrawal.robloxUserId,
                amountRobux: withdrawal.amountRobux,
                reference,
                status: 'SUCCESS',
                executedById: operatorId,
            },
        });
        await prisma.auditLog.create({
            data: {
                action: 'MARK_WITHDRAWAL_PAID',
                entityType: 'withdrawal',
                entityId: withdrawalId,
                userId: operatorId,
                oldValue: JSON.stringify({ status: withdrawal.status }),
                newValue: JSON.stringify({ status: updated.status, reference }),
            },
        });
        await prisma.operatorLog.create({
            data: { operatorId, action: 'MARK_WITHDRAWAL_PAID', targetUserId: withdrawal.robloxUserId, details: JSON.stringify({ withdrawalId, amountCredits: withdrawal.amountCredits, amountRobux: withdrawal.amountRobux, reference }) },
        });
        return { ok: true, withdrawalId: updated.id };
    },
    async markWithdrawalFailed(withdrawalId, operatorId, errorMessage) {
        const withdrawal = await prisma.withdrawal.findUnique({ where: { id: withdrawalId } });
        if (!withdrawal)
            return { ok: false, error: 'Withdrawal not found' };
        const updated = await prisma.withdrawal.update({
            where: { id: withdrawalId },
            data: { status: WithdrawalStatus.FAILED, failedAt: new Date(), processedById: operatorId, metadata: JSON.stringify({ ...(withdrawal.metadata ? JSON.parse(withdrawal.metadata) : {}), failureReason: errorMessage }) },
        });
        // Return credits to available
        await prisma.playerWallet.update({
            where: { robloxUserId: withdrawal.robloxUserId },
            data: { availableCredits: { increment: withdrawal.amountCredits }, pendingWithdrawal: { decrement: withdrawal.amountCredits } },
        });
        await prisma.auditLog.create({
            data: {
                action: 'MARK_WITHDRAWAL_FAILED',
                entityType: 'withdrawal',
                entityId: withdrawalId,
                userId: operatorId,
                oldValue: JSON.stringify({ status: withdrawal.status }),
                newValue: JSON.stringify({ status: updated.status, errorMessage }),
            },
        });
        await prisma.operatorLog.create({
            data: { operatorId, action: 'MARK_WITHDRAWAL_FAILED', targetUserId: withdrawal.robloxUserId, details: JSON.stringify({ withdrawalId, errorMessage }) },
        });
        return { ok: true, withdrawalId: updated.id };
    },
    async getPendingWithdrawals(page = 1, limit = 50, status) {
        const where = status ? { status } : { status: { in: [WithdrawalStatus.PENDING, WithdrawalStatus.APPROVED] } };
        const [withdrawals, total] = await Promise.all([
            prisma.withdrawal.findMany({
                where,
                orderBy: { requestedAt: 'desc' },
                skip: (page - 1) * limit,
                take: limit,
            }),
            prisma.withdrawal.count({ where }),
        ]);
        return { withdrawals, total, page, limit, totalPages: Math.ceil(total / limit) };
    },
    async getWithdrawalsByUser(robloxUserId) {
        return prisma.withdrawal.findMany({
            where: { robloxUserId },
            orderBy: { requestedAt: 'desc' },
        });
    },
    creditsToRobux(credits, rate) {
        return Math.floor(credits / rate);
    },
    async getAuditStats() {
        const [totalLogs, byAction, byEntityType] = await Promise.all([
            prisma.auditLog.count(),
            prisma.auditLog.groupBy({ by: ['action'], _count: true, orderBy: { _count: { action: 'desc' } }, take: 10 }),
            prisma.auditLog.groupBy({ by: ['entityType'], _count: true, orderBy: { _count: { entityType: 'desc' } } }),
        ]);
        return { totalLogs, byAction, byEntityType };
    },
    async getActionSummary(days = 7) {
        const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
        const logs = await prisma.auditLog.findMany({
            where: { createdAt: { gte: since } },
            select: { action: true, createdAt: true, entityType: true, entityId: true },
            orderBy: { createdAt: 'desc' },
        });
        return logs;
    },
    async exportAuditLogs(format = 'json', days = 30) {
        const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
        const logs = await prisma.auditLog.findMany({
            where: { createdAt: { gte: since } },
            orderBy: { createdAt: 'desc' },
        });
        if (format === 'csv') {
            const headers = ['id', 'action', 'entityType', 'entityId', 'userId', 'oldValue', 'newValue', 'metadata', 'ipAddress', 'userAgent', 'createdAt'];
            const rows = logs.map(log => [
                log.id, log.action, log.entityType, log.entityId, log.userId,
                log.oldValue || '', log.newValue || '', log.metadata || '',
                log.ipAddress || '', log.userAgent || '', log.createdAt.toISOString()
            ]);
            return [headers.join(','), ...rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(','))].join('\n');
        }
        return JSON.stringify(logs, null, 2);
    },
};
//# sourceMappingURL=withdrawal.service.js.map