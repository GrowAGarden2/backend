"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateBody = validateBody;
exports.validateQuery = validateQuery;
exports.validateParams = validateParams;
const zod_1 = require("zod");
const errors_1 = require("../utils/errors");
function validateBody(schema) {
    return (req, res, next) => {
        try {
            const parsed = schema.parse(req.body);
            req.body = parsed;
            next();
        }
        catch (error) {
            if (error instanceof zod_1.ZodError) {
                const messages = error.errors.map(e => `${e.path.join('.')}: ${e.message}`);
                throw new errors_1.AppError(messages.join('; '), 400, 'VALIDATION_ERROR');
            }
            throw error;
        }
    };
}
function validateQuery(schema) {
    return (req, res, next) => {
        try {
            const parsed = schema.parse(req.query);
            req.query = parsed;
            next();
        }
        catch (error) {
            if (error instanceof zod_1.ZodError) {
                const messages = error.errors.map(e => `${e.path.join('.')}: ${e.message}`);
                throw new errors_1.AppError(messages.join('; '), 400, 'VALIDATION_ERROR');
            }
            throw error;
        }
    };
}
function validateParams(schema) {
    return (req, res, next) => {
        try {
            const parsed = schema.parse(req.params);
            req.params = parsed;
            next();
        }
        catch (error) {
            if (error instanceof zod_1.ZodError) {
                const messages = error.errors.map(e => `${e.path.join('.')}: ${e.message}`);
                throw new errors_1.AppError(messages.join('; '), 400, 'VALIDATION_ERROR');
            }
            throw error;
        }
    };
}
//# sourceMappingURL=validation.js.map