"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const zod_1 = require("zod");
const withdrawal_service_1 = require("../services/withdrawal.service");
const auth_1 = require("../middleware/auth");
const errors_1 = require("../utils/errors");
const router = (0, express_1.Router)();
// Validation schemas
const approveSchema = zod_1.z.object({
    withdrawalId: zod_1.z.string().min(1),
});
const rejectSchema = zod_1.z.object({
    withdrawalId: zod_1.z.string().min(1),
    reason: zod_1.z.string().min(1),
});
const markPaidSchema = zod_1.z.object({
    withdrawalId: zod_1.z.string().min(1),
    payoutReference: zod_1.z.string().min(1),
});
const markFailedSchema = zod_1.z.object({
    withdrawalId: zod_1.z.string().min(1),
    reason: zod_1.z.string().min(1),
});
const listQuerySchema = zod_1.z.object({
    status: zod_1.z.enum(['PENDING', 'APPROVED', 'REJECTED', 'PAID', 'FAILED']).optional(),
    robloxUserId: zod_1.z.string().optional(),
    startDate: zod_1.z.string().datetime().optional(),
    endDate: zod_1.z.string().datetime().optional(),
    page: zod_1.z.coerce.number().int().positive().optional(),
    limit: zod_1.z.coerce.number().int().positive().max(100).optional(),
});
// GET /api/v1/dashboard/stats - Dashboard statistics
router.get('/stats', auth_1.requireAuth, async (req, res) => {
    const stats = await withdrawal_service_1.withdrawalService.getAuditStats();
    res.json({ ok: true, stats });
});
// GET /api/v1/dashboard/action-summary - Action summary for charts
router.get('/action-summary', auth_1.requireAuth, async (req, res) => {
    const days = req.query.days ? parseInt(req.query.days, 10) : 7;
    const summary = await withdrawal_service_1.withdrawalService.getActionSummary(days);
    res.json({ ok: true, summary });
});
// GET /api/v1/dashboard/withdrawals - List withdrawals with filters
router.get('/withdrawals', auth_1.requireAuth, async (req, res) => {
    try {
        const filters = listQuerySchema.parse(req.query);
        const result = await withdrawal_service_1.withdrawalService.getWithdrawals({
            status: filters.status,
            robloxUserId: filters.robloxUserId,
            startDate: filters.startDate ? new Date(filters.startDate) : undefined,
            endDate: filters.endDate ? new Date(filters.endDate) : undefined,
            page: filters.page,
            limit: filters.limit,
        });
        res.json({ ok: true, ...result });
    }
    catch (error) {
        if (error instanceof zod_1.z.ZodError) {
            throw new errors_1.AppError('Invalid query parameters', 400, 'VALIDATION_ERROR', error.errors);
        }
        throw error;
    }
});
// GET /api/v1/dashboard/withdrawals/pending - Get pending withdrawals
router.get('/withdrawals/pending', auth_1.requireAuth, async (req, res) => {
    const page = req.query.page ? parseInt(req.query.page, 10) : 1;
    const limit = req.query.limit ? parseInt(req.query.limit, 10) : 50;
    const result = await withdrawal_service_1.withdrawalService.getPendingWithdrawals(page, limit);
    res.json({ ok: true, ...result });
});
// POST /api/v1/dashboard/withdrawals/:id/approve - Approve withdrawal
router.post('/withdrawals/:id/approve', auth_1.requireAuth, (0, auth_1.requireRole)('OPERATOR'), async (req, res) => {
    try {
        const { withdrawalId } = approveSchema.parse({ withdrawalId: req.params.id });
        const operatorId = req.user.id;
        const withdrawal = await withdrawal_service_1.withdrawalService.approveWithdrawal(withdrawalId, operatorId);
        res.json({ ok: true, withdrawal });
    }
    catch (error) {
        if (error instanceof zod_1.z.ZodError) {
            throw new errors_1.AppError('Invalid request body', 400, 'VALIDATION_ERROR', error.errors);
        }
        throw error;
    }
});
// POST /api/v1/dashboard/withdrawals/:id/reject - Reject withdrawal
router.post('/withdrawals/:id/reject', auth_1.requireAuth, (0, auth_1.requireRole)('OPERATOR'), async (req, res) => {
    try {
        const { withdrawalId, reason } = rejectSchema.parse({
            withdrawalId: req.params.id,
            reason: req.body.reason,
        });
        const operatorId = req.user.id;
        const withdrawal = await withdrawal_service_1.withdrawalService.rejectWithdrawal(withdrawalId, operatorId, reason);
        res.json({ ok: true, withdrawal });
    }
    catch (error) {
        if (error instanceof zod_1.z.ZodError) {
            throw new errors_1.AppError('Invalid request body', 400, 'VALIDATION_ERROR', error.errors);
        }
        throw error;
    }
});
// POST /api/v1/dashboard/withdrawals/:id/mark-paid - Mark withdrawal as paid
router.post('/withdrawals/:id/mark-paid', auth_1.requireAuth, (0, auth_1.requireRole)('OPERATOR'), async (req, res) => {
    try {
        const { withdrawalId, payoutReference } = markPaidSchema.parse({
            withdrawalId: req.params.id,
            payoutReference: req.body.payoutReference,
        });
        const operatorId = req.user.id;
        const withdrawal = await withdrawal_service_1.withdrawalService.markWithdrawalPaid(withdrawalId, operatorId, payoutReference);
        res.json({ ok: true, withdrawal });
    }
    catch (error) {
        if (error instanceof zod_1.z.ZodError) {
            throw new errors_1.AppError('Invalid request body', 400, 'VALIDATION_ERROR', error.errors);
        }
        throw error;
    }
});
// POST /api/v1/dashboard/withdrawals/:id/mark-failed - Mark withdrawal as failed
router.post('/withdrawals/:id/mark-failed', auth_1.requireAuth, (0, auth_1.requireRole)('OPERATOR'), async (req, res) => {
    try {
        const { withdrawalId, reason } = markFailedSchema.parse({
            withdrawalId: req.params.id,
            reason: req.body.reason,
        });
        const operatorId = req.user.id;
        const withdrawal = await withdrawal_service_1.withdrawalService.markWithdrawalFailed(withdrawalId, operatorId, reason);
        res.json({ ok: true, withdrawal });
    }
    catch (error) {
        if (error instanceof zod_1.z.ZodError) {
            throw new errors_1.AppError('Invalid request body', 400, 'VALIDATION_ERROR', error.errors);
        }
        throw error;
    }
});
// GET /api/v1/dashboard/audit - Get audit logs
router.get('/audit', auth_1.requireAuth, async (req, res) => {
    const page = req.query.page ? parseInt(req.query.page, 10) : 1;
    const limit = req.query.limit ? parseInt(req.query.limit, 10) : 100;
    const action = req.query.action;
    const entityType = req.query.entityType;
    const entityId = req.query.entityId;
    const actorId = req.query.actorId;
    const startDate = req.query.startDate ? new Date(req.query.startDate) : undefined;
    const endDate = req.query.endDate ? new Date(req.query.endDate) : undefined;
    const result = await withdrawal_service_1.withdrawalService.getAuditLogs({
        action,
        entityType,
        entityId,
        actorId,
        startDate,
        endDate,
        page,
        limit,
    });
    res.json({ ok: true, ...result });
});
// GET /api/v1/dashboard/audit/export - Export audit logs as CSV
router.get('/audit/export', auth_1.requireAuth, (0, auth_1.requireRole)('ADMIN'), async (req, res) => {
    const action = req.query.action;
    const entityType = req.query.entityType;
    const entityId = req.query.entityId;
    const actorId = req.query.actorId;
    const startDate = req.query.startDate ? new Date(req.query.startDate) : undefined;
    const endDate = req.query.endDate ? new Date(req.query.endDate) : undefined;
    const csv = await withdrawal_service_1.withdrawalService.exportAuditLogs({
        action,
        entityType,
        entityId,
        actorId,
        startDate,
        endDate,
    });
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="audit-logs-${new Date().toISOString().split('T')[0]}.csv"`);
    res.send(csv);
});
// GET /api/v1/dashboard/payouts - Get payout history
router.get('/payouts', auth_1.requireAuth, async (req, res) => {
    const page = req.query.page ? parseInt(req.query.page, 10) : 1;
    const limit = req.query.limit ? parseInt(req.query.limit, 10) : 50;
    const result = await withdrawal_service_1.withdrawalService.getPayoutHistory(page, limit);
    res.json({ ok: true, ...result });
});
exports.default = router;
//# sourceMappingURL=dashboard.routes.js.map