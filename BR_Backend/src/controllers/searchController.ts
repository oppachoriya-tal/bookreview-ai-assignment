import { Request, Response, NextFunction } from 'express';
import { searchService } from '../services';
import { logger } from '../config/logger';
import { asyncHandler } from '../middleware/errorHandler';
import { optionalAuth } from '../middleware/auth';

export class SearchController {
  /**
   * @route GET /api/search
   * @desc Search across all content types
   * @access Public
   */
  search = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { 
      query, 
      type, 
      genres, 
      authors, 
      rating, 
      dateRange, 
      language, 
      format, 
      price, 
      tags, 
      userRole, 
      isVerified,
      sortBy, 
      sortOrder, 
      page, 
      limit 
    } = req.query;

    const userId = (req as any).user?.id;

    if (!query || String(query).trim().length === 0) {
      res.status(400).json({
        success: false,
        message: 'Search query is required'
      });
      return;
    }

    logger.info(`Search request: "${query}" by user: ${userId || 'anonymous'}`);

    const searchQuery = {
      query: String(query),
      filters: {
        type: type ? String(type) as 'book' | 'review' | 'user' | 'all' : 'all',
        genres: genres ? String(genres).split(',') : undefined,
        authors: authors ? String(authors).split(',') : undefined,
        rating: rating ? {
          min: typeof rating === 'string' && rating.includes('-') 
            ? Number(rating.split('-')[0]) 
            : Number(rating),
          max: typeof rating === 'string' && rating.includes('-') 
            ? Number(rating.split('-')[1]) 
            : undefined
        } : undefined,
        dateRange: dateRange ? {
          start: new Date(String(dateRange).split(',')[0]),
          end: new Date(String(dateRange).split(',')[1])
        } : undefined,
        language: language ? String(language) : undefined,
        format: format ? String(format) : undefined,
        price: price ? {
          min: typeof price === 'string' && price.includes('-') 
            ? Number(price.split('-')[0]) 
            : undefined,
          max: typeof price === 'string' && price.includes('-') 
            ? Number(price.split('-')[1]) 
            : Number(price)
        } : undefined,
        tags: tags ? String(tags).split(',') : undefined,
        userRole: userRole ? String(userRole) : undefined,
        isVerified: isVerified !== undefined ? isVerified === 'true' : undefined
      },
      sortBy: sortBy ? String(sortBy) : undefined,
      sortOrder: sortOrder ? String(sortOrder) as 'asc' | 'desc' : 'desc',
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 20,
      userId
    };

    const result = await searchService.search(searchQuery);

    logger.info(`Search completed: "${query}" - ${result.total} results in ${result.executionTime}ms`);

    res.status(200).json({
      success: true,
      message: 'Search completed successfully',
      data: {
        query: result.query,
        results: result.results,
        total: result.total,
        page: result.page,
        totalPages: result.totalPages,
        suggestions: result.suggestions,
        facets: result.facets,
        executionTime: result.executionTime,
        filters: searchQuery.filters,
        sorting: {
          sortBy: searchQuery.sortBy,
          sortOrder: searchQuery.sortOrder
        }
      }
    });
  });

  /**
   * @route GET /api/search/books
   * @desc Search books specifically
   * @access Public
   */
  searchBooks = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { 
      query, 
      genres, 
      authors, 
      rating, 
      dateRange, 
      language, 
      format, 
      price, 
      tags,
      sortBy, 
      sortOrder, 
      page, 
      limit 
    } = req.query;

    const userId = (req as any).user?.id;

    if (!query || String(query).trim().length === 0) {
      res.status(400).json({
        success: false,
        message: 'Search query is required'
      });
      return;
    }

    logger.info(`Book search request: "${query}" by user: ${userId || 'anonymous'}`);

    const searchQuery = {
      query: String(query),
      filters: {
        type: 'book',
        genres: genres ? String(genres).split(',') : undefined,
        authors: authors ? String(authors).split(',') : undefined,
        rating: rating ? {
          min: typeof rating === 'string' && rating.includes('-') 
            ? Number(rating.split('-')[0]) 
            : Number(rating),
          max: typeof rating === 'string' && rating.includes('-') 
            ? Number(rating.split('-')[1]) 
            : undefined
        } : undefined,
        dateRange: dateRange ? {
          start: new Date(String(dateRange).split(',')[0]),
          end: new Date(String(dateRange).split(',')[1])
        } : undefined,
        language: language ? String(language) : undefined,
        format: format ? String(format) : undefined,
        price: price ? {
          min: typeof price === 'string' && price.includes('-') 
            ? Number(price.split('-')[0]) 
            : undefined,
          max: typeof price === 'string' && price.includes('-') 
            ? Number(price.split('-')[1]) 
            : Number(price)
        } : undefined,
        tags: tags ? String(tags).split(',') : undefined
      },
      sortBy: sortBy ? String(sortBy) : undefined,
      sortOrder: sortOrder ? String(sortOrder) as 'asc' | 'desc' : 'desc',
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 20,
      userId
    };

    const result = await searchService.search(searchQuery);

    // Filter to only include book results
    const bookResults = result.results.filter(item => item.type === 'book');

    res.status(200).json({
      success: true,
      message: 'Book search completed successfully',
      data: {
        query: result.query,
        results: bookResults,
        total: bookResults.length,
        page: result.page,
        totalPages: Math.ceil(bookResults.length / (limit ? Number(limit) : 20)),
        suggestions: result.suggestions,
        facets: result.facets,
        executionTime: result.executionTime,
        filters: searchQuery.filters,
        sorting: {
          sortBy: searchQuery.sortBy,
          sortOrder: searchQuery.sortOrder
        }
      }
    });
  });

  /**
   * @route GET /api/search/reviews
   * @desc Search reviews specifically
   * @access Public
   */
  searchReviews = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { 
      query, 
      rating, 
      dateRange,
      sortBy, 
      sortOrder, 
      page, 
      limit 
    } = req.query;

    const userId = (req as any).user?.id;

    if (!query || String(query).trim().length === 0) {
      res.status(400).json({
        success: false,
        message: 'Search query is required'
      });
      return;
    }

    logger.info(`Review search request: "${query}" by user: ${userId || 'anonymous'}`);

    const searchQuery = {
      query: String(query),
      filters: {
        type: 'review',
        rating: rating ? {
          min: typeof rating === 'string' && rating.includes('-') 
            ? Number(rating.split('-')[0]) 
            : Number(rating),
          max: typeof rating === 'string' && rating.includes('-') 
            ? Number(rating.split('-')[1]) 
            : undefined
        } : undefined,
        dateRange: dateRange ? {
          start: new Date(String(dateRange).split(',')[0]),
          end: new Date(String(dateRange).split(',')[1])
        } : undefined
      },
      sortBy: sortBy ? String(sortBy) : undefined,
      sortOrder: sortOrder ? String(sortOrder) as 'asc' | 'desc' : 'desc',
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 20,
      userId
    };

    const result = await searchService.search(searchQuery);

    // Filter to only include review results
    const reviewResults = result.results.filter(item => item.type === 'review');

    res.status(200).json({
      success: true,
      message: 'Review search completed successfully',
      data: {
        query: result.query,
        results: reviewResults,
        total: reviewResults.length,
        page: result.page,
        totalPages: Math.ceil(reviewResults.length / (limit ? Number(limit) : 20)),
        suggestions: result.suggestions,
        facets: result.facets,
        executionTime: result.executionTime,
        filters: searchQuery.filters,
        sorting: {
          sortBy: searchQuery.sortBy,
          sortOrder: searchQuery.sortOrder
        }
      }
    });
  });

  /**
   * @route GET /api/search/users
   * @desc Search users specifically
   * @access Public
   */
  searchUsers = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { 
      query, 
      userRole, 
      isVerified,
      dateRange,
      sortBy, 
      sortOrder, 
      page, 
      limit 
    } = req.query;

    const userId = (req as any).user?.id;

    if (!query || String(query).trim().length === 0) {
      res.status(400).json({
        success: false,
        message: 'Search query is required'
      });
      return;
    }

    logger.info(`User search request: "${query}" by user: ${userId || 'anonymous'}`);

    const searchQuery = {
      query: String(query),
      filters: {
        type: 'user',
        userRole: userRole ? String(userRole) : undefined,
        isVerified: isVerified !== undefined ? isVerified === 'true' : undefined,
        dateRange: dateRange ? {
          start: new Date(String(dateRange).split(',')[0]),
          end: new Date(String(dateRange).split(',')[1])
        } : undefined
      },
      sortBy: sortBy ? String(sortBy) : undefined,
      sortOrder: sortOrder ? String(sortOrder) as 'asc' | 'desc' : 'desc',
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 20,
      userId
    };

    const result = await searchService.search(searchQuery);

    // Filter to only include user results
    const userResults = result.results.filter(item => item.type === 'user');

    res.status(200).json({
      success: true,
      message: 'User search completed successfully',
      data: {
        query: result.query,
        results: userResults,
        total: userResults.length,
        page: result.page,
        totalPages: Math.ceil(userResults.length / (limit ? Number(limit) : 20)),
        suggestions: result.suggestions,
        facets: result.facets,
        executionTime: result.executionTime,
        filters: searchQuery.filters,
        sorting: {
          sortBy: searchQuery.sortBy,
          sortOrder: searchQuery.sortOrder
        }
      }
    });
  });

  /**
   * @route GET /api/search/suggestions
   * @desc Get search suggestions for autocomplete
   * @access Public
   */
  getSuggestions = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { query, limit = 10 } = req.query;

    if (!query || String(query).trim().length < 2) {
      res.status(400).json({
        success: false,
        message: 'Search query must be at least 2 characters long'
      });
      return;
    }

    logger.debug(`Getting search suggestions for: "${query}"`);

    const suggestions = await searchService.getAutocompleteSuggestions(String(query), Number(limit));

    res.status(200).json({
      success: true,
      message: 'Search suggestions retrieved successfully',
      data: {
        query: String(query),
        suggestions,
        limit: Number(limit)
      }
    });
  });

  /**
   * @route GET /api/search/popular
   * @desc Get popular search terms
   * @access Public
   */
  getPopularSearches = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { limit = 10 } = req.query;

    logger.debug('Getting popular search terms');

    const popularTerms = await searchService.getPopularSearchTerms(Number(limit));

    res.status(200).json({
      success: true,
      message: 'Popular search terms retrieved successfully',
      data: {
        popularTerms,
        limit: Number(limit)
      }
    });
  });

  /**
   * @route GET /api/search/trending
   * @desc Get trending searches
   * @access Public
   */
  getTrendingSearches = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { limit = 10 } = req.query;

    logger.debug('Getting trending searches');

    // This would typically get trending searches from analytics
    // For now, return a placeholder response
    const trendingSearches = [
      { term: 'artificial intelligence', count: 1250, trend: 'up' },
      { term: 'climate change', count: 890, trend: 'up' },
      { term: 'blockchain', count: 756, trend: 'down' },
      { term: 'mental health', count: 654, trend: 'up' },
      { term: 'sustainable living', count: 543, trend: 'up' }
    ].slice(0, Number(limit));

    res.status(200).json({
      success: true,
      message: 'Trending searches retrieved successfully',
      data: {
        trendingSearches,
        limit: Number(limit)
      }
    });
  });

  /**
   * @route GET /api/search/analytics
   * @desc Get search analytics (admin only)
   * @access Private (Admin)
   */
  getSearchAnalytics = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { startDate, endDate, limit = 50 } = req.query;

    logger.debug('Getting search analytics');

    // This would typically get search analytics from the database
    // For now, return a placeholder response
    const analytics = {
      totalSearches: 15420,
      uniqueUsers: 3240,
      averageResults: 15.6,
      topQueries: [
        { query: 'fiction', count: 1250, successRate: 0.89 },
        { query: 'technology', count: 890, successRate: 0.92 },
        { query: 'science', count: 756, successRate: 0.87 },
        { query: 'history', count: 654, successRate: 0.91 },
        { query: 'philosophy', count: 543, successRate: 0.85 }
      ],
      searchTrends: [
        { date: '2024-01-01', searches: 120, users: 45 },
        { date: '2024-01-02', searches: 135, users: 52 },
        { date: '2024-01-03', searches: 142, users: 48 },
        { date: '2024-01-04', searches: 128, users: 51 },
        { date: '2024-01-05', searches: 156, users: 58 }
      ],
      filters: {
        mostUsed: ['genre', 'rating', 'author'],
        leastUsed: ['language', 'format', 'price']
      }
    };

    res.status(200).json({
      success: true,
      message: 'Search analytics retrieved successfully',
      data: {
        analytics,
        filters: {
          startDate: startDate ? new Date(String(startDate)) : undefined,
          endDate: endDate ? new Date(String(endDate)) : undefined,
          limit: Number(limit)
        }
      }
    });
  });

  /**
   * @route POST /api/search/track
   * @desc Track search analytics (for logged-in users)
   * @access Private
   */
  trackSearch = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = (req as any).user.id;
    const { query, resultsCount, filters, timeSpent, clickedResults } = req.body;

    if (!query) {
      res.status(400).json({
        success: false,
        message: 'Search query is required'
      });
      return;
    }

    logger.debug(`Tracking search analytics for user: ${userId}`);

    // This would typically track search analytics
    // For now, just log the action

    res.status(200).json({
      success: true,
      message: 'Search analytics tracked successfully'
    });
  });

  /**
   * @route GET /api/search/export
   * @desc Export search results (admin only)
   * @access Private (Admin)
   */
  exportSearchResults = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { query, type, format = 'json' } = req.query;

    if (!query) {
      res.status(400).json({
        success: false,
        message: 'Search query is required'
      });
      return;
    }

    logger.info(`Exporting search results for: "${query}"`);

    // This would typically export search results
    // For now, return a placeholder response

    res.status(200).json({
      success: true,
      message: 'Search results exported successfully',
      data: {
        query: String(query),
        type: type || 'all',
        format: String(format),
        downloadUrl: `/api/search/export/download/${Date.now()}`,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours
      }
    });
  });

  /**
   * @route GET /api/search/export/download/:id
   * @desc Download exported search results
   * @access Private (Admin)
   */
  downloadExport = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;

    logger.info(`Downloading export: ${id}`);

    // This would typically serve the exported file
    // For now, return a placeholder response

    res.status(200).json({
      success: true,
      message: 'Export file ready for download',
      data: {
        exportId: id,
        status: 'ready',
        downloadUrl: `/api/search/export/download/${id}/file`
      }
    });
  });
}

export const searchController = new SearchController();
export default searchController;
