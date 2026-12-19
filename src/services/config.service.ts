import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export interface WithdrawalConfig {
  minCredits: number;
  maxCredits: number;
  creditsToRobuxRate: number;
  cooldownHours: number;
  requireApproval: boolean;
  autoRejectAfterHours: number;
}

export interface RewardConfig {
  creditsPerInterval: number;
  intervalSeconds: number;
  maxDailyCredits: number;
  eligiblePlaytimeWindowSeconds: number;
}

const defaultWithdrawalConfig: WithdrawalConfig = {
  minCredits: 100,
  maxCredits: 10000,
  creditsToRobuxRate: 20,
  cooldownHours: 24,
  requireApproval: true,
  autoRejectAfterHours: 168,
};

const defaultRewardConfig: RewardConfig = {
  creditsPerInterval: 5,
  intervalSeconds: 600,
  maxDailyCredits: 100,
  eligiblePlaytimeWindowSeconds: 300,
};

const configCache = new Map<string, { value: any; expiresAt: number }>();
const CACHE_TTL_MS = 60 * 1000;

async function getConfigValue<T>(key: string, defaultValue: T): Promise<T> {
  const cached = configCache.get(key);
  if (cached && Date.now() < cached.expiresAt) {
    return cached.value as T;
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

async function setConfigValue(key: string, value: any, isPublic = false): Promise<void> {
  await prisma.configValue.upsert({
    where: { key },
    update: { value: JSON.stringify(value), isPublic },
    create: { key, value: JSON.stringify(value), isPublic },
  });
  configCache.delete(key);
}

export const configService = {
  async getWithdrawalConfig(): Promise<WithdrawalConfig> {
    return getConfigValue('withdrawal', defaultWithdrawalConfig);
  },

  async getRewardConfig(): Promise<RewardConfig> {
    return getConfigValue('reward', defaultRewardConfig);
  },

  async setWithdrawalConfig(config: Partial<WithdrawalConfig>): Promise<WithdrawalConfig> {
    const current = await this.getWithdrawalConfig();
    const merged = { ...current, ...config };
    await setConfigValue('withdrawal', merged);
    return merged;
  },

  async setRewardConfig(config: Partial<RewardConfig>): Promise<RewardConfig> {
    const current = await this.getRewardConfig();
    const merged = { ...current, ...config };
    await setConfigValue('reward', merged);
    return merged;
  },

  async initializeDefaults(): Promise<void> {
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

  async getAllPublic(): Promise<Record<string, any>> {
    const records = await prisma.configValue.findMany({ where: { isPublic: true } });
    const result: Record<string, any> = {};
    for (const r of records) {
      result[r.key] = JSON.parse(r.value);
    }
    return result;
  },

  async getByKey(key: string): Promise<any> {
    const record = await prisma.configValue.findUnique({ where: { key } });
    return record ? JSON.parse(record.value) : null;
  },

  async set(key: string, value: any, isPublic = false): Promise<void> {
    await setConfigValue(key, value, isPublic);
  },

  async bulkSet(configs: Record<string, any>): Promise<void> {
    for (const [key, value] of Object.entries(configs)) {
      await setConfigValue(key, value, false);
    }
  },

  async delete(key: string): Promise<void> {
    await prisma.configValue.delete({ where: { key } });
    configCache.delete(key);
  },

  async resetToDefault(): Promise<void> {
    await setConfigValue('withdrawal', defaultWithdrawalConfig, true);
    await setConfigValue('reward', defaultRewardConfig, true);
  },
};
