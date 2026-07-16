import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { prisma } from '../prisma/client';
import { ApiResponse } from '../utils/ApiResponse';
import { env } from '../config/env';
import { logger } from '../utils/logger';

// ---------------------------------------------------------------------------
// Zod schemas
// ---------------------------------------------------------------------------
export const registerSchema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  full_name: z.string().min(1, 'Full name is required'),
  phone: z.string().optional(),
  is_admin: z.boolean().optional().default(false),
});

export const loginSchema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(1, 'Password is required'),
});

// ---------------------------------------------------------------------------
// Controllers
// ---------------------------------------------------------------------------

export const register = async (req: Request, res: Response) => {
  try {
    const { email, password, full_name, phone, is_admin } = req.body;

    // Check if user already exists
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return ApiResponse.conflict(res, 'Email already registered');
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        full_name,
        phone,
        is_admin,
      },
      select: {
        id: true,
        email: true,
        full_name: true,
        phone: true,
        is_admin: true,
        created_at: true,
      },
    });

    logger.info(`[Auth] User registered: ${email}`);

    return ApiResponse.created(res, 'User registered successfully', user);
  } catch (err: any) {
    logger.error(`[Auth] Register error: ${err.message}`);
    return ApiResponse.error(res, 'Registration failed', 500, err.message);
  }
};

export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return ApiResponse.unauthorized(res, 'Invalid email or password');
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return ApiResponse.unauthorized(res, 'Invalid email or password');
    }

    const token = jwt.sign(
      { userId: user.id, email: user.email, is_admin: user.is_admin },
      env.JWT_SECRET,
      { expiresIn: env.JWT_EXPIRES_IN as any }
    );

    logger.info(`[Auth] User logged in: ${email}`);

    return ApiResponse.success(res, 'Login successful', {
      token,
      user: {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        phone: user.phone,
        is_admin: user.is_admin,
      },
    });
  } catch (err: any) {
    logger.error(`[Auth] Login error: ${err.message}`);
    return ApiResponse.error(res, 'Login failed', 500, err.message);
  }
};

export const getMe = async (req: Request, res: Response) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
      select: {
        id: true,
        email: true,
        full_name: true,
        phone: true,
        is_admin: true,
        created_at: true,
      },
    });

    if (!user) {
      return ApiResponse.notFound(res, 'User not found');
    }

    return ApiResponse.success(res, 'User fetched', user);
  } catch (err: any) {
    logger.error(`[Auth] GetMe error: ${err.message}`);
    return ApiResponse.error(res, 'Failed to fetch user', 500, err.message);
  }
};
