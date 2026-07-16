"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getMe = exports.login = exports.register = exports.loginSchema = exports.registerSchema = void 0;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const zod_1 = require("zod");
const client_1 = require("../prisma/client");
const ApiResponse_1 = require("../utils/ApiResponse");
const env_1 = require("../config/env");
const logger_1 = require("../utils/logger");
exports.registerSchema = zod_1.z.object({
    email: zod_1.z.string().email('Invalid email'),
    password: zod_1.z.string().min(6, 'Password must be at least 6 characters'),
    full_name: zod_1.z.string().min(1, 'Full name is required'),
    phone: zod_1.z.string().optional(),
    is_admin: zod_1.z.boolean().optional().default(false),
});
exports.loginSchema = zod_1.z.object({
    email: zod_1.z.string().email('Invalid email'),
    password: zod_1.z.string().min(1, 'Password is required'),
});
const register = async (req, res) => {
    try {
        const { email, password, full_name, phone, is_admin } = req.body;
        const existing = await client_1.prisma.user.findUnique({ where: { email } });
        if (existing) {
            return ApiResponse_1.ApiResponse.conflict(res, 'Email already registered');
        }
        const hashedPassword = await bcryptjs_1.default.hash(password, 10);
        const user = await client_1.prisma.user.create({
            data: {
                email,
                password: hashedPassword,
                full_name,
                phone,
                is_admin,
            },
            select: {
                id: true,
                email: true,
                full_name: true,
                phone: true,
                is_admin: true,
                created_at: true,
            },
        });
        logger_1.logger.info(`[Auth] User registered: ${email}`);
        return ApiResponse_1.ApiResponse.created(res, 'User registered successfully', user);
    }
    catch (err) {
        logger_1.logger.error(`[Auth] Register error: ${err.message}`);
        return ApiResponse_1.ApiResponse.error(res, 'Registration failed', 500, err.message);
    }
};
exports.register = register;
const login = async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await client_1.prisma.user.findUnique({ where: { email } });
        if (!user) {
            return ApiResponse_1.ApiResponse.unauthorized(res, 'Invalid email or password');
        }
        const isMatch = await bcryptjs_1.default.compare(password, user.password);
        if (!isMatch) {
            return ApiResponse_1.ApiResponse.unauthorized(res, 'Invalid email or password');
        }
        const token = jsonwebtoken_1.default.sign({ userId: user.id, email: user.email, is_admin: user.is_admin }, env_1.env.JWT_SECRET, { expiresIn: env_1.env.JWT_EXPIRES_IN });
        logger_1.logger.info(`[Auth] User logged in: ${email}`);
        return ApiResponse_1.ApiResponse.success(res, 'Login successful', {
            token,
            user: {
                id: user.id,
                email: user.email,
                full_name: user.full_name,
                phone: user.phone,
                is_admin: user.is_admin,
            },
        });
    }
    catch (err) {
        logger_1.logger.error(`[Auth] Login error: ${err.message}`);
        return ApiResponse_1.ApiResponse.error(res, 'Login failed', 500, err.message);
    }
};
exports.login = login;
const getMe = async (req, res) => {
    try {
        const user = await client_1.prisma.user.findUnique({
            where: { id: req.user.userId },
            select: {
                id: true,
                email: true,
                full_name: true,
                phone: true,
                is_admin: true,
                created_at: true,
            },
        });
        if (!user) {
            return ApiResponse_1.ApiResponse.notFound(res, 'User not found');
        }
        return ApiResponse_1.ApiResponse.success(res, 'User fetched', user);
    }
    catch (err) {
        logger_1.logger.error(`[Auth] GetMe error: ${err.message}`);
        return ApiResponse_1.ApiResponse.error(res, 'Failed to fetch user', 500, err.message);
    }
};
exports.getMe = getMe;
//# sourceMappingURL=auth.controller.js.map