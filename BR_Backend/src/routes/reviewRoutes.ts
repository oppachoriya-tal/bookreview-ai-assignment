import { Router } from 'express';
import { reviewController } from '../controllers';
import { verifyToken, requireOwnership } from '../middleware/auth';
import { validate } from '../middleware/validation';

const router = Router();

/**
 * @route POST /api/books/:bookId/reviews
 * @desc Create a new review for a book
 * @access Private
 */
router.post('/books/:bookId/reviews',
  verifyToken,
  validate('review', 'create'),
  reviewController.createReview
);

/**
 * @route GET /api/reviews
 * @desc Get all reviews with filtering and pagination
 * @access Public
 */
router.get('/',
  reviewController.getAllReviews
);

/**
 * @route GET /api/reviews/:id
 * @desc Get review by ID
 * @access Public
 */
router.get('/:id',
  reviewController.getReviewById
);

/**
 * @route GET /api/books/:bookId/reviews
 * @desc Get all reviews for a specific book
 * @access Public
 */
router.get('/books/:bookId/reviews',
  reviewController.getBookReviews
);

/**
 * @route GET /api/users/:userId/reviews
 * @desc Get all reviews by a specific user
 * @access Public
 */
router.get('/users/:userId/reviews',
  reviewController.getUserReviews
);

/**
 * @route GET /api/books/:bookId/reviews/stats
 * @desc Get review statistics for a book
 * @access Public
 */
router.get('/books/:bookId/reviews/stats',
  reviewController.getBookReviewStats
);

/**
 * @route GET /api/users/:userId/reviews/stats
 * @desc Get review statistics for a user
 * @access Public
 */
router.get('/users/:userId/reviews/stats',
  reviewController.getUserReviewStats
);

/**
 * @route GET /api/books/:bookId/reviews/helpful
 * @desc Get helpful reviews for a book
 * @access Public
 */
router.get('/books/:bookId/reviews/helpful',
  reviewController.getHelpfulReviews
);

/**
 * @route PUT /api/reviews/:id
 * @desc Update review
 * @access Private (Review owner)
 */
router.put('/:id',
  verifyToken,
  requireOwnership('review'),
  validate('review', 'update'),
  reviewController.updateReview
);

/**
 * @route DELETE /api/reviews/:id
 * @desc Delete review
 * @access Private (Review owner or Admin)
 */
router.delete('/:id',
  verifyToken,
  requireOwnership('review'),
  reviewController.deleteReview
);

/**
 * @route POST /api/reviews/:id/like
 * @desc Like a review
 * @access Private
 */
router.post('/:id/like',
  verifyToken,
  reviewController.likeReview
);

/**
 * @route DELETE /api/reviews/:id/like
 * @desc Unlike a review
 * @access Private
 */
router.delete('/:id/like',
  verifyToken,
  reviewController.unlikeReview
);

/**
 * @route GET /api/reviews/trending
 * @desc Get trending reviews
 * @access Public
 */
router.get('/trending',
  reviewController.getTrendingReviews
);

/**
 * @route GET /api/reviews/featured
 * @desc Get featured reviews
 * @access Public
 */
router.get('/featured',
  reviewController.getFeaturedReviews
);

export default router;
