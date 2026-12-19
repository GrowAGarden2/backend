"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.errorHandler = errorHandler;
const zod_1 = require("zod");
const errors_1 = require("../utils/errors");
function errorHandler(err, req, res, next) {
    if (err instanceof zod_1.ZodError) {
        return res.status(400).json({
            ok: false,
            error: 'Validation error',
            code: 'VALIDATION_ERROR',
            details: err.errors,
        });
    }
    if (err instanceof errors_1.AppError) {
        return res.status(err.statusCode).json({
            ok: false,
            error: err.message,
            code: err.code,
            details: err.details,
        });
    }
    console.error('[Error]', err);
    return res.status(500).json({
        ok: false,
        error: 'Internal server error',
        code: 'INTERNAL_ERROR',
    });
}
//# sourceMappingURL=errorHandler.js.map