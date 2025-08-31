import { ReviewService } from '../reviewService';
import { PrismaClient } from '@prisma/client';
import RedisClient from '@/config/redis';
import { ApiError } from '@/middleware/errorHandler';

// Mock Prisma
jest.mock('@prisma/client');
const mockPrisma = {
  review: {
    create: jest.fn(),
    findUnique: jest.fn(),
    findMany: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    count: jest.fn(),
    aggregate: jest.fn(),
  },
  book: {
    findUnique: jest.fn(),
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
  })),
};

describe('ReviewService', () => {
  let reviewService: ReviewService;
  let mockPrismaInstance: any;
  let mockRedisInstance: any;

  beforeEach(() => {
    jest.clearAllMocks();
    
    mockPrismaInstance = { ...mockPrisma };
    mockRedisInstance = mockRedis.getInstance();
    
    (PrismaClient as jest.MockedClass<typeof PrismaClient>).mockImplementation(() => mockPrismaInstance as any);
    (RedisClient.getInstance as jest.Mock).mockReturnValue(mockRedisInstance);
    
    reviewService = new ReviewService();
  });

  describe('createReview', () => {
    const mockReviewData = {
      bookId: 'book-1',
      userId: 'user-1',
      rating: 4,
      comment: 'Great book!',
    };

    it('should create a review successfully', async () => {
      const mockCreatedReview = { id: 'review-1', ...mockReviewData, createdAt: new Date(), updatedAt: new Date() };
      mockPrismaInstance.review.create.mockResolvedValue(mockCreatedReview);

      const result = await reviewService.createReview(mockReviewData);

      expect(mockPrismaInstance.review.create).toHaveBeenCalledWith({
        data: mockReviewData,
      });
      expect(result).toEqual(mockCreatedReview);
    });

    it('should handle database errors', async () => {
      const dbError = new Error('Database connection failed');
      mockPrismaInstance.review.create.mockRejectedValue(dbError);

      await expect(reviewService.createReview(mockReviewData)).rejects.toThrow('Database connection failed');
    });
  });

  describe('getReviewById', () => {
    const reviewId = 'review-1';

    it('should return a review when found', async () => {
      const mockReview = {
        id: reviewId,
        bookId: 'book-1',
        userId: 'user-1',
        rating: 4,
        comment: 'Great book!',
        book: { title: 'Test Book' },
        user: { name: 'Test User' },
      };
      mockPrismaInstance.review.findUnique.mockResolvedValue(mockReview);

      const result = await reviewService.getReviewById(reviewId);

      expect(mockPrismaInstance.review.findUnique).toHaveBeenCalledWith({
        where: { id: reviewId },
        include: {
          book: { select: { title: true, author: true, coverImageUrl: true } },
          user: { select: { name: true } },
        },
      });
      expect(result).toEqual(mockReview);
    });

    it('should return null when review not found', async () => {
      mockPrismaInstance.review.findUnique.mockResolvedValue(null);

      const result = await reviewService.getReviewById(reviewId);

      expect(result).toBeNull();
    });
  });

  describe('getReviews', () => {
    const mockPagination = { page: 1, limit: 10 };

    it('should return reviews with pagination', async () => {
      const mockReviews = [
        { id: 'review-1', rating: 4, book: { title: 'Book 1' }, user: { name: 'User 1' } },
        { id: 'review-2', rating: 5, book: { title: 'Book 2' }, user: { name: 'User 2' } },
      ];
      const mockTotal = 2;

      mockPrismaInstance.review.findMany.mockResolvedValue(mockReviews);
      mockPrismaInstance.review.count.mockResolvedValue(mockTotal);

      const result = await reviewService.getReviews(mockPagination);

      expect(mockPrismaInstance.review.findMany).toHaveBeenCalledWith({
        include: {
          book: { select: { title: true, author: true, coverImageUrl: true } },
          user: { select: { name: true } },
        },
        skip: 0,
        take: 10,
        orderBy: { createdAt: 'desc' },
      });
      expect(result.data).toHaveLength(2);
      expect(result.pagination.total).toBe(2);
    });

    it('should handle empty results', async () => {
      mockPrismaInstance.review.findMany.mockResolvedValue([]);
      mockPrismaInstance.review.count.mockResolvedValue(0);

      const result = await reviewService.getReviews(mockPagination);

      expect(result.data).toHaveLength(0);
      expect(result.pagination.total).toBe(0);
    });
  });

  describe('getBookReviews', () => {
    const bookId = 'book-1';
    const mockPagination = { page: 1, limit: 10 };

    it('should return reviews for a specific book', async () => {
      const mockReviews = [
        { id: 'review-1', rating: 4, user: { name: 'User 1' } },
        { id: 'review-2', rating: 5, user: { name: 'User 2' } },
      ];
      const mockTotal = 2;

      mockPrismaInstance.review.findMany.mockResolvedValue(mockReviews);
      mockPrismaInstance.review.count.mockResolvedValue(mockTotal);

      const result = await reviewService.getBookReviews(bookId, mockPagination);

      expect(mockPrismaInstance.review.findMany).toHaveBeenCalledWith({
        where: { bookId },
        include: {
          user: { select: { name: true } },
        },
        skip: 0,
        take: 10,
        orderBy: { createdAt: 'desc' },
      });
      expect(result.data).toHaveLength(2);
      expect(result.pagination.total).toBe(2);
    });
  });

  describe('getUserReviews', () => {
    const userId = 'user-1';
    const mockPagination = { page: 1, limit: 10 };

    it('should return reviews for a specific user', async () => {
      const mockReviews = [
        { id: 'review-1', rating: 4, book: { title: 'Book 1' } },
        { id: 'review-2', rating: 5, book: { title: 'Book 2' } },
      ];
      const mockTotal = 2;

      mockPrismaInstance.review.findMany.mockResolvedValue(mockReviews);
      mockPrismaInstance.review.count.mockResolvedValue(mockTotal);

      const result = await reviewService.getUserReviews(userId, mockPagination);

      expect(mockPrismaInstance.review.findMany).toHaveBeenCalledWith({
        where: { userId },
        include: {
          book: { select: { title: true, author: true, coverImageUrl: true } },
        },
        skip: 0,
        take: 10,
        orderBy: { createdAt: 'desc' },
      });
      expect(result.data).toHaveLength(2);
      expect(result.pagination.total).toBe(2);
    });
  });

  describe('updateReview', () => {
    const reviewId = 'review-1';
    const userId = 'user-1';
    const updateData = { rating: 5, comment: 'Updated comment' };

    it('should update a review successfully', async () => {
      const mockUpdatedReview = { id: reviewId, userId, ...updateData, updatedAt: new Date() };
      mockPrismaInstance.review.update.mockResolvedValue(mockUpdatedReview);

      const result = await reviewService.updateReview(reviewId, userId, updateData);

      expect(mockPrismaInstance.review.update).toHaveBeenCalledWith({
        where: { id: reviewId, userId },
        data: { ...updateData, updatedAt: expect.any(Date) },
      });
      expect(result).toEqual(mockUpdatedReview);
    });

    it('should clear cache after update', async () => {
      mockPrismaInstance.review.update.mockResolvedValue({ id: reviewId, bookId: 'book-1' });
      mockRedisInstance.del.mockResolvedValue(1);

      await reviewService.updateReview(reviewId, userId, updateData);

      expect(mockRedisInstance.del).toHaveBeenCalledWith(`book:book-1`);
    });

    it('should handle review not found', async () => {
      mockPrismaInstance.review.update.mockRejectedValue(new Error('Record not found'));

      await expect(reviewService.updateReview(reviewId, userId, updateData)).rejects.toThrow('Record not found');
    });
  });

  describe('deleteReview', () => {
    const reviewId = 'review-1';
    const userId = 'user-1';

    it('should delete a review successfully', async () => {
      const mockDeletedReview = { id: reviewId, bookId: 'book-1' };
      mockPrismaInstance.review.delete.mockResolvedValue(mockDeletedReview);

      const result = await reviewService.deleteReview(reviewId, userId);

      expect(mockPrismaInstance.review.delete).toHaveBeenCalledWith({
        where: { id: reviewId, userId },
      });
      expect(result).toEqual(mockDeletedReview);
    });

    it('should clear cache after deletion', async () => {
      mockPrismaInstance.review.delete.mockResolvedValue({ id: reviewId, bookId: 'book-1' });
      mockRedisInstance.del.mockResolvedValue(1);

      await reviewService.deleteReview(reviewId, userId);

      expect(mockRedisInstance.del).toHaveBeenCalledWith(`book:book-1`);
    });

    it('should handle review not found', async () => {
      mockPrismaInstance.review.delete.mockRejectedValue(new Error('Record not found'));

      await expect(reviewService.deleteReview(reviewId, userId)).rejects.toThrow('Record not found');
    });
  });

  describe('getBookReviewStatistics', () => {
    const bookId = 'book-1';

    it('should return book review statistics', async () => {
      const mockReviews = [{ rating: 4 }, { rating: 5 }, { rating: 4 }];
      const mockReviewStats = { _avg: { rating: 4.33 }, _count: { rating: 3 } };

      mockPrismaInstance.review.findMany.mockResolvedValue(mockReviews);
      mockPrismaInstance.review.aggregate.mockResolvedValue(mockReviewStats);

      const result = await reviewService.getBookReviewStatistics(bookId);

      expect(mockPrismaInstance.review.findMany).toHaveBeenCalledWith({
        where: { bookId },
        select: { rating: true },
      });
      expect(mockPrismaInstance.review.aggregate).toHaveBeenCalledWith({
        where: { bookId },
        _avg: { rating: true },
        _count: { rating: true },
      });
      expect(result).toEqual({
        totalReviews: 3,
        averageRating: 4.33,
        ratingDistribution: { 4: 2, 5: 1 },
      });
    });
  });

  describe('getUserReviewStatistics', () => {
    const userId = 'user-1';

    it('should return user review statistics', async () => {
      const mockReviews = [{ rating: 4 }, { rating: 5 }];
      const mockReviewStats = { _avg: { rating: 4.5 }, _count: { rating: 2 } };

      mockPrismaInstance.review.findMany.mockResolvedValue(mockReviews);
      mockPrismaInstance.review.aggregate.mockResolvedValue(mockReviewStats);

      const result = await reviewService.getUserReviewStatistics(userId);

      expect(mockPrismaInstance.review.findMany).toHaveBeenCalledWith({
        where: { userId },
        select: { rating: true },
      });
      expect(mockPrismaInstance.review.aggregate).toHaveBeenCalledWith({
        where: { userId },
        _avg: { rating: true },
        _count: { rating: true },
      });
      expect(result).toEqual({
        totalReviews: 2,
        averageRating: 4.5,
        ratingDistribution: { 4: 1, 5: 1 },
      });
    });
  });

  describe('getHelpfulReviews', () => {
    const bookId = 'book-1';
    const limit = 5;

    it('should return helpful reviews for a book', async () => {
      const mockReviews = [
        { id: 'review-1', rating: 5, comment: 'Very helpful', user: { name: 'User 1' } },
        { id: 'review-2', rating: 4, comment: 'Good review', user: { name: 'User 2' } },
      ];

      mockPrismaInstance.review.findMany.mockResolvedValue(mockReviews);

      const result = await reviewService.getHelpfulReviews(bookId, limit);

      expect(mockPrismaInstance.review.findMany).toHaveBeenCalledWith({
        where: { bookId },
        include: {
          user: { select: { name: true } },
        },
        take: limit,
        orderBy: [
          { rating: 'desc' },
          { createdAt: 'desc' },
        ],
      });
      expect(result).toHaveLength(2);
    });
  });

  describe('clearReviewCache', () => {
    it('should clear review cache', async () => {
      const bookId = 'book-1';
      mockRedisInstance.del.mockResolvedValue(1);

      await reviewService.clearReviewCache(bookId);

      expect(mockRedisInstance.del).toHaveBeenCalledWith(`book:${bookId}`);
    });

    it('should handle cache clear errors gracefully', async () => {
      const bookId = 'book-1';
      mockRedisInstance.del.mockRejectedValue(new Error('Redis error'));

      // Should not throw error
      await expect(reviewService.clearReviewCache(bookId)).resolves.toBeUndefined();
    });
  });

  describe('validateReviewOwnership', () => {
    const reviewId = 'review-1';
    const userId = 'user-1';

    it('should return true for review owner', async () => {
      const mockReview = { id: reviewId, userId };
      mockPrismaInstance.review.findUnique.mockResolvedValue(mockReview);

      const result = await reviewService['validateReviewOwnership'](reviewId, userId);

      expect(result).toBe(true);
    });

    it('should return false for non-owner', async () => {
      const mockReview = { id: reviewId, userId: 'other-user' };
      mockPrismaInstance.review.findUnique.mockResolvedValue(mockReview);

      const result = await reviewService['validateReviewOwnership'](reviewId, userId);

      expect(result).toBe(false);
    });

    it('should return false for non-existent review', async () => {
      mockPrismaInstance.review.findUnique.mockResolvedValue(null);

      const result = await reviewService['validateReviewOwnership'](reviewId, userId);

      expect(result).toBe(false);
    });
  });
});
