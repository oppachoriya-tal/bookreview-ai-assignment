import { Router } from 'express';
import { searchController } from '../controllers';
import { optionalAuth } from '../middleware/auth';

const router = Router();

/**
 * @route GET /api/search
 * @desc Search across all content types
 * @access Public
 */
router.get('/',
  optionalAuth,
  searchController.search
);

/**
 * @route GET /api/search/books
 * @desc Search books specifically
 * @access Public
 */
router.get('/books',
  optionalAuth,
  searchController.searchBooks
);

/**
 * @route GET /api/search/reviews
 * @desc Search reviews specifically
 * @access Public
 */
router.get('/reviews',
  optionalAuth,
  searchController.searchReviews
);

/**
 * @route GET /api/search/users
 * @desc Search users specifically
 * @access Public
 */
router.get('/users',
  optionalAuth,
  searchController.searchUsers
);

/**
 * @route GET /api/search/suggestions
 * @desc Get autocomplete suggestions
 * @access Public
 */
router.get('/suggestions',
  optionalAuth,
  searchController.getAutocompleteSuggestions
);

/**
 * @route GET /api/search/popular
 * @desc Get popular search terms
 * @access Public
 */
router.get('/popular',
  searchController.getPopularSearchTerms
);

/**
 * @route GET /api/search/trending
 * @desc Get trending searches
 * @access Public
 */
router.get('/trending',
  searchController.getTrendingSearches
);

/**
 * @route GET /api/search/analytics
 * @desc Get search analytics (admin only)
 * @access Private (Admin)
 */
router.get('/analytics',
  searchController.getSearchAnalytics
);

/**
 * @route GET /api/search/export
 * @desc Export search data (admin only)
 * @access Private (Admin)
 */
router.get('/export',
  searchController.exportSearchData
);

export default router;
