import { PrismaClient } from '@prisma/client';
import AnalyticsService from '../analyticsService';
import RedisClient from '@/config/redis';
import CacheService from '../cacheService';

// Mock dependencies
jest.mock('@prisma/client');
jest.mock('@/config/redis');
jest.mock('../cacheService');
jest.mock('@/utils/logger');

const mockPrisma = {
  user: {
    count: jest.fn(),
    findMany: jest.fn(),
    groupBy: jest.fn(),
  },
  book: {
    count: jest.fn(),
    groupBy: jest.fn(),
  },
  review: {
    count: jest.fn(),
    aggregate: jest.fn(),
  },
  favorite: {
    count: jest.fn(),
    findMany: jest.fn(),
  },
  userBehavior: {
    create: jest.fn(),
    findMany: jest.fn(),
  },
  searchAnalytics: {
    create: jest.fn(),
  },
} as any;

const mockRedis = {
  set: jest.fn(),
  get: jest.fn(),
  del: jest.fn(),
} as any;

const mockCache = {
  get: jest.fn(),
  set: jest.fn(),
  invalidateByTags: jest.fn(),
} as any;

describe('AnalyticsService', () => {
  let analyticsService: AnalyticsService;

  beforeEach(() => {
    jest.clearAllMocks();
    
    (PrismaClient as jest.MockedClass<typeof PrismaClient>).mockImplementation(() => mockPrisma);
    (RedisClient.getInstance as jest.Mock).mockReturnValue(mockRedis);
    (CacheService as jest.MockedClass<typeof CacheService>).mockImplementation(() => mockCache);
    
    analyticsService = new AnalyticsService();
  });

  describe('trackUserBehavior', () => {
    it('should track user behavior successfully', async () => {
      const behavior = {
        userId: 'user123',
        action: 'book_view',
        target: 'book456',
        metadata: { page: 'home' },
        timestamp: new Date(),
      };

      mockPrisma.userBehavior.create.mockResolvedValue({ id: 'behavior123' });
      mockRedis.set.mockResolvedValue('OK');
      mockRedis.expire.mockResolvedValue(1);

      await analyticsService.trackUserBehavior(behavior);

      expect(mockPrisma.userBehavior.create).toHaveBeenCalledWith({
        data: behavior,
      });
      expect(mockRedis.set).toHaveBeenCalled();
      expect(mockCache.invalidateByTags).toHaveBeenCalledWith([`analytics:user123`]);
    });

    it('should handle errors gracefully', async () => {
      const behavior = {
        userId: 'user123',
        action: 'book_view',
        target: 'book456',
        metadata: {},
        timestamp: new Date(),
      };

      mockPrisma.userBehavior.create.mockRejectedValue(new Error('Database error'));

      await expect(analyticsService.trackUserBehavior(behavior)).resolves.not.toThrow();
    });
  });

  describe('trackSearch', () => {
    it('should track search analytics successfully', async () => {
      const searchData = {
        query: 'science fiction',
        resultsCount: 25,
        clickedResults: ['book1', 'book2'],
        timeSpent: 30,
        filters: { genre: ['Science Fiction'] },
      };

      mockPrisma.searchAnalytics.create.mockResolvedValue({ id: 'search123' });
      mockRedis.set.mockResolvedValue('OK');

      await analyticsService.trackSearch(searchData);

      expect(mockPrisma.searchAnalytics.create).toHaveBeenCalledWith({
        data: {
          ...searchData,
          timestamp: expect.any(Date),
        },
      });
      expect(mockRedis.set).toHaveBeenCalled();
    });

    it('should handle errors gracefully', async () => {
      const searchData = {
        query: 'science fiction',
        resultsCount: 25,
        clickedResults: [],
        timeSpent: 0,
        filters: {},
      };

      mockPrisma.searchAnalytics.create.mockRejectedValue(new Error('Database error'));

      await expect(analyticsService.trackSearch(searchData)).resolves.not.toThrow();
    });
  });

  describe('getAnalyticsMetrics', () => {
    it('should return cached metrics if available', async () => {
      const cachedMetrics = {
        totalUsers: 100,
        activeUsers: 50,
        totalBooks: 200,
        totalReviews: 500,
        averageRating: 4.2,
        popularGenres: [],
        userEngagement: { reviewsPerUser: 5, favoritesPerUser: 2, averageSessionDuration: 15 },
        contentMetrics: { booksAddedThisMonth: 10, reviewsAddedThisMonth: 25, topContributors: [] },
      };

      mockCache.get.mockResolvedValue(cachedMetrics);

      const result = await analyticsService.getAnalyticsMetrics();

      expect(result).toEqual(cachedMetrics);
      expect(mockCache.get).toHaveBeenCalledWith('analytics:metrics');
    });

    it('should calculate and cache metrics if not cached', async () => {
      mockCache.get.mockResolvedValue(null);
      
      mockPrisma.user.count.mockResolvedValue(100);
      mockPrisma.book.count.mockResolvedValue(200);
      mockPrisma.review.count.mockResolvedValue(500);
      mockPrisma.favorite.count.mockResolvedValue(200);
      mockPrisma.review.aggregate.mockResolvedValue({ _avg: { rating: 4.2 } });
      mockPrisma.book.groupBy.mockResolvedValue([]);
      mockPrisma.user.findMany.mockResolvedValue([]);

      const result = await analyticsService.getAnalyticsMetrics();

      expect(result).toBeDefined();
      expect(mockCache.set).toHaveBeenCalledWith('analytics:metrics', expect.any(Object), {
        ttl: 3600,
        tags: ['analytics'],
      });
    });

    it('should handle errors and throw', async () => {
      mockCache.get.mockResolvedValue(null);
      mockPrisma.user.count.mockRejectedValue(new Error('Database error'));

      await expect(analyticsService.getAnalyticsMetrics()).rejects.toThrow('Database error');
    });
  });

  describe('getUserBehaviorInsights', () => {
    it('should return user behavior insights', async () => {
      const userId = 'user123';
      const days = 30;

      const behaviors = [
        { action: 'book_view', target: 'book1', timestamp: new Date() },
        { action: 'book_view', target: 'book2', timestamp: new Date() },
        { action: 'review', target: 'book1', timestamp: new Date() },
      ];

      mockPrisma.userBehavior.findMany.mockResolvedValue(behaviors);
      mockPrisma.favorite.findMany.mockResolvedValue([]);
      mockPrisma.review.findMany.mockResolvedValue([]);

      const result = await analyticsService.getUserBehaviorInsights(userId, days);

      expect(result).toBeDefined();
      expect(result.totalActions).toBe(3);
      expect(result.actionBreakdown.book_view).toBe(2);
      expect(result.actionBreakdown.review).toBe(1);
    });

    it('should return null on error', async () => {
      const userId = 'user123';
      mockPrisma.userBehavior.findMany.mockRejectedValue(new Error('Database error'));

      const result = await analyticsService.getUserBehaviorInsights(userId);

      expect(result).toBeNull();
    });
  });

  describe('generateReport', () => {
    it('should generate analytics report for a period', async () => {
      const startDate = new Date('2024-01-01');
      const endDate = new Date('2024-01-31');

      // Mock the metrics method
      jest.spyOn(analyticsService as any, 'getAnalyticsMetrics').mockResolvedValue({
        totalUsers: 100,
        activeUsers: 50,
        totalBooks: 200,
        totalReviews: 500,
        averageRating: 4.2,
        popularGenres: [],
        userEngagement: { reviewsPerUser: 5, favoritesPerUser: 2, averageSessionDuration: 15 },
        contentMetrics: { booksAddedThisMonth: 10, reviewsAddedThisMonth: 25, topContributors: [] },
      });

      // Mock the period metrics method
      jest.spyOn(analyticsService as any, 'getPeriodMetrics').mockResolvedValue({
        booksAdded: 5,
        reviewsAdded: 15,
        newUsers: 10,
      });

      const result = await analyticsService.generateReport(startDate, endDate);

      expect(result).toBeDefined();
      expect(result.period).toEqual({ startDate, endDate });
      expect(result.overall).toBeDefined();
      expect(result.periodComparison).toBeDefined();
      expect(result.insights).toBeDefined();
    });

    it('should handle errors and throw', async () => {
      const startDate = new Date('2024-01-01');
      const endDate = new Date('2024-01-31');

      jest.spyOn(analyticsService as any, 'getAnalyticsMetrics').mockRejectedValue(new Error('Database error'));

      await expect(analyticsService.generateReport(startDate, endDate)).rejects.toThrow('Database error');
    });
  });

  describe('getAutocompleteSuggestions', () => {
    it('should return autocomplete suggestions', async () => {
      const prefix = 'sci';
      const limit = 5;

      const suggestions = [
        'science fiction',
        'scientific method',
        'science and technology',
      ];

      mockCache.get.mockResolvedValue(suggestions);

      const result = await analyticsService.getAutocompleteSuggestions(prefix, limit);

      expect(result).toEqual(suggestions);
      expect(mockCache.get).toHaveBeenCalledWith(`autocomplete:${prefix}:${limit}`);
    });

    it('should return empty array for short prefix', async () => {
      const prefix = 'a';
      const limit = 5;

      const result = await analyticsService.getAutocompleteSuggestions(prefix, limit);

      expect(result).toEqual([]);
    });
  });

  describe('getSearchFilters', () => {
    it('should return search filters', async () => {
      const filters = {
        genres: [{ value: 'Science Fiction', count: 50 }],
        languages: [{ value: 'English', count: 200 }],
        years: [{ value: 2024, count: 10 }],
        ratingRanges: [{ min: 4.5, max: 5.0, label: '4.5+ stars', count: 100 }],
      };

      mockCache.get.mockResolvedValue(filters);

      const result = await analyticsService.getSearchFilters();

      expect(result).toEqual(filters);
      expect(mockCache.get).toHaveBeenCalledWith('search:filters');
    });

    it('should return empty object on error', async () => {
      mockCache.get.mockResolvedValue(null);
      mockPrisma.book.groupBy.mockRejectedValue(new Error('Database error'));

      const result = await analyticsService.getSearchFilters();

      expect(result).toEqual({});
    });
  });

  describe('getTrendingSearches', () => {
    it('should return trending searches', async () => {
      const limit = 5;
      const timeframe = '7d';

      const trendingSearches = [
        { query: 'science fiction', count: 25 },
        { query: 'mystery', count: 20 },
        { query: 'fantasy', count: 15 },
      ];

      mockCache.get.mockResolvedValue(trendingSearches);

      const result = await analyticsService.getTrendingSearches(limit, timeframe);

      expect(result).toEqual(trendingSearches);
      expect(mockCache.get).toHaveBeenCalledWith(`search:trending:${timeframe}:${limit}`);
    });

    it('should return empty array on error', async () => {
      mockCache.get.mockResolvedValue(null);
      mockPrisma.searchAnalytics.groupBy.mockRejectedValue(new Error('Database error'));

      const result = await analyticsService.getTrendingSearches(5, '7d');

      expect(result).toEqual([]);
    });
  });
});
