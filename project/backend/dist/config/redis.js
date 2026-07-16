"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.redisConnection = void 0;
const env_1 = require("./env");
const logger_1 = require("../utils/logger");
const ioredis_1 = __importDefault(require("ioredis"));
exports.redisConnection = new ioredis_1.default({
    host: env_1.env.REDIS_HOST,
    port: env_1.env.REDIS_PORT,
    maxRetriesPerRequest: null,
    enableReadyCheck: true,
    lazyConnect: false,
});
exports.redisConnection.on('connect', () => {
    logger_1.logger.info(`[Redis] Connected to ${env_1.env.REDIS_HOST}:${env_1.env.REDIS_PORT}`);
});
exports.redisConnection.on('error', (err) => {
    logger_1.logger.error(`[Redis] Connection error: ${err.message}`);
});
exports.default = exports.redisConnection;
//# sourceMappingURL=redis.js.map