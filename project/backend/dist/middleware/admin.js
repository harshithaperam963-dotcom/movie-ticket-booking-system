"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireAdmin = void 0;
const ApiResponse_1 = require("../utils/ApiResponse");
const requireAdmin = (req, res, next) => {
    if (!req.user) {
        return ApiResponse_1.ApiResponse.unauthorized(res, 'Authentication required.');
    }
    if (!req.user.is_admin) {
        return ApiResponse_1.ApiResponse.forbidden(res, 'Admin access required.');
    }
    return next();
};
exports.requireAdmin = requireAdmin;
exports.default = exports.requireAdmin;
//# sourceMappingURL=admin.js.map