"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.prisma = void 0;
const client_1 = require("@prisma/client");
const logger_1 = require("../utils/logger");
const globalForPrisma = global;
exports.prisma = globalForPrisma.prisma ??
    new client_1.PrismaClient({
        log: ['warn', 'error'],
    });
if (process.env.NODE_ENV !== 'production') {
    globalForPrisma.prisma = exports.prisma;
}
exports.prisma.$connect().catch((err) => {
    logger_1.logger.error(`[Prisma] Failed to connect to database: ${err.message}`);
});
exports.default = exports.prisma;
//# sourceMappingURL=client.js.map