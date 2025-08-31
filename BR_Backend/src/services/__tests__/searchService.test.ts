import { PrismaClient } from '@prisma/client';
import SearchService from '../searchService';
import RedisClient from '@/config/redis';
import CacheService from '../cacheService';

// Mock dependencies
jest.mock('@prisma/client');
jest.mock('@/config/redis');
jest.mock('../cacheService');
jest.mock('@/utils/logger');

const mockPrisma = {
  book: {
    findMany: jest.fn(),
    groupBy: jest.fn(),
  },
  review: {
    groupBy: jest.fn(),
  },
  searchAnalytics: {
    create: jest.fn(),
    findMany: jest.fn(),
    groupBy: jest.fn(),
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

describe('SearchService', () => {
  let searchService: SearchService;

  beforeEach(() => {
    jest.clearAllMocks();
    
    (PrismaClient as jest.MockedClass<typeof PrismaClient>).mockImplementation(() => mockPrisma);
    (RedisClient.getInstance as jest.Mock).mockReturnValue(mockRedis);
    (CacheService as jest.MockedClass<typeof CacheService>).mockImplementation(() => mockCache);
    
    searchService = new SearchService();
  });

  describe('search', () => {
    it('should return cached results if available', async () => {
      const query = {
        q: 'science fiction',
        filters: { genre: ['Science Fiction'] },
        sort: { field: 'relevance' as const, order: 'desc' as const },
        pagination: { page: 1, limit: 20 },
      };

      const cachedResults = {
        results: [{ id: 'book1', title: 'Science Fiction Book' }],
        stats: { totalResults: 1, queryTime: 50, filters: {}, suggestions: [], relatedSearches: [] },
      };

      mockCache.get.mockResolvedValue(cachedResults);

      const result = await searchService.search(query);

      expect(result).toEqual(cachedResults);
      expect(mockCache.get).toHaveBeenCalled();
    });

    it('should perform search and cache results if not cached', async () => {
      const query = {
        q: 'science fiction',
        filters: { genre: ['Science Fiction'] },
        sort: { field: 'relevance' as const, order: 'desc' as const },
        pagination: { page: 1, limit: 20 },
      };

      mockCache.get.mockResolvedValue(null);
      
      const mockBooks = [
        {
          id: 'book1',
          title: 'Science Fiction Book',
          author: 'Author Name',
          genre: 'Science Fiction',
          description: 'A science fiction book',
          isbn: '1234567890',
          publishedYear: 2024,
          language: 'English',
          tags: ['sci-fi', 'space'],
          _count: { reviews: 10, favorites: 5 },
          reviews: [{ rating: 4.5 }],
        },
      ];

      mockPrisma.book.findMany.mockResolvedValue(mockBooks);

      const result = await searchService.search(query);

      expect(result).toBeDefined();
      expect(result.results).toHaveLength(1);
      expect(mockCache.set).toHaveBeenCalled();
    });

    it('should handle errors and throw', async () => {
      const query = {
        q: 'science fiction',
      };

      mockCache.get.mockResolvedValue(null);
      mockPrisma.book.findMany.mockRejectedValue(new Error('Database error'));

      await expect(searchService.search(query)).rejects.toThrow('Database error');
    });

    it('should require search query', async () => {
      const query = {
        q: '',
        filters: {},
      };

      mockCache.get.mockResolvedValue(null);

      await expect(searchService.search(query)).rejects.toThrow('Search query is required');
    });
  });

  describe('getAutocompleteSuggestions', () => {
    it('should return cached suggestions if available', async () => {
      const prefix = 'sci';
      const limit = 10;

      const cachedSuggestions = ['science fiction', 'scientific method'];
      mockCache.get.mockResolvedValue(cachedSuggestions);

      const result = await searchService.getAutocompleteSuggestions(prefix, limit);

      expect(result).toEqual(cachedSuggestions);
      expect(mockCache.get).toHaveBeenCalledWith(`autocomplete:${prefix}:${limit}`);
    });

    it('should fetch and cache suggestions if not cached', async () => {
      const prefix = 'sci';
      const limit = 10;

      mockCache.get.mockResolvedValue(null);
      
      const mockBooks = [
        { title: 'Science Fiction', author: 'Author 1', genre: 'Science Fiction' },
        { title: 'Scientific Method', author: 'Author 2', genre: 'Science' },
      ];

      mockPrisma.book.findMany.mockResolvedValue(mockBooks);

      const result = await searchService.getAutocompleteSuggestions(prefix, limit);

      expect(result).toBeDefined();
      expect(mockCache.set).toHaveBeenCalled();
    });

    it('should return empty array for short prefix', async () => {
      const prefix = 'a';
      const limit = 10;

      const result = await searchService.getAutocompleteSuggestions(prefix, limit);

      expect(result).toEqual([]);
    });

    it('should handle errors and return empty array', async () => {
      const prefix = 'sci';
      const limit = 10;

      mockCache.get.mockResolvedValue(null);
      mockPrisma.book.findMany.mockRejectedValue(new Error('Database error'));

      const result = await searchService.getAutocompleteSuggestions(prefix, limit);

      expect(result).toEqual([]);
    });
  });

  describe('getSearchFilters', () => {
    it('should return cached filters if available', async () => {
      const cachedFilters = {
        genres: [{ value: 'Science Fiction', count: 50 }],
        languages: [{ value: 'English', count: 200 }],
        years: [{ value: 2024, count: 10 }],
        ratingRanges: [{ min: 4.5, max: 5.0, label: '4.5+ stars', count: 100 }],
      };

      mockCache.get.mockResolvedValue(cachedFilters);

      const result = await searchService.getSearchFilters();

      expect(result).toEqual(cachedFilters);
      expect(mockCache.get).toHaveBeenCalledWith('search:filters');
    });

    it('should fetch and cache filters if not cached', async () => {
      mockCache.get.mockResolvedValue(null);
      
      mockPrisma.book.groupBy.mockResolvedValue([
        { genre: 'Science Fiction', _count: { genre: 50 } },
      ]);
      mockPrisma.book.groupBy.mockResolvedValue([
        { language: 'English', _count: { language: 200 } },
      ]);
      mockPrisma.book.groupBy.mockResolvedValue([
        { publishedYear: 2024, _count: { publishedYear: 10 } },
      ]);
      mockPrisma.review.groupBy.mockResolvedValue([
        { rating: 5, _count: { rating: 100 } },
      ]);

      const result = await searchService.getSearchFilters();

      expect(result).toBeDefined();
      expect(mockCache.set).toHaveBeenCalled();
    });

    it('should return empty object on error', async () => {
      mockCache.get.mockResolvedValue(null);
      mockPrisma.book.groupBy.mockRejectedValue(new Error('Database error'));

      const result = await searchService.getSearchFilters();

      expect(result).toEqual({});
    });
  });

  describe('getTrendingSearches', () => {
    it('should return cached trending searches if available', async () => {
      const limit = 10;
      const timeframe = '7d';

      const cachedTrending = [
        { query: 'science fiction', count: 25 },
        { query: 'mystery', count: 20 },
      ];

      mockCache.get.mockResolvedValue(cachedTrending);

      const result = await searchService.getTrendingSearches(limit, timeframe);

      expect(result).toEqual(cachedTrending);
      expect(mockCache.get).toHaveBeenCalledWith(`search:trending:${timeframe}:${limit}`);
    });

    it('should fetch and cache trending searches if not cached', async () => {
      const limit = 10;
      const timeframe = '7d';

      mockCache.get.mockResolvedValue(null);
      
      mockPrisma.searchAnalytics.groupBy.mockResolvedValue([
        { query: 'science fiction', _count: { query: 25 } },
        { query: 'mystery', _count: { query: 20 } },
      ]);

      const result = await searchService.getTrendingSearches(limit, timeframe);

      expect(result).toBeDefined();
      expect(mockCache.set).toHaveBeenCalled();
    });

    it('should return empty array on error', async () => {
      mockCache.get.mockResolvedValue(null);
      mockPrisma.searchAnalytics.groupBy.mockRejectedValue(new Error('Database error'));

      const result = await searchService.getTrendingSearches(5, '7d');

      expect(result).toEqual([]);
    });
  });

  describe('Private methods', () => {
    describe('buildSearchQuery', () => {
      it('should build basic search query', () => {
        const query = { q: 'science fiction' };
        
        // Access private method through any
        const result = (searchService as any).buildSearchQuery(query);

        expect(result.where).toBeDefined();
        expect(result.where.isDeleted).toBe(false);
      });

      it('should build query with filters', () => {
        const query = {
          q: 'science fiction',
          filters: {
            genre: ['Science Fiction'],
            rating: { min: 4.0, max: 5.0 },
            publishedYear: { min: 2020, max: 2024 },
          },
        };
        
        const result = (searchService as any).buildSearchQuery(query);

        expect(result.where.genre).toEqual(['Science Fiction']);
        expect(result.where.reviews).toBeDefined();
        expect(result.where.publishedYear).toBeDefined();
      });
    });

    describe('buildOrderBy', () => {
      it('should build default order by', () => {
        const result = (searchService as any).buildOrderBy();
        
        expect(result).toEqual([{ createdAt: 'desc' }]);
      });

      it('should build order by for rating', () => {
        const sort = { field: 'rating' as const, order: 'desc' as const };
        const result = (searchService as any).buildOrderBy(sort);
        
        expect(result).toHaveLength(1);
        expect(result[0]).toHaveProperty('reviews');
      });

      it('should build order by for title', () => {
        const sort = { field: 'title' as const, order: 'asc' as const };
        const result = (searchService as any).buildOrderBy(sort);
        
        expect(result).toEqual([{ title: 'asc' }]);
      });
    });

    describe('rankResults', () => {
      it('should rank results by relevance', async () => {
        const results = [
          {
            id: 'book1',
            title: 'Science Fiction Book',
            author: 'Author Name',
            description: 'A science fiction book',
            tags: ['sci-fi'],
            _count: { reviews: 10, favorites: 5 },
            reviews: [{ rating: 4.5 }],
          },
        ];
        const query = 'science fiction';

        const rankedResults = await (searchService as any).rankResults(results, query);

        expect(rankedResults).toHaveLength(1);
        expect(rankedResults[0].relevanceScore).toBeGreaterThan(0);
        expect(rankedResults[0].highlights).toBeDefined();
      });
    });

    describe('applyPagination', () => {
      it('should apply pagination correctly', () => {
        const results = Array.from({ length: 100 }, (_, i) => ({ id: `book${i}` }));
        const pagination = { page: 2, limit: 20 };

        const paginatedResults = (searchService as any).applyPagination(results, pagination);

        expect(paginatedResults).toHaveLength(20);
        expect(paginatedResults[0].id).toBe('book20');
      });

      it('should use default limit if no pagination', () => {
        const results = Array.from({ length: 100 }, (_, i) => ({ id: `book${i}` }));

        const paginatedResults = (searchService as any).applyPagination(results);

        expect(paginatedResults).toHaveLength(20);
      });
    });

    describe('addHighlights', () => {
      it('should add highlights to results', async () => {
        const results = [
          {
            id: 'book1',
            title: 'Science Fiction Book',
            description: 'A science fiction book',
            author: 'Author Name',
            highlights: {
              title: ['science'],
              description: ['fiction'],
              author: [],
            },
          },
        ];
        const query = 'science fiction';

        const resultsWithHighlights = await (searchService as any).addHighlights(results, query);

        expect(resultsWithHighlights[0].highlights.title).toBeDefined();
        expect(resultsWithHighlights[0].highlights.description).toBeDefined();
      });
    });

    describe('highlightText', () => {
      it('should highlight text with search terms', () => {
        const text = 'This is a science fiction book';
        const term = 'science';

        const highlighted = (searchService as any).highlightText(text, term);

        expect(highlighted).toContain('<mark>science</mark>');
      });
    });

    describe('calculateSearchStats', () => {
      it('should calculate search statistics', async () => {
        const query = { q: 'science fiction' };
        const resultCount = 25;
        const queryTime = 50;

        const stats = await (searchService as any).calculateSearchStats(query, resultCount, queryTime);

        expect(stats.totalResults).toBe(25);
        expect(stats.queryTime).toBe(50);
        expect(stats.filters).toEqual({});
      });
    });

    describe('generateSuggestions', () => {
      it('should generate search suggestions', async () => {
        const query = 'science';

        mockPrisma.book.findMany.mockResolvedValue([
          { title: 'Science Fiction', author: 'Author 1', genre: 'Science Fiction' },
          { title: 'Scientific Method', author: 'Author 2', genre: 'Science' },
        ]);

        const suggestions = await (searchService as any).generateSuggestions(query);

        expect(suggestions).toBeDefined();
        expect(Array.isArray(suggestions)).toBe(true);
      });

      it('should return empty array for short query', async () => {
        const query = 'ab';

        const suggestions = await (searchService as any).generateSuggestions(query);

        expect(suggestions).toEqual([]);
      });
    });

    describe('getRelatedSearches', () => {
      it('should get related searches', async () => {
        const query = 'science fiction';

        mockPrisma.searchAnalytics.findMany.mockResolvedValue([
          { query: 'science' },
          { query: 'fiction' },
        ]);

        const relatedSearches = await (searchService as any).getRelatedSearches(query);

        expect(relatedSearches).toBeDefined();
        expect(Array.isArray(relatedSearches)).toBe(true);
      });

      it('should return empty array for short query', async () => {
        const query = 'ab';

        const relatedSearches = await (searchService as any).getRelatedSearches(query);

        expect(relatedSearches).toEqual([]);
      });
    });

    describe('trackSearch', () => {
      it('should track search analytics', async () => {
        const query = { q: 'science fiction' };
        const resultCount = 25;

        mockPrisma.searchAnalytics.create.mockResolvedValue({ id: 'search123' });

        await (searchService as any).trackSearch(query, resultCount);

        expect(mockPrisma.searchAnalytics.create).toHaveBeenCalled();
      });
    });

    describe('generateCacheKey', () => {
      it('should generate cache key from query', () => {
        const query = { q: 'science fiction', filters: { genre: ['Science Fiction'] } };

        const cacheKey = (searchService as any).generateCacheKey(query);

        expect(cacheKey).toContain('search:');
        expect(cacheKey).toContain('science');
        expect(cacheKey).toContain('fiction');
      });
    });

    describe('getRatingRanges', () => {
      it('should get rating ranges for filtering', async () => {
        mockPrisma.review.groupBy.mockResolvedValue([
          { rating: 5, _count: { rating: 100 } },
          { rating: 4, _count: { rating: 80 } },
          { rating: 3, _count: { rating: 60 } },
        ]);

        const ratingRanges = await (searchService as any).getRatingRanges();

        expect(ratingRanges).toBeDefined();
        expect(Array.isArray(ratingRanges)).toBe(true);
        expect(ratingRanges).toHaveLength(5);
      });

      it('should handle errors and return empty array', async () => {
        mockPrisma.review.groupBy.mockRejectedValue(new Error('Database error'));

        const ratingRanges = await (searchService as any).getRatingRanges();

        expect(ratingRanges).toEqual([]);
      });
    });
  });
});
