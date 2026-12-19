"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const withdrawal_routes_1 = __importDefault(require("./withdrawal.routes"));
const dashboard_routes_1 = __importDefault(require("./dashboard.routes"));
const router = (0, express_1.Router)();
router.use('/withdrawal', withdrawal_routes_1.default);
router.use('/dashboard', dashboard_routes_1.default);
router.get('/health', (req, res) => {
    res.json({ ok: true, timestamp: new Date().toISOString() });
});
exports.default = router;
//# sourceMappingURL=index.js.map