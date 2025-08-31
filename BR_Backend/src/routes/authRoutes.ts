import { Router } from 'express';
import { userController } from '../controllers';
import { verifyToken, requireRole } from '../middleware/auth';
import { validate } from '../middleware/validation';

const router = Router();

/**
 * @route POST /api/auth/register
 * @desc Register a new user
 * @access Public
 */
router.post('/register', 
  validate('user', 'create'),
  userController.register
);

/**
 * @route POST /api/auth/login
 * @desc Authenticate user and return tokens
 * @access Public
 */
router.post('/login', 
  validate('user', 'login'),
  userController.login
);

/**
 * @route POST /api/auth/refresh
 * @desc Refresh access token using refresh token
 * @access Public
 */
router.post('/refresh', 
  userController.refreshToken
);

/**
 * @route POST /api/auth/logout
 * @desc Logout user (invalidate tokens)
 * @access Private
 */
router.post('/logout', 
  verifyToken,
  userController.logout
);

/**
 * @route GET /api/auth/me
 * @desc Get current user info (minimal)
 * @access Private
 */
router.get('/me', 
  verifyToken,
  userController.getCurrentUser
);

/**
 * @route GET /api/auth/profile
 * @desc Get current user profile
 * @access Private
 */
router.get('/profile', 
  verifyToken,
  userController.getProfile
);

/**
 * @route PUT /api/auth/profile
 * @desc Update current user profile
 * @access Private
 */
router.put('/profile', 
  verifyToken,
  validate('user', 'update'),
  userController.updateProfile
);

/**
 * @route PUT /api/auth/change-password
 * @desc Change user password
 * @access Private
 */
router.put('/change-password', 
  verifyToken,
  validate('user', 'changePassword'),
  userController.changePassword
);

/**
 * @route DELETE /api/auth/profile
 * @desc Delete current user account
 * @access Private
 */
router.delete('/profile', 
  verifyToken,
  userController.deleteAccount
);

/**
 * @route GET /api/auth/verify-email/:token
 * @desc Verify user email with token
 * @access Public
 */
router.get('/verify-email/:token', 
  userController.verifyEmail
);

/**
 * @route POST /api/auth/forgot-password
 * @desc Send password reset email
 * @access Public
 */
router.post('/forgot-password', 
  validate('user', 'forgotPassword'),
  userController.forgotPassword
);

/**
 * @route POST /api/auth/reset-password/:token
 * @desc Reset password with token
 * @access Public
 */
router.post('/reset-password/:token', 
  validate('user', 'resetPassword'),
  userController.resetPassword
);

export default router;
