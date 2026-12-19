"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.payoutService = void 0;
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
exports.payoutService = {
    async getConfig() {
        const record = await prisma.payoutConfig.findFirst({ where: { isActive: true } });
        if (!record)
            return null;
        return {
            id: record.id,
            groupId: record.groupId,
            minWithdrawal: record.minWithdrawal,
            maxWithdrawal: record.maxWithdrawal,
            creditsPerRobux: record.creditsPerRobux,
            providerType: record.providerType,
            providerConfig: record.providerConfig,
        };
    },
    async updateConfig(cfg, updatedBy) {
        const existing = await prisma.payoutConfig.findFirst({ where: { isActive: true } });
        if (existing) {
            await prisma.payoutConfig.update({
                where: { id: existing.id },
                data: {
                    ...(cfg.groupId !== undefined && { groupId: cfg.groupId }),
                    ...(cfg.minWithdrawal !== undefined && { minWithdrawal: cfg.minWithdrawal }),
                    ...(cfg.maxWithdrawal !== undefined && { maxWithdrawal: cfg.maxWithdrawal }),
                    ...(cfg.creditsPerRobux !== undefined && { creditsPerRobux: cfg.creditsPerRobux }),
                    ...(cfg.providerType !== undefined && { providerType: cfg.providerType }),
                    ...(cfg.providerConfig !== undefined && { providerConfig: cfg.providerConfig }),
                    updatedBy,
                },
            });
        }
        else {
            await prisma.payoutConfig.create({
                data: {
                    groupId: cfg.groupId || '506432794',
                    minWithdrawal: cfg.minWithdrawal || 100,
                    maxWithdrawal: cfg.maxWithdrawal || 10000,
                    creditsPerRobux: cfg.creditsPerRobux || 100,
                    providerType: cfg.providerType || 'MANUAL',
                    providerConfig: (cfg.providerConfig || {}),
                    updatedBy,
                },
            });
        }
    },
    async createPayoutLog(withdrawalId, operatorId, payoutReference, amountRobux) {
        await prisma.groupPayoutLog.create({
            data: {
                withdrawalId,
                operatorId,
                payoutReference,
                amountRobux,
                status: 'COMPLETED',
            },
        });
    },
    async getPayoutByWithdrawalId(withdrawalId) {
        return prisma.groupPayoutLog.findUnique({ where: { withdrawalId } });
    },
    async getPayoutHistory(page = 1, limit = 50) {
        const skip = (page - 1) * limit;
        const [data, total] = await Promise.all([
            prisma.groupPayoutLog.findMany({
                orderBy: { createdAt: 'desc' },
                skip,
                take: limit,
                include: { operator: { select: { id: true, email: true } } },
            }),
            prisma.groupPayoutLog.count(),
        ]);
        return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
    },
};
//# sourceMappingURL=payout.service.js.map