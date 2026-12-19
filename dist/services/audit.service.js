"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.auditService = void 0;
const prisma_1 = require("../lib/prisma");
function getClient(tx) {
    return tx ?? prisma_1.prisma;
}
exports.auditService = {
    async log(input, tx) {
        const client = getClient(tx);
        return client.auditLog.create({
            data: {
                action: input.action,
                entityType: input.entityType,
                entityId: input.entityId,
                actorId: input.actorId,
                metadata: input.metadata ?? null,
            },
        });
    },
    async getAuditLogs(filters = {}) {
        const { action, entityType, entityId, actorId, startDate, endDate, page = 1, limit = 100 } = filters;
        const skip = (page - 1) * limit;
        const where = {};
        if (action)
            where.action = action;
        if (entityType)
            where.entityType = entityType;
        if (entityId)
            where.entityId = entityId;
        if (actorId)
            where.actorId = actorId;
        if (startDate || endDate) {
            where.createdAt = {};
            if (startDate)
                where.createdAt.gte = startDate;
            if (endDate)
                where.createdAt.lte = endDate;
        }
        const [data, total] = await Promise.all([
            prisma_1.prisma.auditLog.findMany({
                where,
                orderBy: { createdAt: 'desc' },
                skip,
                take: limit,
            }),
            prisma_1.prisma.auditLog.count({ where }),
        ]);
        return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
    },
    async exportAuditLogs(filters = {}) {
        const { action, entityType, entityId, actorId, startDate, endDate } = filters;
        const where = {};
        if (action)
            where.action = action;
        if (entityType)
            where.entityType = entityType;
        if (entityId)
            where.entityId = entityId;
        if (actorId)
            where.actorId = actorId;
        if (startDate || endDate) {
            where.createdAt = {};
            if (startDate)
                where.createdAt.gte = startDate;
            if (endDate)
                where.createdAt.lte = endDate;
        }
        const logs = await prisma_1.prisma.auditLog.findMany({
            where,
            orderBy: { createdAt: 'desc' },
        });
        const headers = ['id', 'action', 'entityType', 'entityId', 'actorId', 'metadata', 'createdAt'];
        const rows = logs.map(log => [
            log.id,
            log.action,
            log.entityType,
            log.entityId,
            log.actorId || '',
            JSON.stringify(log.metadata || {}),
            log.createdAt.toISOString(),
        ]);
        return [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    },
};
//# sourceMappingURL=audit.service.js.map