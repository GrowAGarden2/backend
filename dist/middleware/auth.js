"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Role = void 0;
exports.requireAuth = requireAuth;
exports.requireRole = requireRole;
exports.optionalAuth = optionalAuth;
const auth_1 = require("../utils/auth");
const Role = {
    ADMIN: 'ADMIN',
    OPERATOR: 'OPERATOR',
    VIEWER: 'VIEWER',
};
exports.Role = Role;
function requireAuth(req, res, next) {
    const token = (0, auth_1.extractTokenFromHeader)(req.headers.authorization);
    if (!token) {
        return res.status(401).json({ error: 'Authentication required' });
    }
    const payload = (0, auth_1.verifyToken)(token);
    if (!payload) {
        return res.status(401).json({ error: 'Invalid or expired token' });
    }
    req.user = payload;
    next();
}
function requireRole(...roles) {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ error: 'Authentication required' });
        }
        if (!roles.includes(req.user.role)) {
            return res.status(403).json({ error: 'Insufficient permissions' });
        }
        next();
    };
}
function optionalAuth(req, res, next) {
    const token = (0, auth_1.extractTokenFromHeader)(req.headers.authorization);
    if (token) {
        const payload = (0, auth_1.verifyToken)(token);
        if (payload)
            req.user = payload;
    }
    next();
}
//# sourceMappingURL=auth.js.map