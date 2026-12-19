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
export declare const configService: {
    getWithdrawalConfig(): Promise<WithdrawalConfig>;
    getRewardConfig(): Promise<RewardConfig>;
    setWithdrawalConfig(config: Partial<WithdrawalConfig>): Promise<WithdrawalConfig>;
    setRewardConfig(config: Partial<RewardConfig>): Promise<RewardConfig>;
    initializeDefaults(): Promise<void>;
    getAllPublic(): Promise<Record<string, any>>;
    getByKey(key: string): Promise<any>;
    set(key: string, value: any, isPublic?: boolean): Promise<void>;
    bulkSet(configs: Record<string, any>): Promise<void>;
    delete(key: string): Promise<void>;
    resetToDefault(): Promise<void>;
};
//# sourceMappingURL=config.service.d.ts.map