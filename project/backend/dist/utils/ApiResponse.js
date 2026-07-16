"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ApiResponse = void 0;
class ApiResponse {
    static success(res, message, data = null, statusCode = 200) {
        return res.status(statusCode).json({
            success: true,
            message,
            data,
        });
    }
    static created(res, message, data = null) {
        return res.status(201).json({
            success: true,
            message,
            data,
        });
    }
    static error(res, message, statusCode = 500, error = null) {
        return res.status(statusCode).json({
            success: false,
            message,
            ...(error ? { error } : {}),
        });
    }
    static badRequest(res, message = 'Bad request', error = null) {
        return this.error(res, message, 400, error);
    }
    static unauthorized(res, message = 'Unauthorized') {
        return this.error(res, message, 401);
    }
    static forbidden(res, message = 'Forbidden') {
        return this.error(res, message, 403);
    }
    static notFound(res, message = 'Not found') {
        return this.error(res, message, 404);
    }
    static conflict(res, message = 'Conflict', error = null) {
        return this.error(res, message, 409, error);
    }
}
exports.ApiResponse = ApiResponse;
exports.default = ApiResponse;
//# sourceMappingURL=ApiResponse.js.map