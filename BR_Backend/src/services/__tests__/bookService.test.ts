import { BookService } from '../bookService';
import { PrismaClient } from '@prisma/client';
import RedisClient from '@/config/redis';
import { ApiError } from '@/middleware/errorHandler';

// Mock Prisma
jest.mock('@prisma/client');
const mockPrisma = {
  book: {
    create: jest.fn(),
    findUnique: jest.fn(),
    findMany: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    count: jest.fn(),
  },
  review: {
    findMany: jest.fn(),
    aggregate: jest.fn(),
  },
  favorite: {
    count: jest.fn(),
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

describe('BookService', () => {
  let bookService: BookService;
  let mockPrismaInstance: any;
  let mockRedisInstance: any;

  beforeEach(() => {
    jest.clearAllMocks();
    
    mockPrismaInstance = { ...mockPrisma };
    mockRedisInstance = mockRedis.getInstance();
    
    (PrismaClient as jest.MockedClass<typeof PrismaClient>).mockImplementation(() => mockPrismaInstance as any);
    (RedisClient.getInstance as jest.Mock).mockReturnValue(mockRedisInstance);
    
    bookService = new BookService();
  });

  describe('createBook', () => {
    const mockBookData = {
      title: 'Test Book',
      author: 'Test Author',
      genre: 'Fiction',
      description: 'A test book',
      isbn: '1234567890',
      publishedYear: 2023,
      coverImageUrl: 'https://example.com/cover.jpg',
    };

    it('should create a book successfully', async () => {
      const mockCreatedBook = { id: 'book-1', ...mockBookData, createdAt: new Date(), updatedAt: new Date() };
      mockPrismaInstance.book.create.mockResolvedValue(mockCreatedBook);

      const result = await bookService.createBook(mockBookData);

      expect(mockPrismaInstance.book.create).toHaveBeenCalledWith({
        data: mockBookData,
      });
      expect(result).toEqual(mockCreatedBook);
    });

    it('should handle database errors', async () => {
      const dbError = new Error('Database connection failed');
      mockPrismaInstance.book.create.mockRejectedValue(dbError);

      await expect(bookService.createBook(mockBookData)).rejects.toThrow('Database connection failed');
    });
  });

  describe('getBookById', () => {
    const bookId = 'book-1';

    it('should return a book when found', async () => {
      const mockBook = {
        id: bookId,
        title: 'Test Book',
        author: 'Test Author',
        genre: 'Fiction',
        isDeleted: false,
        reviews: [{ rating: 4 }, { rating: 5 }],
        _count: { reviews: 2, favorites: 1 },
      };
      mockPrismaInstance.book.findUnique.mockResolvedValue(mockBook);

      const result = await bookService.getBookById(bookId);

      expect(mockPrismaInstance.book.findUnique).toHaveBeenCalledWith({
        where: { id: bookId, isDeleted: false },
        include: {
          reviews: { select: { rating: true } },
          _count: { select: { reviews: true, favorites: true } },
        },
      });
      expect(result.averageRating).toBe(4.5);
      expect(result.reviewCount).toBe(2);
    });

    it('should return null when book not found', async () => {
      mockPrismaInstance.book.findUnique.mockResolvedValue(null);

      const result = await bookService.getBookById(bookId);

      expect(result).toBeNull();
    });

    it('should handle database errors', async () => {
      const dbError = new Error('Database error');
      mockPrismaInstance.book.findUnique.mockRejectedValue(dbError);

      await expect(bookService.getBookById(bookId)).rejects.toThrow('Database error');
    });
  });

  describe('getBooks', () => {
    const mockPagination = { page: 1, limit: 10 };

    it('should return books with pagination', async () => {
      const mockBooks = [
        { id: 'book-1', title: 'Book 1', reviews: [{ rating: 4 }], _count: { reviews: 1, favorites: 0 } },
        { id: 'book-2', title: 'Book 2', reviews: [{ rating: 5 }], _count: { reviews: 1, favorites: 1 } },
      ];
      const mockTotal = 2;

      mockPrismaInstance.book.findMany.mockResolvedValue(mockBooks);
      mockPrismaInstance.book.count.mockResolvedValue(mockTotal);

      const result = await bookService.getBooks(mockPagination);

      expect(mockPrismaInstance.book.findMany).toHaveBeenCalledWith({
        where: { isDeleted: false },
        include: {
          reviews: { select: { rating: true } },
          _count: { select: { reviews: true, favorites: true } },
        },
        skip: 0,
        take: 10,
        orderBy: { createdAt: 'desc' },
      });
      expect(result.data).toHaveLength(2);
      expect(result.pagination.total).toBe(2);
    });

    it('should handle empty results', async () => {
      mockPrismaInstance.book.findMany.mockResolvedValue([]);
      mockPrismaInstance.book.count.mockResolvedValue(0);

      const result = await bookService.getBooks(mockPagination);

      expect(result.data).toHaveLength(0);
      expect(result.pagination.total).toBe(0);
    });
  });

  describe('searchBooks', () => {
    const searchParams = {
      query: 'test',
      genre: 'Fiction',
      minRating: 4,
      sortBy: 'rating',
      order: 'desc' as const,
    };

    it('should search books with filters', async () => {
      const mockBooks = [
        { id: 'book-1', title: 'Test Book', reviews: [{ rating: 5 }], _count: { reviews: 1, favorites: 0 } },
      ];
      mockPrismaInstance.book.findMany.mockResolvedValue(mockBooks);
      mockPrismaInstance.book.count.mockResolvedValue(1);

      const result = await bookService.searchBooks(searchParams, { page: 1, limit: 10 });

      expect(mockPrismaInstance.book.findMany).toHaveBeenCalledWith({
        where: {
          isDeleted: false,
          OR: [
            { title: { contains: 'test', mode: 'insensitive' } },
            { author: { contains: 'test', mode: 'insensitive' } },
            { description: { contains: 'test', mode: 'insensitive' } },
          ],
          genre: 'Fiction',
        },
        include: {
          reviews: { select: { rating: true } },
          _count: { select: { reviews: true, favorites: true } },
        },
        skip: 0,
        take: 10,
        orderBy: { rating: 'desc' },
      });
      expect(result.data).toHaveLength(1);
    });

    it('should handle search without filters', async () => {
      const searchParamsNoFilters = { query: 'test' };
      mockPrismaInstance.book.findMany.mockResolvedValue([]);
      mockPrismaInstance.book.count.mockResolvedValue(0);

      await bookService.searchBooks(searchParamsNoFilters, { page: 1, limit: 10 });

      expect(mockPrismaInstance.book.findMany).toHaveBeenCalledWith({
        where: {
          isDeleted: false,
          OR: [
            { title: { contains: 'test', mode: 'insensitive' } },
            { author: { contains: 'test', mode: 'insensitive' } },
            { description: { contains: 'test', mode: 'insensitive' } },
          ],
        },
        include: expect.any(Object),
        skip: 0,
        take: 10,
        orderBy: { createdAt: 'desc' },
      });
    });
  });

  describe('updateBook', () => {
    const bookId = 'book-1';
    const updateData = { title: 'Updated Book Title' };

    it('should update a book successfully', async () => {
      const mockUpdatedBook = { id: bookId, ...updateData, updatedAt: new Date() };
      mockPrismaInstance.book.update.mockResolvedValue(mockUpdatedBook);

      const result = await bookService.updateBook(bookId, updateData);

      expect(mockPrismaInstance.book.update).toHaveBeenCalledWith({
        where: { id: bookId, isDeleted: false },
        data: { ...updateData, updatedAt: expect.any(Date) },
      });
      expect(result).toEqual(mockUpdatedBook);
    });

    it('should clear cache after update', async () => {
      mockPrismaInstance.book.update.mockResolvedValue({ id: bookId });
      mockRedisInstance.del.mockResolvedValue(1);

      await bookService.updateBook(bookId, updateData);

      expect(mockRedisInstance.del).toHaveBeenCalledWith(`book:${bookId}`);
    });

    it('should handle book not found', async () => {
      mockPrismaInstance.book.update.mockRejectedValue(new Error('Record not found'));

      await expect(bookService.updateBook(bookId, updateData)).rejects.toThrow('Record not found');
    });
  });

  describe('deleteBook', () => {
    const bookId = 'book-1';

    it('should soft delete a book', async () => {
      const mockDeletedBook = { id: bookId, isDeleted: true, deletedAt: new Date() };
      mockPrismaInstance.book.update.mockResolvedValue(mockDeletedBook);

      const result = await bookService.deleteBook(bookId);

      expect(mockPrismaInstance.book.update).toHaveBeenCalledWith({
        where: { id: bookId, isDeleted: false },
        data: {
          isDeleted: true,
          deletedAt: expect.any(Date),
          updatedAt: expect.any(Date),
        },
      });
      expect(result).toEqual(mockDeletedBook);
    });

    it('should clear cache after deletion', async () => {
      mockPrismaInstance.book.update.mockResolvedValue({ id: bookId });
      mockRedisInstance.del.mockResolvedValue(1);

      await bookService.deleteBook(bookId);

      expect(mockRedisInstance.del).toHaveBeenCalledWith(`book:${bookId}`);
    });
  });

  describe('getBooksByGenre', () => {
    const genre = 'Fiction';
    const limit = 5;

    it('should return books by genre', async () => {
      const mockBooks = [
        { id: 'book-1', title: 'Fiction Book 1', reviews: [{ rating: 4 }], _count: { reviews: 1, favorites: 0 } },
      ];
      mockPrismaInstance.book.findMany.mockResolvedValue(mockBooks);

      const result = await bookService.getBooksByGenre(genre, limit);

      expect(mockPrismaInstance.book.findMany).toHaveBeenCalledWith({
        where: { genre, isDeleted: false },
        include: {
          reviews: { select: { rating: true } },
          _count: { select: { reviews: true, favorites: true } },
        },
        take: limit,
        orderBy: { _count: { reviews: 'desc' } },
      });
      expect(result).toHaveLength(1);
    });
  });

  describe('getTopRatedBooks', () => {
    const limit = 10;
    const minRating = 4;

    it('should return top rated books', async () => {
      const mockBooks = [
        { id: 'book-1', title: 'Top Book', reviews: [{ rating: 5 }], _count: { reviews: 1, favorites: 0 } },
      ];
      mockPrismaInstance.book.findMany.mockResolvedValue(mockBooks);

      const result = await bookService.getTopRatedBooks(limit, minRating);

      expect(mockPrismaInstance.book.findMany).toHaveBeenCalledWith({
        where: {
          isDeleted: false,
          reviews: {
            some: {},
          },
        },
        include: {
          reviews: { select: { rating: true } },
          _count: { select: { reviews: true, favorites: true } },
        },
        take: limit,
        orderBy: { rating: 'desc' },
      });
      expect(result).toHaveLength(1);
    });
  });

  describe('getRecentBooks', () => {
    const limit = 5;

    it('should return recent books', async () => {
      const mockBooks = [
        { id: 'book-1', title: 'Recent Book', reviews: [], _count: { reviews: 0, favorites: 0 } },
      ];
      mockPrismaInstance.book.findMany.mockResolvedValue(mockBooks);

      const result = await bookService.getRecentBooks(limit);

      expect(mockPrismaInstance.book.findMany).toHaveBeenCalledWith({
        where: { isDeleted: false },
        include: {
          reviews: { select: { rating: true } },
          _count: { select: { reviews: true, favorites: true } },
        },
        take: limit,
        orderBy: { createdAt: 'desc' },
      });
      expect(result).toHaveLength(1);
    });
  });

  describe('getBookStatistics', () => {
    const bookId = 'book-1';

    it('should return book statistics', async () => {
      const mockReviews = [{ rating: 4 }, { rating: 5 }];
      const mockReviewStats = { _avg: { rating: 4.5 }, _count: { rating: 2 } };
      const mockFavoriteCount = 3;

      mockPrismaInstance.review.findMany.mockResolvedValue(mockReviews);
      mockPrismaInstance.review.aggregate.mockResolvedValue(mockReviewStats);
      mockPrismaInstance.favorite.count.mockResolvedValue(mockFavoriteCount);

      const result = await bookService.getBookStatistics(bookId);

      expect(mockPrismaInstance.review.findMany).toHaveBeenCalledWith({
        where: { bookId },
        select: { rating: true },
      });
      expect(mockPrismaInstance.review.aggregate).toHaveBeenCalledWith({
        where: { bookId },
        _avg: { rating: true },
        _count: { rating: true },
      });
      expect(mockPrismaInstance.favorite.count).toHaveBeenCalledWith({
        where: { bookId },
      });
      expect(result).toEqual({
        totalReviews: 2,
        averageRating: 4.5,
        totalFavorites: 3,
        ratingDistribution: { 4: 1, 5: 1 },
      });
    });
  });

  describe('clearBookCache', () => {
    it('should clear book cache', async () => {
      const bookId = 'book-1';
      mockRedisInstance.del.mockResolvedValue(1);

      await bookService.clearBookCache(bookId);

      expect(mockRedisInstance.del).toHaveBeenCalledWith(`book:${bookId}`);
    });

    it('should handle cache clear errors gracefully', async () => {
      const bookId = 'book-1';
      mockRedisInstance.del.mockRejectedValue(new Error('Redis error'));

      // Should not throw error
      await expect(bookService.clearBookCache(bookId)).resolves.toBeUndefined();
    });
  });
});
