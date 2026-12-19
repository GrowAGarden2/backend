"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.configService = void 0;
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
const defaultWithdrawalConfig = {
    minCredits: 100,
    maxCredits: 10000,
    creditsToRobuxRate: 20,
    cooldownHours: 24,
    requireApproval: true,
    autoRejectAfterHours: 168,
};
const defaultRewardConfig = {
    creditsPerInterval: 5,
    intervalSeconds: 600,
    maxDailyCredits: 100,
    eligiblePlaytimeWindowSeconds: 300,
};
const configCache = new Map();
const CACHE_TTL_MS = 60 * 1000;
async function getConfigValue(key, defaultValue) {
    const cached = configCache.get(key);
    if (cached && Date.now() < cached.expiresAt) {
        return cached.value;
    }
    const record = await prisma.configValue.findUnique({ where: { key } });
    if (record) {
        const value = JSON.parse(record.value);
        configCache.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS });
        return value;
    }
    configCache.set(key, { value: defaultValue, expiresAt: Date.now() + CACHE_TTL_MS });
    return defaultValue;
}
async function setConfigValue(key, value, isPublic = false) {
    await prisma.configValue.upsert({
        where: { key },
        update: { value: JSON.stringify(value), isPublic },
        create: { key, value: JSON.stringify(value), isPublic },
    });
    configCache.delete(key);
}
exports.configService = {
    async getWithdrawalConfig() {
        return getConfigValue('withdrawal', defaultWithdrawalConfig);
    },
    async getRewardConfig() {
        return getConfigValue('reward', defaultRewardConfig);
    },
    async setWithdrawalConfig(config) {
        const current = await this.getWithdrawalConfig();
        const merged = { ...current, ...config };
        await setConfigValue('withdrawal', merged);
        return merged;
    },
    async setRewardConfig(config) {
        const current = await this.getRewardConfig();
        const merged = { ...current, ...config };
        await setConfigValue('reward', merged);
        return merged;
    },
    async initializeDefaults() {
        await setConfigValue('withdrawal', defaultWithdrawalConfig, true);
        await setConfigValue('reward', defaultRewardConfig, true);
        // Create default payout config
        const existingPayout = await prisma.payoutConfig.findFirst();
        if (!existingPayout) {
            await prisma.payoutConfig.create({
                data: {
                    groupId: process.env.GROUP_ID || '506432794',
                    provider: 'manual',
                    providerConfig: JSON.stringify({}),
                },
            });
        }
    },
    async getAllPublic() {
        const records = await prisma.configValue.findMany({ where: { isPublic: true } });
        const result = {};
        for (const r of records) {
            result[r.key] = JSON.parse(r.value);
        }
        return result;
    },
    async getByKey(key) {
        const record = await prisma.configValue.findUnique({ where: { key } });
        return record ? JSON.parse(record.value) : null;
    },
    async set(key, value, isPublic = false) {
        await setConfigValue(key, value, isPublic);
    },
    async bulkSet(configs) {
        for (const [key, value] of Object.entries(configs)) {
            await setConfigValue(key, value, false);
        }
    },
    async delete(key) {
        await prisma.configValue.delete({ where: { key } });
        configCache.delete(key);
    },
    async resetToDefault() {
        await setConfigValue('withdrawal', defaultWithdrawalConfig, true);
        await setConfigValue('reward', defaultRewardConfig, true);
    },
};
//# sourceMappingURL=config.service.js.map