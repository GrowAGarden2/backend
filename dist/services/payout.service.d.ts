export interface PayoutConfigData {
    id: string;
    groupId: string;
    minWithdrawal: number;
    maxWithdrawal: number;
    creditsPerRobux: number;
    providerType: string;
    providerConfig: any;
}
export declare const payoutService: {
    getConfig(): Promise<PayoutConfigData | null>;
    updateConfig(cfg: Partial<PayoutConfigData>, updatedBy: string): Promise<void>;
    createPayoutLog(withdrawalId: string, operatorId: string, payoutReference: string, amountRobux: number): Promise<void>;
    getPayoutByWithdrawalId(withdrawalId: string): Promise<{
        id: string;
        createdAt: Date;
        amountRobux: number;
        status: string;
        payoutReference: string;
        withdrawalId: string;
        operatorId: string;
    } | null>;
    getPayoutHistory(page?: number, limit?: number): Promise<{
        data: ({
            operator: {
                id: string;
                email: string;
            };
        } & {
            id: string;
            createdAt: Date;
            amountRobux: number;
            status: string;
            payoutReference: string;
            withdrawalId: string;
            operatorId: string;
        })[];
        total: number;
        page: number;
        limit: number;
        totalPages: number;
    }>;
};
//# sourceMappingURL=payout.service.d.ts.map