"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const app_1 = __importDefault(require("./app"));
const env_1 = require("./config/env");
const logger_1 = require("./utils/logger");
const emailWorker_1 = require("./queue/workers/emailWorker");
const client_1 = require("./prisma/client");
const redis_1 = require("./config/redis");
async function main() {
    logger_1.logger.info('--- Movie Booking Backend starting ---');
    try {
        await client_1.prisma.$connect();
        logger_1.logger.info('[Server] Database connected');
    }
    catch (err) {
        logger_1.logger.error(`[Server] Database connection failed: ${err.message}`);
        process.exit(1);
    }
    try {
        await redis_1.redisConnection.ping();
        logger_1.logger.info('[Server] Redis connected');
    }
    catch (err) {
        logger_1.logger.error(`[Server] Redis connection failed: ${err.message}`);
        process.exit(1);
    }
    const worker = (0, emailWorker_1.startEmailWorker)();
    const server = app_1.default.listen(env_1.env.PORT, () => {
        logger_1.logger.info(`[Server] HTTP server listening on http://localhost:${env_1.env.PORT}`);
        logger_1.logger.info(`[Server] API base URL: http://localhost:${env_1.env.PORT}/api`);
        logger_1.logger.info(`[Server] Health check: http://localhost:${env_1.env.PORT}/health`);
    });
    const shutdown = async (signal) => {
        logger_1.logger.info(`[Server] ${signal} received, shutting down gracefully...`);
        server.close(() => {
            logger_1.logger.info('[Server] HTTP server closed');
        });
        try {
            await worker.close();
            logger_1.logger.info('[Server] Email worker closed');
        }
        catch (err) {
            logger_1.logger.error(`[Server] Worker close error: ${err.message}`);
        }
        try {
            await redis_1.redisConnection.quit();
            logger_1.logger.info('[Server] Redis connection closed');
        }
        catch (err) {
            logger_1.logger.error(`[Server] Redis close error: ${err.message}`);
        }
        try {
            await client_1.prisma.$disconnect();
            logger_1.logger.info('[Server] Prisma disconnected');
        }
        catch (err) {
            logger_1.logger.error(`[Server] Prisma disconnect error: ${err.message}`);
        }
        process.exit(0);
    };
    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('unhandledRejection', (reason) => {
        logger_1.logger.error(`[Server] Unhandled Rejection: ${reason?.message || reason}`);
    });
    process.on('uncaughtException', (err) => {
        logger_1.logger.error(`[Server] Uncaught Exception: ${err.message}`);
        logger_1.logger.error(err.stack || '');
    });
}
main().catch((err) => {
    logger_1.logger.error(`[Server] Fatal startup error: ${err.message}`);
    process.exit(1);
});
//# sourceMappingURL=server.js.map