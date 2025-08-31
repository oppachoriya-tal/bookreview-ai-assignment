import { Request, Response, NextFunction } from 'express';
import { reviewService } from '../services';
import { logger } from '../config/logger';
import { asyncHandler } from '../middleware/errorHandler';
import { validate } from '../middleware/validation';
import { verifyToken, requireOwnership } from '../middleware/auth';

export class ReviewController {
  /**
   * @route POST /api/books/:bookId/reviews
   * @desc Create a new review for a book
   * @access Private
   */
  createReview = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { bookId } = req.params;
    const userId = (req as any).user.id;
    const { title, content, rating, tags } = req.body;

    logger.info(`Review creation attempt for book: ${bookId} by user: ${userId}`);

    const review = await reviewService.createReview(userId, {
      bookId,
      title,
      content,
      rating: Number(rating),
      tags
    });

    logger.info(`Review created successfully: ${review.id}`);

    res.status(201).json({
      success: true,
      message: 'Review created successfully',
      data: {
        review: {
          id: review.id,
          bookId: review.bookId,
          userId: review.userId,
          title: review.title,
          content: review.content,
          rating: review.rating,
          tags: review.tags,
          createdAt: review.createdAt
        }
      }
    });
  });

  /**
   * @route GET /api/reviews/:id
   * @desc Get review by ID
   * @access Public
   */
  getReviewById = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;

    logger.debug(`Getting review: ${id}`);

    const review = await reviewService.getReviewById(id);

    if (!review) {
      res.status(404).json({
        success: false,
        message: 'Review not found'
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'Review retrieved successfully',
      data: {
        review: {
          id: review.id,
          bookId: review.bookId,
          userId: review.userId,
          title: review.title,
          content: review.content,
          rating: review.rating,
          tags: review.tags,
          createdAt: review.createdAt,
          updatedAt: review.updatedAt,
          user: review.user ? {
            id: review.user.id,
            name: review.user.name,
            avatar: review.user.avatar
          } : null
        }
      }
    });
  });

  /**
   * @route GET /api/books/:bookId/reviews
   * @desc Get all reviews for a book
   * @access Public
   */
  getBookReviews = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { bookId } = req.params;
    const { 
      page = 1, 
      limit = 20, 
      rating, 
      sortBy = 'createdAt', 
      sortOrder = 'desc' 
    } = req.query;

    logger.debug(`Getting reviews for book: ${bookId}`);

    const result = await reviewService.getBookReviews(bookId, {
      page: Number(page),
      limit: Number(limit),
      rating: rating ? Number(rating) : undefined,
      sortBy: String(sortBy),
      sortOrder: String(sortOrder) as 'asc' | 'desc'
    });

    res.status(200).json({
      success: true,
      message: 'Book reviews retrieved successfully',
      data: {
        reviews: result.reviews.map(review => ({
          id: review.id,
          bookId: review.bookId,
          userId: review.userId,
          title: review.title,
          content: review.content,
          rating: review.rating,
          tags: review.tags,
          createdAt: review.createdAt,
          updatedAt: review.updatedAt,
          user: review.user ? {
            id: review.user.id,
            name: review.user.name,
            avatar: review.user.avatar
          } : null
        })),
        pagination: {
          page: result.pagination.page,
          limit: result.pagination.limit,
          total: result.pagination.total,
          totalPages: result.pagination.totalPages
        },
        bookId,
        filters: {
          rating,
          sortBy,
          sortOrder
        }
      }
    });
  });

  /**
   * @route GET /api/users/:userId/reviews
   * @desc Get all reviews by a user
   * @access Public
   */
  getUserReviews = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { userId } = req.params;
    const { 
      page = 1, 
      limit = 20, 
      rating, 
      sortBy = 'createdAt', 
      sortOrder = 'desc' 
    } = req.query;

    logger.debug(`Getting reviews by user: ${userId}`);

    const result = await reviewService.getUserReviews(userId, {
      page: Number(page),
      limit: Number(limit),
      rating: rating ? Number(rating) : undefined,
      sortBy: String(sortBy),
      sortOrder: String(sortOrder) as 'asc' | 'desc'
    });

    res.status(200).json({
      success: true,
      message: 'User reviews retrieved successfully',
      data: {
        reviews: result.reviews.map(review => ({
          id: review.id,
          bookId: review.bookId,
          userId: review.userId,
          title: review.title,
          content: review.content,
          rating: review.rating,
          tags: review.tags,
          createdAt: review.createdAt,
          updatedAt: review.updatedAt,
          book: review.book ? {
            id: review.book.id,
            title: review.book.title,
            author: review.book.author,
            coverImage: review.book.coverImage
          } : null
        })),
        pagination: {
          page: result.pagination.page,
          limit: result.pagination.limit,
          total: result.pagination.total,
          totalPages: result.pagination.totalPages
        },
        userId,
        filters: {
          rating,
          sortBy,
          sortOrder
        }
      }
    });
  });

  /**
   * @route GET /api/reviews
   * @desc Get all reviews with filtering and pagination
   * @access Public
   */
  getAllReviews = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { 
      page = 1, 
      limit = 20, 
      rating, 
      bookId, 
      userId, 
      sortBy = 'createdAt', 
      sortOrder = 'desc',
      search
    } = req.query;

    logger.debug('Getting all reviews with filters');

    const result = await reviewService.getReviews({
      page: Number(page),
      limit: Number(limit),
      rating: rating ? Number(rating) : undefined,
      bookId: bookId ? String(bookId) : undefined,
      userId: userId ? String(userId) : undefined,
      sortBy: String(sortBy),
      sortOrder: String(sortOrder) as 'asc' | 'desc',
      search: search ? String(search) : undefined
    });

    res.status(200).json({
      success: true,
      message: 'Reviews retrieved successfully',
      data: {
        reviews: result.reviews.map(review => ({
          id: review.id,
          bookId: review.bookId,
          userId: review.userId,
          title: review.title,
          content: review.content,
          rating: review.rating,
          tags: review.tags,
          createdAt: review.createdAt,
          updatedAt: review.updatedAt,
          user: review.user ? {
            id: review.user.id,
            name: review.user.name,
            avatar: review.user.avatar
          } : null,
          book: review.book ? {
            id: review.book.id,
            title: review.book.title,
            author: review.book.author,
            coverImage: review.book.coverImage
          } : null
        })),
        pagination: {
          page: result.pagination.page,
          limit: result.pagination.limit,
          total: result.pagination.total,
          totalPages: result.pagination.totalPages
        },
        filters: {
          rating,
          bookId,
          userId,
          search,
          sortBy,
          sortOrder
        }
      }
    });
  });

  /**
   * @route PUT /api/reviews/:id
   * @desc Update a review
   * @access Private (Review owner)
   */
  updateReview = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const userId = (req as any).user.id;
    const { title, content, rating, tags } = req.body;

    logger.info(`Review update attempt: ${id} by user: ${userId}`);

    const updatedReview = await reviewService.updateReview(id, userId, {
      title,
      content,
      rating: rating ? Number(rating) : undefined,
      tags
    });

    logger.info(`Review updated successfully: ${id}`);

    res.status(200).json({
      success: true,
      message: 'Review updated successfully',
      data: {
        review: {
          id: updatedReview.id,
          bookId: updatedReview.bookId,
          userId: updatedReview.userId,
          title: updatedReview.title,
          content: updatedReview.content,
          rating: updatedReview.rating,
          tags: updatedReview.tags,
          updatedAt: updatedReview.updatedAt
        }
      }
    });
  });

  /**
   * @route DELETE /api/reviews/:id
   * @desc Delete a review
   * @access Private (Review owner or Admin)
   */
  deleteReview = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const userId = (req as any).user.id;

    logger.warn(`Review deletion attempt: ${id} by user: ${userId}`);

    await reviewService.deleteReview(id, userId);

    logger.warn(`Review deleted successfully: ${id}`);

    res.status(200).json({
      success: true,
      message: 'Review deleted successfully'
    });
  });

  /**
   * @route GET /api/books/:bookId/reviews/stats
   * @desc Get review statistics for a book
   * @access Public
   */
  getBookReviewStats = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { bookId } = req.params;

    logger.debug(`Getting review statistics for book: ${bookId}`);

    const stats = await reviewService.getBookReviewStatistics(bookId);

    res.status(200).json({
      success: true,
      message: 'Book review statistics retrieved successfully',
      data: {
        bookId,
        stats: {
          totalReviews: stats.totalReviews,
          averageRating: stats.averageRating,
          ratingDistribution: stats.ratingDistribution,
          recentReviews: stats.recentReviews.map(review => ({
            id: review.id,
            title: review.title,
            content: review.content,
            rating: review.rating,
            createdAt: review.createdAt,
            user: review.user ? {
              id: review.user.id,
              name: review.user.name,
              avatar: review.user.avatar
            } : null
          }))
        }
      }
    });
  });

  /**
   * @route GET /api/users/:userId/reviews/stats
   * @desc Get review statistics for a user
   * @access Public
   */
  getUserReviewStats = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { userId } = req.params;

    logger.debug(`Getting review statistics for user: ${userId}`);

    const stats = await reviewService.getUserReviewStatistics(userId);

    res.status(200).json({
      success: true,
      message: 'User review statistics retrieved successfully',
      data: {
        userId,
        stats: {
          totalReviews: stats.totalReviews,
          averageRating: stats.averageRating,
          ratingDistribution: stats.ratingDistribution,
          favoriteGenres: stats.favoriteGenres
        }
      }
    });
  });

  /**
   * @route GET /api/books/:bookId/reviews/helpful
   * @desc Get helpful reviews for a book
   * @access Public
   */
  getHelpfulReviews = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { bookId } = req.params;
    const { limit = 5 } = req.query;

    logger.debug(`Getting helpful reviews for book: ${bookId}`);

    const reviews = await reviewService.getHelpfulReviews(bookId, Number(limit));

    res.status(200).json({
      success: true,
      message: 'Helpful reviews retrieved successfully',
      data: {
        bookId,
        reviews: reviews.map(review => ({
          id: review.id,
          title: review.title,
          content: review.content,
          rating: review.rating,
          tags: review.tags,
          createdAt: review.createdAt,
          user: review.user ? {
            id: review.user.id,
            name: review.user.name,
            avatar: review.user.avatar
          } : null
        })),
        limit: Number(limit)
      }
    });
  });

  /**
   * @route POST /api/reviews/:id/like
   * @desc Like a review
   * @access Private
   */
  likeReview = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const userId = (req as any).user.id;

    logger.info(`Review like attempt: ${id} by user: ${userId}`);

    // This would typically use a like service
    // For now, return a placeholder response

    res.status(200).json({
      success: true,
      message: 'Review liked successfully'
    });
  });

  /**
   * @route DELETE /api/reviews/:id/like
   * @desc Unlike a review
   * @access Private
   */
  unlikeReview = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const userId = (req as any).user.id;

    logger.info(`Review unlike attempt: ${id} by user: ${userId}`);

    // This would typically use a like service
    // For now, return a placeholder response

    res.status(200).json({
      success: true,
      message: 'Review unliked successfully'
    });
  });

  /**
   * @route GET /api/reviews/trending
   * @desc Get trending reviews
   * @access Public
   */
  getTrendingReviews = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { limit = 10 } = req.query;

    logger.debug('Getting trending reviews');

    // This would typically get trending reviews
    // For now, return a placeholder response

    res.status(200).json({
      success: true,
      message: 'Trending reviews retrieved successfully',
      data: {
        reviews: [],
        limit: Number(limit)
      }
    });
  });

  /**
   * @route GET /api/reviews/featured
   * @desc Get featured reviews
   * @access Public
   */
  getFeaturedReviews = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { limit = 10 } = req.query;

    logger.debug('Getting featured reviews');

    // This would typically get featured reviews
    // For now, return a placeholder response

    res.status(200).json({
      success: true,
      message: 'Featured reviews retrieved successfully',
      data: {
        reviews: [],
        limit: Number(limit)
      }
    });
  });
}

export const reviewController = new ReviewController();
export default reviewController;
