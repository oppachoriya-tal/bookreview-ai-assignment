import { Router } from 'express';
import { userController } from '../controllers';
import { verifyToken, requireRole } from '../middleware/auth';

const router = Router();

/**
 * @route GET /api/users
 * @desc Get all users (admin only)
 * @access Private (Admin)
 */
router.get('/', 
  verifyToken,
  requireRole('ADMIN'),
  userController.getAllUsers
);

/**
 * @route GET /api/users/:id
 * @desc Get user profile by ID (public)
 * @access Public
 */
router.get('/:id', 
  userController.getUserById
);

export default router;
