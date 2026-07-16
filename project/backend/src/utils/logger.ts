import winston from 'winston';
import path from 'path';

const { combine, timestamp, printf, colorize, errors } = winston.format;

const logDir = path.resolve(__dirname, '../../logs');

/**
 * Custom log format: `2024-01-01 12:00:00 [LEVEL] message`
 */
const logFormat = printf(({ level, message, timestamp, stack }: any) => {
  return `${timestamp} [${level.toUpperCase()}] ${stack || message}`;
});

/**
 * Winston logger.
 *
 * Transports:
 *  - Console (colourised)
 *  - logs/error.log   (error level only)
 *  - logs/combined.log (all levels)
 */
export const logger = winston.createLogger({
  level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
  format: combine(
    errors({ stack: true }),
    timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    logFormat
  ),
  transports: [
    new winston.transports.Console({
      format: combine(colorize({ all: true }), logFormat),
    }),
    new winston.transports.File({
      filename: path.join(logDir, 'error.log'),
      level: 'error',
      maxsize: 5_242_880, // 5MB
      maxFiles: 5,
    }),
    new winston.transports.File({
      filename: path.join(logDir, 'combined.log'),
      maxsize: 5_242_880,
      maxFiles: 5,
    }),
  ],
  exitOnError: false,
});

export default logger;
