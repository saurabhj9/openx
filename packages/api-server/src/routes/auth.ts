import { Router } from 'express';
import { z } from 'zod';
import { createClient } from '@openx/shared';
import { createError } from '../middleware/errorHandler';

const router = Router();
const supabase = createClient();

// Validation schemas
const registerSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters long'),
  fullName: z.string().min(1, 'Full name is required'),
});

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

// Register user
router.post('/register', async (req, res, next) => {
  try {
    const { email, password, fullName } = registerSchema.parse(req.body);

    // Register user with Supabase
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
        }
      }
    });

    if (authError) {
      throw createError(authError.message, 400);
    }

    // Create profile
    if (authData.user) {
      const { error: profileError } = await supabase
        .from('profiles')
        .insert({
          id: authData.user.id,
          email: authData.user.email,
          full_name: fullName,
          subscription_tier: 'free',
          api_usage_limit: 100,
          spend_limit: 10.0,
        });

      if (profileError) {
        console.error('Profile creation error:', profileError);
        // Don't fail the request, but log the error
      }
    }

    res.status(201).json({
      message: 'User registered successfully',
      user: authData.user,
      session: authData.session,
      requiresEmailConfirmation: !authData.session,
    });
  } catch (error) {
    next(error);
  }
});

// Login user
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = loginSchema.parse(req.body);

    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (authError) {
      throw createError(authError.message, 401);
    }

    res.json({
      message: 'Login successful',
      user: authData.user,
      session: authData.session,
    });
  } catch (error) {
    next(error);
  }
});

// Refresh token
router.post('/refresh', async (req, res, next) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      throw createError('Refresh token is required', 400);
    }

    const { data: authData, error: authError } = await supabase.auth.refreshSession({
      refresh_token: refreshToken,
    });

    if (authError) {
      throw createError(authError.message, 401);
    }

    res.json({
      message: 'Token refreshed successfully',
      session: authData.session,
    });
  } catch (error) {
    next(error);
  }
});

// Logout user
router.post('/logout', async (req, res, next) => {
  try {
    const { token } = req.body;

    if (token) {
      await supabase.auth.admin.signOut(token);
    }

    res.json({
      message: 'Logout successful',
    });
  } catch (error) {
    next(error);
  }
});

export { router as authRoutes };
