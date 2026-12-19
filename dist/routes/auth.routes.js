"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const client_1 = require("@prisma/client");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const auth_1 = require("../utils/auth");
const auth_2 = require("../middleware/auth");
const router = (0, express_1.Router)();
const prisma = new client_1.PrismaClient();
const Role = {
    ADMIN: 'ADMIN',
    OPERATOR: 'OPERATOR',
    VIEWER: 'VIEWER',
};
// POST /api/v1/auth/login - Login
router.post('/login', async (req, res, next) => {
    try {
        const { username, password } = req.body;
        if (!username || !password) {
            return res.status(400).json({ ok: false, error: 'Username and password required' });
        }
        const user = await prisma.user.findUnique({ where: { username } });
        if (!user) {
            return res.status(401).json({ ok: false, error: 'Invalid credentials' });
        }
        const valid = await bcryptjs_1.default.compare(password, user.passwordHash);
        if (!valid) {
            return res.status(401).json({ ok: false, error: 'Invalid credentials' });
        }
        if (!user.role || user.role === 'INACTIVE') {
            return res.status(403).json({ ok: false, error: 'Account disabled' });
        }
        const token = (0, auth_1.generateToken)({
            userId: user.id,
            username: user.username,
            role: user.role,
        });
        // Update last login
        await prisma.user.update({
            where: { id: user.id },
            data: { lastLoginAt: new Date() },
        });
        res.json({
            ok: true,
            token,
            user: { id: user.id, username: user.username, role: user.role },
        });
    }
    catch (error) {
        next(error);
    }
});
// POST /api/v1/auth/verify - Verify token
router.post('/verify', auth_2.requireAuth, async (req, res) => {
    res.json({ ok: true, user: req.user });
});
// POST /api/v1/auth/refresh - Refresh token
router.post('/refresh', auth_2.requireAuth, async (req, res) => {
    const token = (0, auth_1.generateToken)({
        userId: req.user.userId,
        username: req.user.username,
        role: req.user.role,
    });
    res.json({ ok: true, token });
});
// GET /api/v1/auth/me - Get current user
router.get('/me', auth_2.requireAuth, async (req, res) => {
    const user = await prisma.user.findUnique({
        where: { id: req.user.userId },
        select: { id: true, username: true, role: true, createdAt: true, lastLoginAt: true },
    });
    if (!user) {
        return res.status(404).json({ ok: false, error: 'User not found' });
    }
    res.json({ ok: true, user });
});
// POST /api/v1/auth/users - Create user (ADMIN only)
router.post('/users', auth_2.requireAuth, async (req, res, next) => {
    try {
        if (req.user.role !== Role.ADMIN) {
            return res.status(403).json({ ok: false, error: 'Admin required' });
        }
        const { username, email, password, role } = req.body;
        if (!username || !email || !password) {
            return res.status(400).json({ ok: false, error: 'Username, email, and password required' });
        }
        if (role && !Object.values(Role).includes(role)) {
            return res.status(400).json({ ok: false, error: 'Invalid role' });
        }
        const existing = await prisma.user.findUnique({ where: { username } });
        if (existing) {
            return res.status(409).json({ ok: false, error: 'Username already exists' });
        }
        const existingEmail = await prisma.user.findUnique({ where: { email } });
        if (existingEmail) {
            return res.status(409).json({ ok: false, error: 'Email already exists' });
        }
        const passwordHash = await bcryptjs_1.default.hash(password, 12);
        const newUser = await prisma.user.create({
            data: { username, email, passwordHash, role: role || Role.VIEWER },
        });
        res.status(201).json({
            ok: true,
            user: { id: newUser.id, username: newUser.username, role: newUser.role },
        });
    }
    catch (error) {
        next(error);
    }
});
// GET /api/v1/auth/users - List users (ADMIN only)
router.get('/users', auth_2.requireAuth, async (req, res, next) => {
    try {
        if (req.user.role !== Role.ADMIN) {
            return res.status(403).json({ ok: false, error: 'Admin required' });
        }
        const users = await prisma.user.findMany({
            select: { id: true, username: true, email: true, role: true, createdAt: true, lastLoginAt: true },
            orderBy: { createdAt: 'desc' },
        });
        res.json({ ok: true, users });
    }
    catch (error) {
        next(error);
    }
});
// PATCH /api/v1/auth/users/:id - Update user (ADMIN only)
router.patch('/users/:id', auth_2.requireAuth, async (req, res, next) => {
    try {
        if (req.user.role !== Role.ADMIN) {
            return res.status(403).json({ ok: false, error: 'Admin required' });
        }
        const { role, isActive, password, email } = req.body;
        const data = {};
        if (role && Object.values(Role).includes(role))
            data.role = role;
        if (typeof isActive === 'boolean')
            data.isActive = isActive;
        if (password)
            data.passwordHash = await bcryptjs_1.default.hash(password, 12);
        if (email)
            data.email = email;
        const user = await prisma.user.update({
            where: { id: req.params.id },
            data,
            select: { id: true, username: true, email: true, role: true, isActive: true, createdAt: true, lastLoginAt: true },
        });
        res.json({ ok: true, user });
    }
    catch (error) {
        next(error);
    }
});
// DELETE /api/v1/auth/users/:id - Delete user (ADMIN only)
router.delete('/users/:id', auth_2.requireAuth, async (req, res, next) => {
    try {
        if (req.user.role !== Role.ADMIN) {
            return res.status(403).json({ ok: false, error: 'Admin required' });
        }
        if (req.params.id === req.user.userId) {
            return res.status(400).json({ ok: false, error: 'Cannot delete yourself' });
        }
        await prisma.user.delete({ where: { id: req.params.id } });
        res.json({ ok: true });
    }
    catch (error) {
        next(error);
    }
});
exports.default = router;
//# sourceMappingURL=auth.routes.js.map