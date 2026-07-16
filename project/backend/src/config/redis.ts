import { env } from './env';
import { logger } from '../utils/logger';

/**
 * Shared Redis connection used by BullMQ queues and workers.
 * BullMQ requires an `ioredis`-compatible instance.
 */
import IORedis from 'ioredis';

export const redisConnection = new IORedis({
  host: env.REDIS_HOST,
  port: env.REDIS_PORT,
  maxRetriesPerRequest: null, // required by BullMQ
  enableReadyCheck: true,
  lazyConnect: false,
});

redisConnection.on('connect', () => {
  logger.info(`[Redis] Connected to ${env.REDIS_HOST}:${env.REDIS_PORT}`);
});

redisConnection.on('error', (err: Error) => {
  logger.error(`[Redis] Connection error: ${err.message}`);
});

export default redisConnection;
