"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.playerService = void 0;
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
exports.playerService = {
    async syncWallet(data) {
        const lastRewardTime = data.wallet.lastRewardTime instanceof Date
            ? data.wallet.lastRewardTime
            : new Date(typeof data.wallet.lastRewardTime === 'number' ? data.wallet.lastRewardTime * 1000 : data.wallet.lastRewardTime);
        const wallet = await prisma.playerWallet.upsert({
            where: { robloxUserId: data.userId },
            update: {
                robloxUsername: data.username,
                robloxDisplayName: data.displayName,
                availableCredits: data.wallet.availableCredits,
                pendingWithdrawal: data.wallet.pendingWithdrawal,
                lifetimeEarned: data.wallet.lifetimeEarned,
                lifetimeWithdrawn: data.wallet.lifetimeWithdrawn,
                eligiblePlaytime: data.wallet.eligiblePlaytime,
                lastRewardTime,
                lastSyncedAt: new Date(),
            },
            create: {
                robloxUserId: data.userId,
                robloxUsername: data.username,
                robloxDisplayName: data.displayName,
                availableCredits: data.wallet.availableCredits,
                pendingWithdrawal: data.wallet.pendingWithdrawal,
                lifetimeEarned: data.wallet.lifetimeEarned,
                lifetimeWithdrawn: data.wallet.lifetimeWithdrawn,
                eligiblePlaytime: data.wallet.eligiblePlaytime,
                lastRewardTime,
            },
        });
        return { ok: true, wallet };
    },
    async getWallet(userId) {
        const wallet = await prisma.playerWallet.findUnique({ where: { robloxUserId: userId } });
        if (!wallet)
            return null;
        return {
            userId: wallet.robloxUserId,
            username: wallet.robloxUsername,
            displayName: wallet.robloxDisplayName,
            availableCredits: wallet.availableCredits,
            pendingWithdrawal: wallet.pendingWithdrawal,
            lifetimeEarned: wallet.lifetimeEarned,
            lifetimeWithdrawn: wallet.lifetimeWithdrawn,
            eligiblePlaytime: wallet.eligiblePlaytime,
            lastRewardTime: wallet.lastRewardTime?.getTime() ?? 0,
            lastSyncedAt: wallet.lastSyncedAt.getTime(),
        };
    },
    async getWalletByRobloxId(robloxUserId) {
        return this.getWallet(robloxUserId);
    },
    async getDiscrepancies() {
        return [];
    },
    async getAllWallets(page = 1, limit = 50) {
        const [wallets, total] = await Promise.all([
            prisma.playerWallet.findMany({
                orderBy: { lastSyncedAt: 'desc' },
                skip: (page - 1) * limit,
                take: limit,
            }),
            prisma.playerWallet.count(),
        ]);
        return { wallets, total, page, limit, totalPages: Math.ceil(total / limit) };
    },
};
//# sourceMappingURL=player.service.js.map