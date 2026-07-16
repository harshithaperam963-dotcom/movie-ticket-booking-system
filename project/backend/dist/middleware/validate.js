"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validate = void 0;
const zod_1 = require("zod");
const ApiResponse_1 = require("../utils/ApiResponse");
const validate = (schema, source = 'body') => (req, res, next) => {
    try {
        const parsed = schema.parse(req[source]);
        req[source] = parsed;
        return next();
    }
    catch (err) {
        if (err instanceof zod_1.ZodError) {
            const formatted = err.errors.map((e) => ({
                path: e.path.join('.'),
                message: e.message,
            }));
            return ApiResponse_1.ApiResponse.badRequest(res, 'Validation failed', formatted);
        }
        return ApiResponse_1.ApiResponse.badRequest(res, 'Invalid input');
    }
};
exports.validate = validate;
exports.default = exports.validate;
//# sourceMappingURL=validate.js.map