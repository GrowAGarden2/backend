import { Prisma } from '@prisma/client';
export type PrismaTransactionClient = Prisma.TransactionClient;
export interface AuditLogInput {
    action: string;
    entityType: string;
    entityId: string;
    actorId?: string;
    metadata?: string;
}
export interface AuditLogFilters {
    action?: string;
    entityType?: string;
    entityId?: string;
    actorId?: string;
    startDate?: Date;
    endDate?: Date;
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
export declare const auditService: {
    log(input: AuditLogInput, tx?: PrismaTransactionClient): Promise<{
        id: string;
        createdAt: Date;
        action: string;
        entityType: string;
        entityId: string;
        actorId: string | null;
        metadata: string | null;
    }>;
    getAuditLogs(filters?: AuditLogFilters): Promise<PaginatedResult<any>>;
    exportAuditLogs(filters?: Omit<AuditLogFilters, "page" | "limit">): Promise<string>;
};
//# sourceMappingURL=audit.service.d.ts.map