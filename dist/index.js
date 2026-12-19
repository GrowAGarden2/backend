"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const withdrawal_routes_1 = __importDefault(require("./routes/withdrawal.routes"));
const auth_routes_1 = __importDefault(require("./routes/auth.routes"));
const client_1 = require("@prisma/client");
const app = (0, express_1.default)();
const prisma = new client_1.PrismaClient();
const PORT = process.env.PORT || 3000;
const CORS_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:5173';
// Security middleware
app.use((0, helmet_1.default)({
    contentSecurityPolicy: false, // Disable for API
}));
app.use((0, cors_1.default)({
    origin: CORS_ORIGIN,
    credentials: true,
}));
app.use(express_1.default.json({ limit: '1mb' }));
// Request logging
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
    next();
});
// Test route with unique marker
app.get('/api/v1/test', (req, res) => {
    res.json({ ok: true, message: 'Test route works - DEPLOY_MARKER_20261219' });
});
// Health endpoint with unique marker
app.get('/health', (req, res) => {
    res.json({ ok: true, timestamp: new Date().toISOString(), marker: 'DEPLOY_MARKER_20261219' });
});
// Routes
app.use('/api/v1/auth', auth_routes_1.default);
app.use('/api/v1', withdrawal_routes_1.default);
// Root endpoint
app.get('/', (req, res) => {
    res.json({
        name: 'Magic Incremental Backend',
        version: '1.0.0',
        status: 'running',
        timestamp: new Date().toISOString(),
        marker: 'DEPLOY_MARKER_20261219'
    });
});
// 404 handler
app.use((req, res) => {
    res.status(404).json({ error: 'Not found', marker: 'DEPLOY_MARKER_20261219' });
});
// Error handler
app.use((err, req, res, next) => {
    console.error('Unhandled error:', err);
    res.status(500).json({ error: 'Internal server error' });
});
// Graceful shutdown
async function shutdown() {
    console.log('Shutting down...');
    await prisma.$disconnect();
    process.exit(0);
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
// Start server
app.listen(PORT, () => {
    console.log(`[Server] Running on port ${PORT}`);
    console.log(`[Server] CORS origin: ${CORS_ORIGIN}`);
    console.log(`[Server] Environment: ${process.env.NODE_ENV || 'development'}`);
});
exports.default = app;
// Force rebuild
// Force redeploy Sat Dec 19 10:51:18 MPST 2026
//# sourceMappingURL=index.js.map