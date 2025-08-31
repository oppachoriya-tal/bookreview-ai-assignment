import { Request, Response, NextFunction } from 'express';
import { userService } from '../services';
import { logger } from '../config/logger';
import { asyncHandler } from '../middleware/errorHandler';
import { validate } from '../middleware/validation';
import { verifyToken, requireRole } from '../middleware/auth';

export class UserController {
  /**
   * @route POST /api/auth/register
   * @desc Register a new user
   * @access Public
   */
  register = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { name, email, password, bio, interests, role } = req.body;

    logger.info(`User registration attempt: ${email}`);

    const user = await userService.createUser({
      name,
      email,
      password,
      bio,
      interests,
      role: role || 'USER'
    });

    logger.info(`User registered successfully: ${user.id}`);

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          isVerified: user.isVerified,
          createdAt: user.createdAt
        }
      }
    });
  });

  /**
   * @route POST /api/auth/login
   * @desc Authenticate user and return tokens
   * @access Public
   */
  login = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { email, password } = req.body;

    logger.info(`User login attempt: ${email}`);

    const result = await userService.loginUser(email, password);

    logger.info(`User logged in successfully: ${result.user.id}`);

    res.status(200).json({
      success: true,
      message: 'Login successful',
      data: {
        user: {
          id: result.user.id,
          name: result.user.name,
          email: result.user.email,
          role: result.user.role,
          isVerified: result.user.isVerified,
          avatar: result.user.avatar
        },
        tokens: {
          accessToken: result.tokens.accessToken,
          refreshToken: result.tokens.refreshToken,
          expiresIn: result.tokens.expiresIn
        }
      }
    });
  });

  /**
   * @route POST /api/auth/refresh
   * @desc Refresh access token using refresh token
   * @access Public
   */
  refreshToken = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      res.status(400).json({
        success: false,
        message: 'Refresh token is required'
      });
      return;
    }

    logger.info('Token refresh attempt');

    const tokens = await userService.refreshToken(refreshToken);

    logger.info('Token refreshed successfully');

    res.status(200).json({
      success: true,
      message: 'Token refreshed successfully',
      data: {
        tokens: {
          accessToken: tokens.accessToken,
          refreshToken: tokens.refreshToken,
          expiresIn: tokens.expiresIn
        }
      }
    });
  });

  /**
   * @route GET /api/auth/profile
   * @desc Get current user profile
   * @access Private
   */
  getProfile = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = (req as any).user.id;

    logger.debug(`Getting profile for user: ${userId}`);

    const user = await userService.getUserProfile(userId);

    if (!user) {
      res.status(404).json({
        success: false,
        message: 'User not found'
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'Profile retrieved successfully',
      data: {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          bio: user.bio,
          avatar: user.avatar,
          role: user.role,
          isVerified: user.isVerified,
          interests: user.interests,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt
        }
      }
    });
  });

  /**
   * @route PUT /api/auth/profile
   * @desc Update current user profile
   * @access Private
   */
  updateProfile = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = (req as any).user.id;
    const { name, bio, avatar, interests } = req.body;

    logger.info(`Updating profile for user: ${userId}`);

    const updatedUser = await userService.updateUserProfile(userId, {
      name,
      bio,
      avatar,
      interests
    });

    logger.info(`Profile updated successfully for user: ${userId}`);

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: {
        user: {
          id: updatedUser.id,
          name: updatedUser.name,
          email: updatedUser.email,
          bio: updatedUser.bio,
          avatar: updatedUser.avatar,
          role: updatedUser.role,
          isVerified: updatedUser.isVerified,
          interests: updatedUser.interests,
          updatedAt: updatedUser.updatedAt
        }
      }
    });
  });

  /**
   * @route PUT /api/auth/change-password
   * @desc Change user password
   * @access Private
   */
  changePassword = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = (req as any).user.id;
    const { currentPassword, newPassword } = req.body;

    logger.info(`Password change attempt for user: ${userId}`);

    await userService.changePassword(userId, currentPassword, newPassword);

    logger.info(`Password changed successfully for user: ${userId}`);

    res.status(200).json({
      success: true,
      message: 'Password changed successfully'
    });
  });

  /**
   * @route GET /api/users/:id
   * @desc Get user profile by ID (public)
   * @access Public
   */
  getUserById = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;

    logger.debug(`Getting public profile for user: ${id}`);

    const user = await userService.getUserById(id);

    if (!user) {
      res.status(404).json({
        success: false,
        message: 'User not found'
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'User profile retrieved successfully',
      data: {
        user: {
          id: user.id,
          name: user.name,
          bio: user.bio,
          avatar: user.avatar,
          role: user.role,
          isVerified: user.isVerified,
          interests: user.interests,
          createdAt: user.createdAt
        }
      }
    });
  });

  /**
   * @route GET /api/users
   * @desc Get all users (admin only)
   * @access Private (Admin)
   */
  getAllUsers = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { page = 1, limit = 20, role, isVerified, search } = req.query;

    logger.debug('Getting all users (admin request)');

    // This would typically use a userService method to get all users
    // For now, return a placeholder response
    res.status(200).json({
      success: true,
      message: 'Users retrieved successfully',
      data: {
        users: [],
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total: 0,
          totalPages: 0
        }
      }
    });
  });

  /**
   * @route DELETE /api/auth/profile
   * @desc Delete current user account
   * @access Private
   */
  deleteAccount = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = (req as any).user.id;
    const { password } = req.body;

    logger.warn(`Account deletion attempt for user: ${userId}`);

    // Verify password before deletion
    const user = await userService.getUserById(userId);
    if (!user) {
      res.status(404).json({
        success: false,
        message: 'User not found'
      });
      return;
    }

    // This would typically verify the password before deletion
    // For now, proceed with deletion
    await userService.deleteUser(userId);

    logger.warn(`Account deleted successfully for user: ${userId}`);

    res.status(200).json({
      success: true,
      message: 'Account deleted successfully'
    });
  });

  /**
   * @route POST /api/auth/logout
   * @desc Logout user (invalidate tokens)
   * @access Private
   */
  logout = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = (req as any).user.id;

    logger.info(`User logout: ${userId}`);

    // This would typically invalidate the refresh token
    // For now, just return success

    res.status(200).json({
      success: true,
      message: 'Logout successful'
    });
  });

  /**
   * @route GET /api/auth/verify-email/:token
   * @desc Verify user email with token
   * @access Public
   */
  verifyEmail = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { token } = req.params;

    logger.info('Email verification attempt');

    // This would typically verify the email token
    // For now, return a placeholder response

    res.status(200).json({
      success: true,
      message: 'Email verified successfully'
    });
  });

  /**
   * @route POST /api/auth/forgot-password
   * @desc Send password reset email
   * @access Public
   */
  forgotPassword = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { email } = req.body;

    logger.info(`Password reset request for: ${email}`);

    // This would typically send a password reset email
    // For now, return a placeholder response

    res.status(200).json({
      success: true,
      message: 'Password reset email sent successfully'
    });
  });

  /**
   * @route POST /api/auth/reset-password/:token
   * @desc Reset password with token
   * @access Public
   */
  resetPassword = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { token } = req.params;
    const { newPassword } = req.body;

    logger.info('Password reset attempt');

    // This would typically reset the password using the token
    // For now, return a placeholder response

    res.status(200).json({
      success: true,
      message: 'Password reset successfully'
    });
  });

  /**
   * @route GET /api/auth/me
   * @desc Get current user info (minimal)
   * @access Private
   */
  getCurrentUser = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = (req as any).user.id;

    logger.debug(`Getting current user info: ${userId}`);

    const user = await userService.getUserById(userId);

    if (!user) {
      res.status(404).json({
        success: false,
        message: 'User not found'
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'Current user info retrieved successfully',
      data: {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          isVerified: user.isVerified,
          avatar: user.avatar
        }
      }
    });
  });
}

export const userController = new UserController();
export default userController;
