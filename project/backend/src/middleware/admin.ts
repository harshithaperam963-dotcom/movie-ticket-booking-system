import { Request, Response, NextFunction } from 'express';
import { ApiResponse } from '../utils/ApiResponse';

/**
 * Admin-only middleware.
 * Must run AFTER `authenticate` so `req.user` is populated.
 */
export const requireAdmin = (req: Request, res: Response, next: NextFunction) => {
  if (!req.user) {
    return ApiResponse.unauthorized(res, 'Authentication required.');
  }

  if (!req.user.is_admin) {
    return ApiResponse.forbidden(res, 'Admin access required.');
  }

  return next();
};

export default requireAdmin;
