import { Response } from 'express';

/**
 * Standardised API response helpers.
 * Every controller returns via these so the response shape is consistent:
 *
 * { success: boolean, message: string, data?: any, error?: any }
 */
export class ApiResponse {
  /**
   * 200 OK
   */
  static success(res: Response, message: string, data: any = null, statusCode = 200) {
    return res.status(statusCode).json({
      success: true,
      message,
      data,
    });
  }

  /**
   * 201 Created
   */
  static created(res: Response, message: string, data: any = null) {
    return res.status(201).json({
      success: true,
      message,
      data,
    });
  }

  /**
   * Generic error
   */
  static error(res: Response, message: string, statusCode = 500, error: any = null) {
    return res.status(statusCode).json({
      success: false,
      message,
      ...(error ? { error } : {}),
    });
  }

  static badRequest(res: Response, message = 'Bad request', error: any = null) {
    return this.error(res, message, 400, error);
  }

  static unauthorized(res: Response, message = 'Unauthorized') {
    return this.error(res, message, 401);
  }

  static forbidden(res: Response, message = 'Forbidden') {
    return this.error(res, message, 403);
  }

  static notFound(res: Response, message = 'Not found') {
    return this.error(res, message, 404);
  }

  static conflict(res: Response, message = 'Conflict', error: any = null) {
    return this.error(res, message, 409, error);
  }
}

export default ApiResponse;
