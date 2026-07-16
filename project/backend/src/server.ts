import app from './app';
import { env } from './config/env';
import { logger } from './utils/logger';
import { startEmailWorker } from './queue/workers/emailWorker';
import { prisma } from './prisma/client';
import { redisConnection } from './config/redis';

/**
 * Starts the Express HTTP server and the BullMQ email worker.
 * Both run in the same process for simplicity; in production you may
 * split them into separate processes.
 */
async function main() {
  logger.info('--- Movie Booking Backend starting ---');

  // 1. Verify database connection
  try {
    await prisma.$connect();
    logger.info('[Server] Database connected');
  } catch (err: any) {
    logger.error(`[Server] Database connection failed: ${err.message}`);
    process.exit(1);
  }

  // 2. Verify Redis connection
  try {
    await redisConnection.ping();
    logger.info('[Server] Redis connected');
  } catch (err: any) {
    logger.error(`[Server] Redis connection failed: ${err.message}`);
    process.exit(1);
  }

  // 3. Start the BullMQ email worker
  const worker = startEmailWorker();

  // 4. Start the HTTP server
  const server = app.listen(env.PORT, () => {
    logger.info(`[Server] HTTP server listening on http://localhost:${env.PORT}`);
    logger.info(`[Server] API base URL: http://localhost:${env.PORT}/api`);
    logger.info(`[Server] Health check: http://localhost:${env.PORT}/health`);
  });

  // 5. Graceful shutdown
  const shutdown = async (signal: string) => {
    logger.info(`[Server] ${signal} received, shutting down gracefully...`);

    server.close(() => {
      logger.info('[Server] HTTP server closed');
    });

    try {
      await worker.close();
      logger.info('[Server] Email worker closed');
    } catch (err: any) {
      logger.error(`[Server] Worker close error: ${err.message}`);
    }

    try {
      await redisConnection.quit();
      logger.info('[Server] Redis connection closed');
    } catch (err: any) {
      logger.error(`[Server] Redis close error: ${err.message}`);
    }

    try {
      await prisma.$disconnect();
      logger.info('[Server] Prisma disconnected');
    } catch (err: any) {
      logger.error(`[Server] Prisma disconnect error: ${err.message}`);
    }

    process.exit(0);
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));

  // 6. Unhandled rejection / uncaught exception safety net
  process.on('unhandledRejection', (reason: any) => {
    logger.error(`[Server] Unhandled Rejection: ${reason?.message || reason}`);
  });

  process.on('uncaughtException', (err: Error) => {
    logger.error(`[Server] Uncaught Exception: ${err.message}`);
    logger.error(err.stack || '');
  });
}

main().catch((err) => {
  logger.error(`[Server] Fatal startup error: ${err.message}`);
  process.exit(1);
});
