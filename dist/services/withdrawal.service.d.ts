export interface WithdrawalRequest {
    player: {
        userId: string;
        username: string;
        displayName: string;
    };
    amountCredits: number;
    idempotencyKey: string;
    metadata?: Record<string, any>;
}
export interface WithdrawalResponse {
    ok: boolean;
    withdrawalId?: string;
    error?: string;
}
export interface WalletSyncRequest {
    userId: string;
    wallet: {
        availableCredits: number;
        pendingWithdrawal: number;
        lifetimeEarned: number;
        lifetimeWithdrawn: number;
        eligiblePlaytime: number;
        lastRewardTime: number | Date;
    };
}
export declare const withdrawalService: {
    createWithdrawal(request: WithdrawalRequest): Promise<WithdrawalResponse>;
    getWithdrawalById(id: string): Promise<{
        id: string;
        idempotencyKey: string;
        robloxUserId: string;
        username: string;
        amountCredits: number;
        amountRobux: number;
        status: string;
        reference: string | null;
        requestedAt: Date;
        approvedAt: Date | null;
        rejectedAt: Date | null;
        paidAt: Date | null;
        failedAt: Date | null;
        cancelledAt: Date | null;
        processedById: string | null;
        metadata: string | null;
    } | null>;
    getWithdrawalByIdempotencyKey(key: string): Promise<{
        id: string;
        idempotencyKey: string;
        robloxUserId: string;
        username: string;
        amountCredits: number;
        amountRobux: number;
        status: string;
        reference: string | null;
        requestedAt: Date;
        approvedAt: Date | null;
        rejectedAt: Date | null;
        paidAt: Date | null;
        failedAt: Date | null;
        cancelledAt: Date | null;
        processedById: string | null;
        metadata: string | null;
    } | null>;
    getWithdrawalStatus(withdrawalId: string): Promise<{
        withdrawalId: string;
        status: string;
        amountCredits: number;
        amountRobux: number;
        reference: string | null;
        requestedAt: Date;
        approvedAt: Date | null;
        rejectedAt: Date | null;
        paidAt: Date | null;
    } | null>;
    approveWithdrawal(withdrawalId: string, operatorId: string): Promise<{
        ok: boolean;
        error: string;
        withdrawalId?: undefined;
    } | {
        ok: boolean;
        withdrawalId: string;
        error?: undefined;
    }>;
    rejectWithdrawal(withdrawalId: string, operatorId: string, reason: string): Promise<{
        ok: boolean;
        error: string;
        withdrawalId?: undefined;
    } | {
        ok: boolean;
        withdrawalId: string;
        error?: undefined;
    }>;
    markWithdrawalPaid(withdrawalId: string, operatorId: string, reference: string): Promise<{
        ok: boolean;
        error: string;
        withdrawalId?: undefined;
    } | {
        ok: boolean;
        withdrawalId: string;
        error?: undefined;
    }>;
    markWithdrawalFailed(withdrawalId: string, operatorId: string, errorMessage: string): Promise<{
        ok: boolean;
        error: string;
        withdrawalId?: undefined;
    } | {
        ok: boolean;
        withdrawalId: string;
        error?: undefined;
    }>;
    getPendingWithdrawals(page?: number, limit?: number, status?: string): Promise<{
        withdrawals: {
            id: string;
            idempotencyKey: string;
            robloxUserId: string;
            username: string;
            amountCredits: number;
            amountRobux: number;
            status: string;
            reference: string | null;
            requestedAt: Date;
            approvedAt: Date | null;
            rejectedAt: Date | null;
            paidAt: Date | null;
            failedAt: Date | null;
            cancelledAt: Date | null;
            processedById: string | null;
            metadata: string | null;
        }[];
        total: number;
        page: number;
        limit: number;
        totalPages: number;
    }>;
    getWithdrawalsByUser(robloxUserId: string): Promise<{
        id: string;
        idempotencyKey: string;
        robloxUserId: string;
        username: string;
        amountCredits: number;
        amountRobux: number;
        status: string;
        reference: string | null;
        requestedAt: Date;
        approvedAt: Date | null;
        rejectedAt: Date | null;
        paidAt: Date | null;
        failedAt: Date | null;
        cancelledAt: Date | null;
        processedById: string | null;
        metadata: string | null;
    }[]>;
    creditsToRobux(credits: number, rate: number): number;
    getAuditStats(): Promise<{
        totalLogs: number;
        byAction: (import(".prisma/client").Prisma.PickEnumerable<import(".prisma/client").Prisma.AuditLogGroupByOutputType, "action"[]> & {
            _count: number;
        })[];
        byEntityType: (import(".prisma/client").Prisma.PickEnumerable<import(".prisma/client").Prisma.AuditLogGroupByOutputType, "entityType"[]> & {
            _count: number;
        })[];
    }>;
    getActionSummary(days?: number): Promise<{
        createdAt: Date;
        action: string;
        entityType: string;
        entityId: string;
    }[]>;
    exportAuditLogs(format?: string, days?: number): Promise<string>;
};
//# sourceMappingURL=withdrawal.service.d.ts.map