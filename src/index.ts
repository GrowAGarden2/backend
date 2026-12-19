import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import withdrawalRoutes from './routes/withdrawal.routes';
import authRoutes from './routes/auth.routes';
import { PrismaClient } from '@prisma/client';

const app = express();
const prisma = new PrismaClient();

const PORT = process.env.PORT || 3000;
const CORS_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:5173';

// Security middleware
app.use(helmet({
  contentSecurityPolicy: false, // Disable for API
}));
app.use(cors({
  origin: CORS_ORIGIN,
  credentials: true,
}));
app.use(express.json({ limit: '1mb' }));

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
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1', withdrawalRoutes);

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
app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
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

export default app;
// Force rebuild
// Force redeploy Sat Dec 19 10:51:18 MPST 2026
