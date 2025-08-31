import { Router } from 'express';
import { favoriteService } from '../services';
import { verifyToken, requireOwnership } from '../middleware/auth';
import { validate } from '../middleware/validation';
import { asyncHandler } from '../middleware/errorHandler';

const router = Router();

/**
 * @route POST /api/favorites
 * @desc Add a book to favorites
 * @access Private
 */
router.post('/',
  verifyToken,
  validate('favorite', 'create'),
  asyncHandler(async (req, res) => {
    const userId = req.user?.id;
    const favoriteData = { ...req.body, userId };
    
    const favorite = await favoriteService.addToFavorites(favoriteData);
    
    res.status(201).json({
      success: true,
      data: favorite,
      message: 'Book added to favorites successfully'
    });
  })
);

/**
 * @route DELETE /api/favorites/:bookId
 * @desc Remove a book from favorites
 * @access Private
 */
router.delete('/:bookId',
  verifyToken,
  asyncHandler(async (req, res) => {
    const { bookId } = req.params;
    const userId = req.user?.id;
    
    await favoriteService.removeFromFavorites(userId, bookId);
    
    res.json({
      success: true,
      message: 'Book removed from favorites successfully'
    });
  })
);

/**
 * @route PUT /api/favorites/:bookId
 * @desc Update favorite (notes, rating, etc.)
 * @access Private
 */
router.put('/:bookId',
  verifyToken,
  validate('favorite', 'update'),
  asyncHandler(async (req, res) => {
    const { bookId } = req.params;
    const userId = req.user?.id;
    const updateData = req.body;
    
    const favorite = await favoriteService.updateFavorite(userId, bookId, updateData);
    
    res.json({
      success: true,
      data: favorite,
      message: 'Favorite updated successfully'
    });
  })
);

/**
 * @route GET /api/favorites/:id
 * @desc Get favorite by ID
 * @access Private (Favorite owner)
 */
router.get('/:id',
  verifyToken,
  requireOwnership('favorite'),
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    
    const favorite = await favoriteService.getFavoriteById(id);
    
    if (!favorite) {
      return res.status(404).json({
        success: false,
        message: 'Favorite not found'
      });
    }
    
    res.json({
      success: true,
      data: favorite
    });
  })
);

/**
 * @route GET /api/favorites/check/:bookId
 * @desc Check if a book is favorited by current user
 * @access Private
 */
router.get('/check/:bookId',
  verifyToken,
  asyncHandler(async (req, res) => {
    const { bookId } = req.params;
    const userId = req.user?.id;
    
    const isFavorited = await favoriteService.isBookFavorited(userId, bookId);
    
    res.json({
      success: true,
      data: { isFavorited }
    });
  })
);

/**
 * @route GET /api/favorites
 * @desc Get current user's favorites
 * @access Private
 */
router.get('/',
  verifyToken,
  asyncHandler(async (req, res) => {
    const userId = req.user?.id;
    const { page = 1, limit = 20, genre, author, rating } = req.query;
    
    const filters = {
      genre: genre as string,
      author: author as string,
      rating: rating ? parseInt(rating as string) : undefined
    };
    
    const options = {
      page: parseInt(page as string),
      limit: parseInt(limit as string)
    };
    
    const result = await favoriteService.getUserFavorites(userId, filters, options);
    
    res.json({
      success: true,
      data: result.favorites,
      pagination: {
        page: result.page,
        totalPages: result.totalPages,
        total: result.total
      }
    });
  })
);

/**
 * @route GET /api/books/:bookId/favorites
 * @desc Get all favorites for a specific book
 * @access Public
 */
router.get('/books/:bookId/favorites',
  asyncHandler(async (req, res) => {
    const { bookId } = req.params;
    const { page = 1, limit = 20 } = req.query;
    
    const result = await favoriteService.getBookFavorites(
      bookId,
      parseInt(page as string),
      parseInt(limit as string)
    );
    
    res.json({
      success: true,
      data: result.favorites,
      pagination: {
        page: result.page,
        totalPages: result.totalPages,
        total: result.total
      }
    });
  })
);

/**
 * @route GET /api/users/:userId/favorites
 * @desc Get favorites for a specific user (public)
 * @access Public
 */
router.get('/users/:userId/favorites',
  asyncHandler(async (req, res) => {
    const { userId } = req.params;
    const { page = 1, limit = 20, genre, author } = req.query;
    
    const filters = {
      genre: genre as string,
      author: author as string
    };
    
    const options = {
      page: parseInt(page as string),
      limit: parseInt(limit as string)
    };
    
    const result = await favoriteService.getUserFavorites(userId, filters, options);
    
    res.json({
      success: true,
      data: result.favorites,
      pagination: {
        page: result.page,
        totalPages: result.totalPages,
        total: result.total
      }
    });
  })
);

/**
 * @route GET /api/favorites/recent
 * @desc Get recent favorites
 * @access Public
 */
router.get('/recent',
  asyncHandler(async (req, res) => {
    const { limit = 10 } = req.query;
    
    const favorites = await favoriteService.getRecentFavorites(
      parseInt(limit as string)
    );
    
    res.json({
      success: true,
      data: favorites
    });
  })
);

/**
 * @route GET /api/favorites/stats
 * @desc Get favorite statistics
 * @access Public
 */
router.get('/stats',
  asyncHandler(async (req, res) => {
    const stats = await favoriteService.getFavoriteStats();
    
    res.json({
      success: true,
      data: stats
    });
  })
);

/**
 * @route GET /api/favorites/user-stats/:userId
 * @desc Get favorite statistics for a specific user
 * @access Public
 */
router.get('/user-stats/:userId',
  asyncHandler(async (req, res) => {
    const { userId } = req.params;
    
    const stats = await favoriteService.getUserFavoriteStats(userId);
    
    res.json({
      success: true,
      data: stats
    });
  })
);

export default router;
