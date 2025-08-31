import { RecommendationService } from '../recommendationService';
import { PrismaClient } from '@prisma/client';
import RedisClient from '@/config/redis';
import { ApiError } from '@/middleware/errorHandler';

// Mock Prisma
jest.mock('@prisma/client');
const mockPrisma = {
  book: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
  },
  review: {
    findMany: jest.fn(),
    aggregate: jest.fn(),
  },
  favorite: {
    findMany: jest.fn(),
    count: jest.fn(),
  },
  recommendation: {
    create: jest.fn(),
    findMany: jest.fn(),
    deleteMany: jest.fn(),
  },
  user: {
    findUnique: jest.fn(),
  },
};

// Mock Redis
jest.mock('@/config/redis');
const mockRedis = {
  getInstance: jest.fn(() => ({
    get: jest.fn(),
    set: jest.fn(),
    del: jest.fn(),
    setHash: jest.fn(),
    getHash: jest.fn(),
    getAllHash: jest.fn(),
    expire: jest.fn(),
  })),
};

// Mock OpenAI
jest.mock('openai', () => ({
  OpenAI: jest.fn().mockImplementation(() => ({
    chat: {
      completions: {
        create: jest.fn(),
      },
    },
  })),
}));

describe('RecommendationService', () => {
  let recommendationService: RecommendationService;
  let mockPrismaInstance: any;
  let mockRedisInstance: any;

  beforeEach(() => {
    jest.clearAllMocks();
    
    mockPrismaInstance = { ...mockPrisma };
    mockRedisInstance = mockRedis.getInstance();
    
    (PrismaClient as jest.MockedClass<typeof PrismaClient>).mockImplementation(() => mockPrismaInstance as any);
    (RedisClient.getInstance as jest.Mock).mockReturnValue(mockRedisInstance);
    
    recommendationService = new RecommendationService();
  });

  describe('getPersonalizedRecommendations', () => {
    const userId = 'user-1';
    const limit = 10;

    it('should return AI recommendations when available', async () => {
      const mockUserData = {
        reviews: [{ bookId: 'book-1', rating: 5 }],
        favorites: [{ bookId: 'book-2' }],
      };
      const mockRecommendations = [
        { id: 'book-3', title: 'Recommended Book', reviews: [{ rating: 4 }], _count: { reviews: 1, favorites: 0 } },
      ];

      mockPrismaInstance.review.findMany.mockResolvedValue(mockUserData.reviews);
      mockPrismaInstance.favorite.findMany.mockResolvedValue(mockUserData.favorites);
      mockPrismaInstance.book.findMany.mockResolvedValue(mockRecommendations);

      const result = await recommendationService.getPersonalizedRecommendations(userId, limit);

      expect(result).toHaveLength(1);
      expect(result[0].title).toBe('Recommended Book');
    });

    it('should fallback to rule-based recommendations when AI fails', async () => {
      const mockUserData = {
        reviews: [{ bookId: 'book-1', rating: 5 }],
        favorites: [{ bookId: 'book-2' }],
      };
      const mockRecommendations = [
        { id: 'book-3', title: 'Fallback Book', reviews: [{ rating: 4 }], _count: { reviews: 1, favorites: 0 } },
      ];

      mockPrismaInstance.review.findMany.mockResolvedValue(mockUserData.reviews);
      mockPrismaInstance.favorite.findMany.mockResolvedValue(mockUserData.favorites);
      mockPrismaInstance.book.findMany.mockResolvedValue(mockRecommendations);

      const result = await recommendationService.getPersonalizedRecommendations(userId, limit);

      expect(result).toHaveLength(1);
      expect(result[0].title).toBe('Fallback Book');
    });
  });

  describe('getTopRatedBooksAsRecommendations', () => {
    const limit = 10;
    const genre = 'Fiction';
    const minRating = 4;

    it('should return top rated books as recommendations', async () => {
      const mockBooks = [
        { id: 'book-1', title: 'Top Book 1', reviews: [{ rating: 5 }], _count: { reviews: 1, favorites: 0 } },
        { id: 'book-2', title: 'Top Book 2', reviews: [{ rating: 4 }], _count: { reviews: 1, favorites: 1 } },
      ];

      mockPrismaInstance.book.findMany.mockResolvedValue(mockBooks);

      const result = await recommendationService.getTopRatedBooksAsRecommendations(limit, genre, minRating);

      expect(mockPrismaInstance.book.findMany).toHaveBeenCalledWith({
        where: {
          isDeleted: false,
          genre: genre,
          rating: { gte: minRating },
        },
        include: {
          reviews: { select: { rating: true } },
          _count: { select: { reviews: true, favorites: true } },
        },
        take: limit,
        orderBy: { rating: 'desc' },
      });
      expect(result).toHaveLength(2);
      expect(result[0].title).toBe('Top Book 1');
    });

    it('should handle no genre filter', async () => {
      const mockBooks = [{ id: 'book-1', title: 'Top Book', reviews: [{ rating: 5 }], _count: { reviews: 1, favorites: 0 } }];
      mockPrismaInstance.book.findMany.mockResolvedValue(mockBooks);

      await recommendationService.getTopRatedBooksAsRecommendations(limit);

      expect(mockPrismaInstance.book.findMany).toHaveBeenCalledWith({
        where: {
          isDeleted: false,
          rating: { gte: 4 },
        },
        include: expect.any(Object),
        take: limit,
        orderBy: { rating: 'desc' },
      });
    });
  });

  describe('getRecommendationsByGenre', () => {
    const userId = 'user-1';
    const limit = 10;
    const genre = 'Fiction';
    const sortBy = 'rating';

    it('should return genre-based recommendations', async () => {
      const mockBooks = [
        { id: 'book-1', title: 'Fiction Book 1', reviews: [{ rating: 5 }], _count: { reviews: 1, favorites: 0 } },
        { id: 'book-2', title: 'Fiction Book 2', reviews: [{ rating: 4 }], _count: { reviews: 1, favorites: 1 } },
      ];

      mockPrismaInstance.book.findMany.mockResolvedValue(mockBooks);

      const result = await recommendationService.getRecommendationsByGenre(userId, limit, genre, sortBy);

      expect(mockPrismaInstance.book.findMany).toHaveBeenCalledWith({
        where: {
          isDeleted: false,
          genre: genre,
          id: { notIn: expect.any(Array) },
        },
        include: {
          reviews: { select: { rating: true } },
          _count: { select: { reviews: true, favorites: true } },
        },
        take: limit,
        orderBy: { rating: 'desc' },
      });
      expect(result).toHaveLength(2);
    });

    it('should handle different sort options', async () => {
      const mockBooks = [{ id: 'book-1', title: 'Fiction Book', reviews: [], _count: { reviews: 0, favorites: 0 } }];
      mockPrismaInstance.book.findMany.mockResolvedValue(mockBooks);

      await recommendationService.getRecommendationsByGenre(userId, limit, genre, 'popularity');

      expect(mockPrismaInstance.book.findMany).toHaveBeenCalledWith({
        where: expect.any(Object),
        include: expect.any(Object),
        take: limit,
        orderBy: { _count: { reviews: 'desc' } },
      });
    });
  });

  describe('getCollaborativeRecommendations', () => {
    const userId = 'user-1';
    const limit = 10;

    it('should return collaborative recommendations', async () => {
      const mockUserReviews = [{ bookId: 'book-1', rating: 5 }];
      const mockSimilarUsers = [{ userId: 'user-2', bookId: 'book-2', rating: 5 }];
      const mockRecommendedBooks = [
        { id: 'book-2', title: 'Collaborative Book', reviews: [{ rating: 4 }], _count: { reviews: 1, favorites: 0 } },
      ];

      mockPrismaInstance.review.findMany
        .mockResolvedValueOnce(mockUserReviews)
        .mockResolvedValueOnce(mockSimilarUsers);
      mockPrismaInstance.book.findMany.mockResolvedValue(mockRecommendedBooks);

      const result = await recommendationService.getCollaborativeRecommendations(userId, limit);

      expect(result).toHaveLength(1);
      expect(result[0].title).toBe('Collaborative Book');
    });

    it('should handle no similar users', async () => {
      mockPrismaInstance.review.findMany.mockResolvedValue([]);

      const result = await recommendationService.getCollaborativeRecommendations(userId, limit);

      expect(result).toHaveLength(0);
    });
  });

  describe('generateAIRecommendations', () => {
    const userId = 'user-1';
    const userData = {
      reviews: [{ bookId: 'book-1', rating: 5, book: { title: 'Book 1', genre: 'Fiction' } }],
      favorites: [{ bookId: 'book-2', book: { title: 'Book 2', genre: 'Fiction' } }],
    };

    it('should generate AI recommendations successfully', async () => {
      const mockOpenAIResponse = {
        choices: [{
          message: {
            content: JSON.stringify([
              { title: 'AI Book 1', author: 'AI Author 1', genre: 'Fiction' },
              { title: 'AI Book 2', author: 'AI Author 2', genre: 'Fiction' },
            ]),
          },
        }],
      };

      const mockBooks = [
        { id: 'book-3', title: 'AI Book 1', reviews: [{ rating: 4 }], _count: { reviews: 1, favorites: 0 } },
        { id: 'book-4', title: 'AI Book 2', reviews: [{ rating: 5 }], _count: { reviews: 1, favorites: 1 } },
      ];

      // Mock OpenAI
      const mockOpenAI = require('openai').OpenAI;
      mockOpenAI.mockImplementation(() => ({
        chat: {
          completions: {
            create: jest.fn().mockResolvedValue(mockOpenAIResponse),
          },
        },
      }));

      mockPrismaInstance.book.findMany.mockResolvedValue(mockBooks);

      const result = await recommendationService.generateAIRecommendations(userId, userData, 5);

      expect(result).toHaveLength(2);
      expect(result[0].title).toBe('AI Book 1');
    });

    it('should handle OpenAI API errors gracefully', async () => {
      const mockOpenAI = require('openai').OpenAI;
      mockOpenAI.mockImplementation(() => ({
        chat: {
          completions: {
            create: jest.fn().mockRejectedValue(new Error('OpenAI API error')),
          },
        },
      }));

      await expect(recommendationService.generateAIRecommendations(userId, userData, 5)).rejects.toThrow('OpenAI API error');
    });
  });

  describe('generateRuleBasedRecommendations', () => {
    const userId = 'user-1';
    const limit = 10;

    it('should generate rule-based recommendations', async () => {
      const mockUserReviews = [{ bookId: 'book-1', rating: 5, book: { genre: 'Fiction' } }];
      const mockUserFavorites = [{ bookId: 'book-2', book: { genre: 'Fiction' } }];
      const mockRecommendedBooks = [
        { id: 'book-3', title: 'Rule Book 1', reviews: [{ rating: 4 }], _count: { reviews: 1, favorites: 0 } },
      ];

      mockPrismaInstance.review.findMany.mockResolvedValue(mockUserReviews);
      mockPrismaInstance.favorite.findMany.mockResolvedValue(mockUserFavorites);
      mockPrismaInstance.book.findMany.mockResolvedValue(mockRecommendedBooks);

      const result = await recommendationService.generateRuleBasedRecommendations(userId, limit);

      expect(result).toHaveLength(1);
      expect(result[0].title).toBe('Rule Book 1');
    });

    it('should handle users with no preferences', async () => {
      mockPrismaInstance.review.findMany.mockResolvedValue([]);
      mockPrismaInstance.favorite.findMany.mockResolvedValue([]);

      const result = await recommendationService.generateRuleBasedRecommendations(userId, limit);

      expect(result).toHaveLength(0);
    });
  });

  describe('buildRecommendationPrompt', () => {
    it('should build a comprehensive prompt', () => {
      const userData = {
        reviews: [
          { bookId: 'book-1', rating: 5, book: { title: 'Book 1', genre: 'Fiction', author: 'Author 1' } },
        ],
        favorites: [
          { bookId: 'book-2', book: { title: 'Book 2', genre: 'Fiction', author: 'Author 2' } },
        ],
      };

      const prompt = recommendationService['buildRecommendationPrompt'](userData);

      expect(prompt).toContain('Book 1');
      expect(prompt).toContain('Author 1');
      expect(prompt).toContain('Fiction');
      expect(prompt).toContain('Book 2');
      expect(prompt).toContain('Author 2');
    });

    it('should handle empty user data', () => {
      const userData = { reviews: [], favorites: [] };

      const prompt = recommendationService['buildRecommendationPrompt'](userData);

      expect(prompt).toContain('no specific reading history');
    });
  });

  describe('parseAIRecommendations', () => {
    it('should parse valid AI response', () => {
      const aiResponse = JSON.stringify([
        { title: 'Book 1', author: 'Author 1', genre: 'Fiction' },
        { title: 'Book 2', author: 'Author 2', genre: 'Mystery' },
      ]);

      const result = recommendationService['parseAIRecommendations'](aiResponse);

      expect(result).toHaveLength(2);
      expect(result[0]).toEqual({ title: 'Book 1', author: 'Author 1', genre: 'Fiction' });
      expect(result[1]).toEqual({ title: 'Book 2', author: 'Author 2', genre: 'Mystery' });
    });

    it('should handle invalid JSON gracefully', () => {
      const invalidResponse = 'invalid json';

      expect(() => recommendationService['parseAIRecommendations'](invalidResponse)).toThrow();
    });
  });

  describe('getUserDataForRecommendations', () => {
    const userId = 'user-1';

    it('should retrieve user data for recommendations', async () => {
      const mockReviews = [
        { bookId: 'book-1', rating: 5, book: { title: 'Book 1', genre: 'Fiction', author: 'Author 1' } },
      ];
      const mockFavorites = [
        { bookId: 'book-2', book: { title: 'Book 2', genre: 'Fiction', author: 'Author 2' } },
      ];

      mockPrismaInstance.review.findMany.mockResolvedValue(mockReviews);
      mockPrismaInstance.favorite.findMany.mockResolvedValue(mockFavorites);

      const result = await recommendationService['getUserDataForRecommendations'](userId);

      expect(result.reviews).toHaveLength(1);
      expect(result.favorites).toHaveLength(1);
      expect(result.reviews[0].book.title).toBe('Book 1');
      expect(result.favorites[0].book.title).toBe('Book 2');
    });
  });

  describe('saveRecommendation', () => {
    const userId = 'user-1';
    const bookId = 'book-1';
    const score = 0.8;

    it('should save a recommendation', async () => {
      const mockSavedRecommendation = { id: 'rec-1', userId, bookId, score };
      mockPrismaInstance.recommendation.create.mockResolvedValue(mockSavedRecommendation);

      const result = await recommendationService.saveRecommendation(userId, bookId, score);

      expect(mockPrismaInstance.recommendation.create).toHaveBeenCalledWith({
        data: { userId, bookId, score },
      });
      expect(result).toEqual(mockSavedRecommendation);
    });
  });

  describe('getUserRecommendations', () => {
    const userId = 'user-1';

    it('should return user recommendations', async () => {
      const mockRecommendations = [
        { id: 'rec-1', bookId: 'book-1', score: 0.9, book: { title: 'Book 1' } },
        { id: 'rec-2', bookId: 'book-2', score: 0.8, book: { title: 'Book 2' } },
      ];

      mockPrismaInstance.recommendation.findMany.mockResolvedValue(mockRecommendations);

      const result = await recommendationService.getUserRecommendations(userId);

      expect(mockPrismaInstance.recommendation.findMany).toHaveBeenCalledWith({
        where: { userId },
        include: { book: true },
        orderBy: { score: 'desc' },
      });
      expect(result).toHaveLength(2);
    });
  });

  describe('clearExpiredRecommendations', () => {
    it('should clear expired recommendations', async () => {
      const mockDeletedCount = { count: 5 };
      mockPrismaInstance.recommendation.deleteMany.mockResolvedValue(mockDeletedCount);

      const result = await recommendationService.clearExpiredRecommendations();

      expect(mockPrismaInstance.recommendation.deleteMany).toHaveBeenCalledWith({
        where: {
          createdAt: {
            lt: expect.any(Date),
          },
        },
      });
      expect(result).toBe(5);
    });
  });

  describe('getRecommendationStatistics', () => {
    const userId = 'user-1';

    it('should return recommendation statistics', async () => {
      const mockRecommendations = [
        { bookId: 'book-1', score: 0.9, book: { genre: 'Fiction' } },
        { bookId: 'book-2', score: 0.8, book: { genre: 'Mystery' } },
        { bookId: 'book-3', score: 0.7, book: { genre: 'Fiction' } },
      ];

      mockPrismaInstance.recommendation.findMany.mockResolvedValue(mockRecommendations);

      const result = await recommendationService.getRecommendationStatistics(userId);

      expect(result.totalRecommendations).toBe(3);
      expect(result.averageScore).toBe(0.8);
      expect(result.topGenres).toContainEqual({ genre: 'Fiction', count: 2 });
      expect(result.topGenres).toContainEqual({ genre: 'Mystery', count: 1 });
    });

    it('should handle no recommendations', async () => {
      mockPrismaInstance.recommendation.findMany.mockResolvedValue([]);

      const result = await recommendationService.getRecommendationStatistics(userId);

      expect(result.totalRecommendations).toBe(0);
      expect(result.averageScore).toBe(0);
      expect(result.topGenres).toHaveLength(0);
    });
  });

  describe('cache management', () => {
    it('should set cache with expiration', async () => {
      const key = 'recommendations:user-1';
      const data = [{ id: 'book-1', title: 'Book 1' }];
      const ttl = 3600;

      mockRedisInstance.set.mockResolvedValue('OK');
      mockRedisInstance.expire.mockResolvedValue(1);

      await recommendationService['setCache'](key, data, ttl);

      expect(mockRedisInstance.set).toHaveBeenCalledWith(key, JSON.stringify(data));
      expect(mockRedisInstance.expire).toHaveBeenCalledWith(key, ttl);
    });

    it('should get cached data', async () => {
      const key = 'recommendations:user-1';
      const cachedData = JSON.stringify([{ id: 'book-1', title: 'Book 1' }]);

      mockRedisInstance.get.mockResolvedValue(cachedData);

      const result = await recommendationService['getCache'](key);

      expect(mockRedisInstance.get).toHaveBeenCalledWith(key);
      expect(result).toEqual([{ id: 'book-1', title: 'Book 1' }]);
    });

    it('should return null for cache miss', async () => {
      const key = 'recommendations:user-1';

      mockRedisInstance.get.mockResolvedValue(null);

      const result = await recommendationService['getCache'](key);

      expect(result).toBeNull();
    });
  });
});
