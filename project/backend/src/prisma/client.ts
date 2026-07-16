import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger';

/**
 * Prisma client singleton.
 * Prevents multiple PrismaClient instances during hot-reload in development.
 */
const globalForPrisma = global as unknown as { prisma: PrismaClient | undefined };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: ['warn', 'error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

prisma.$connect().catch((err: Error) => {
  logger.error(`[Prisma] Failed to connect to database: ${err.message}`);
});

export default prisma;
