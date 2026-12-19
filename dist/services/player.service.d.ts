export interface WalletSyncData {
    userId: string;
    username: string;
    displayName: string;
    wallet: {
        availableCredits: number;
        pendingWithdrawal: number;
        lifetimeEarned: number;
        lifetimeWithdrawn: number;
        eligiblePlaytime: number;
        lastRewardTime: number | Date;
    };
}
export declare const playerService: {
    syncWallet(data: WalletSyncData): Promise<{
        ok: boolean;
        wallet: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            robloxUserId: string;
            robloxUsername: string;
            robloxDisplayName: string;
            availableCredits: number;
            pendingWithdrawal: number;
            lifetimeEarned: number;
            lifetimeWithdrawn: number;
            eligiblePlaytime: number;
            lastRewardTime: Date | null;
            lastSyncedAt: Date;
        };
    }>;
    getWallet(userId: string): Promise<{
        userId: string;
        username: string;
        displayName: string;
        availableCredits: number;
        pendingWithdrawal: number;
        lifetimeEarned: number;
        lifetimeWithdrawn: number;
        eligiblePlaytime: number;
        lastRewardTime: number;
        lastSyncedAt: number;
    } | null>;
    getWalletByRobloxId(robloxUserId: string): Promise<{
        userId: string;
        username: string;
        displayName: string;
        availableCredits: number;
        pendingWithdrawal: number;
        lifetimeEarned: number;
        lifetimeWithdrawn: number;
        eligiblePlaytime: number;
        lastRewardTime: number;
        lastSyncedAt: number;
    } | null>;
    getDiscrepancies(): Promise<never[]>;
    getAllWallets(page?: number, limit?: number): Promise<{
        wallets: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            robloxUserId: string;
            robloxUsername: string;
            robloxDisplayName: string;
            availableCredits: number;
            pendingWithdrawal: number;
            lifetimeEarned: number;
            lifetimeWithdrawn: number;
            eligiblePlaytime: number;
            lastRewardTime: Date | null;
            lastSyncedAt: Date;
        }[];
        total: number;
        page: number;
        limit: number;
        totalPages: number;
    }>;
};
//# sourceMappingURL=player.service.d.ts.map