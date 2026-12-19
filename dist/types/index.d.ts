export interface JWTPayload {
    id: string;
    email: string;
    role: string;
}
export type Role = 'ADMIN' | 'OPERATOR' | 'VIEWER';
export type WithdrawalStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'PAID' | 'FAILED';
export interface WithdrawalCreateInput {
    robloxUserId: string;
    amountCredits: number;
    amountRobux: number;
    idempotencyKey: string;
}
export interface WithdrawalFilters {
    status?: WithdrawalStatus;
    robloxUserId?: string;
    page?: number;
    limit?: number;
}
export interface PaginatedResult<T> {
    data: T[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
}
export interface PlayerWalletData {
    robloxUserId: string;
    availableCredits: number;
    pendingWithdrawal: number;
    lifetimeEarned: number;
    lifetimeWithdrawn: number;
    eligiblePlaytime: number;
    lastSyncAt: Date;
}
export interface RewardConfig {
    minWithdrawalCredits: number;
    maxWithdrawalCredits: number;
    creditsPerRobux: number;
    rewardRatePer10Min: number;
    minEligiblePlaytimeSeconds: number;
}
export interface PayoutConfigData {
    id: string;
    groupId: string;
    minWithdrawal: number;
    maxWithdrawal: number;
    creditsPerRobux: number;
    providerType: string;
    providerConfig: any;
}
export interface AuditLogInput {
    action: string;
    entityType: string;
    entityId: string;
    userId?: string;
    metadata?: any;
}
export interface AuditLogFilters {
    action?: string;
    entityType?: string;
    entityId?: string;
    userId?: string;
    startDate?: Date;
    endDate?: Date;
    page?: number;
    limit?: number;
}
export interface PayoutProviderConfig {
    type: 'MANUAL' | 'AUTO';
    apiEndpoint?: string;
    apiKey?: string;
}
//# sourceMappingURL=index.d.ts.map