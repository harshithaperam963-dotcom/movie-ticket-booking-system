"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.env = void 0;
const dotenv_1 = __importDefault(require("dotenv"));
const path_1 = __importDefault(require("path"));
dotenv_1.default.config({ path: path_1.default.resolve(__dirname, '../../.env') });
function requireEnv(key) {
    const value = process.env[key];
    if (!value || value.trim() === '') {
        throw new Error(`Missing required environment variable: ${key}. Copy .env.example to .env and fill in the values.`);
    }
    return value.trim();
}
function optionalEnv(key, fallback) {
    const value = process.env[key];
    return value && value.trim() !== '' ? value.trim() : fallback;
}
exports.env = {
    DATABASE_URL: requireEnv('DATABASE_URL'),
    JWT_SECRET: requireEnv('JWT_SECRET'),
    JWT_EXPIRES_IN: optionalEnv('JWT_EXPIRES_IN', '7d'),
    REDIS_HOST: optionalEnv('REDIS_HOST', '127.0.0.1'),
    REDIS_PORT: parseInt(optionalEnv('REDIS_PORT', '6379'), 10),
    SMTP_HOST: optionalEnv('SMTP_HOST', 'smtp.gmail.com'),
    SMTP_PORT: parseInt(optionalEnv('SMTP_PORT', '587'), 10),
    SMTP_USER: requireEnv('SMTP_USER'),
    SMTP_PASS: requireEnv('SMTP_PASS'),
    SMTP_FROM: optionalEnv('SMTP_FROM', process.env.SMTP_USER || 'no-reply@example.com'),
    PORT: parseInt(optionalEnv('PORT', '5000'), 10),
    CLIENT_URL: optionalEnv('CLIENT_URL', 'http://localhost:3000'),
    NODE_ENV: optionalEnv('NODE_ENV', 'development'),
};
//# sourceMappingURL=env.js.map