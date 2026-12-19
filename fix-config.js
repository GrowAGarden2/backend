const fs = require('fs');
const filePath = './dist/services/config.service.js';
let content = fs.readFileSync(filePath, 'utf8');

// Fix the configService object
const newConfigService = `exports.configService = {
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
};`;

// Replace the configService object
content = content.replace(
    /exports\.configService = \{[\s\S]*?\n\};/,
    newConfigService
);

// Remove the config export
content = content.replace(
    /exports\.config = \{[\s\S]*?\n\};/,
    ''
);

// Fix the initial void 0 assignment
content = content.replace(
    'exports.config = exports.configService = void 0;',
    'exports.configService = void 0;'
);

fs.writeFileSync(filePath, content);
console.log('Fixed config.service.js');
