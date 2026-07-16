import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { ApiResponse } from '../utils/ApiResponse';
import { logger } from '../utils/logger';

export interface JwtPayload {
  userId: string;
  email: string;
  is_admin: boolean;
}

// Augment Express.Request so downstream code can access `req.user`
declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}

/**
 * JWT verification middleware.
 * Expects: `Authorization: Bearer <token>`
 */
export const authenticate = (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return ApiResponse.unauthorized(res, 'Access token missing. Provide Authorization: Bearer <token>.');
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
    req.user = decoded;
    return next();
  } catch (err: any) {
    logger.warn(`[Auth] Invalid token: ${err.message}`);
    return ApiResponse.unauthorized(res, 'Invalid or expired token.');
  }
};

export default authenticate;
