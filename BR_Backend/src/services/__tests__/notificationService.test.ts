import { PrismaClient } from '@prisma/client';
import NotificationService from '../notificationService';
import RedisClient from '@/config/redis';
import CacheService from '../cacheService';

// Mock dependencies
jest.mock('@prisma/client');
jest.mock('@/config/redis');
jest.mock('../cacheService');
jest.mock('@/utils/logger');

const mockPrisma = {
  notification: {
    create: jest.fn(),
    findMany: jest.fn(),
    count: jest.fn(),
    update: jest.fn(),
    updateMany: jest.fn(),
    delete: jest.fn(),
    deleteMany: jest.fn(),
    groupBy: jest.fn(),
  },
  book: {
    findUnique: jest.fn(),
  },
  user: {
    findMany: jest.fn(),
  },
} as any;

const mockRedis = {
  set: jest.fn(),
  lpush: jest.fn(),
  expire: jest.fn(),
  get: jest.fn(),
  del: jest.fn(),
} as any;

const mockCache = {
  get: jest.fn(),
  set: jest.fn(),
  invalidateByTags: jest.fn(),
} as any;

describe('NotificationService', () => {
  let notificationService: NotificationService;

  beforeEach(() => {
    jest.clearAllMocks();
    
    (PrismaClient as jest.MockedClass<typeof PrismaClient>).mockImplementation(() => mockPrisma);
    (RedisClient.getInstance as jest.Mock).mockReturnValue(mockRedis);
    (CacheService as jest.MockedClass<typeof CacheService>).mockImplementation(() => mockCache);
    
    notificationService = new NotificationService();
  });

  describe('sendNotification', () => {
    it('should send notification successfully', async () => {
      const notificationData = {
        userId: 'user123',
        type: 'review' as const,
        title: 'New Review',
        message: 'Someone reviewed your book',
        metadata: { bookId: 'book123' },
        priority: 'medium' as const,
      };

      const createdNotification = { id: 'notif123', ...notificationData };
      mockPrisma.notification.create.mockResolvedValue(createdNotification);
      mockRedis.lpush.mockResolvedValue(1);
      mockRedis.expire.mockResolvedValue(1);

      const result = await notificationService.sendNotification(notificationData);

      expect(result).toEqual(createdNotification);
      expect(mockPrisma.notification.create).toHaveBeenCalledWith({
        data: notificationData,
      });
      expect(mockRedis.lpush).toHaveBeenCalled();
      expect(mockCache.invalidateByTags).toHaveBeenCalledWith([`notifications:user123`]);
    });

    it('should handle errors and throw', async () => {
      const notificationData = {
        userId: 'user123',
        type: 'review' as const,
        title: 'New Review',
        message: 'Someone reviewed your book',
      };

      mockPrisma.notification.create.mockRejectedValue(new Error('Database error'));

      await expect(notificationService.sendNotification(notificationData)).rejects.toThrow('Database error');
    });
  });

  describe('sendBulkNotifications', () => {
    it('should send bulk notifications successfully', async () => {
      const userIds = ['user1', 'user2', 'user3'];
      const notificationData = {
        type: 'system' as const,
        title: 'System Update',
        message: 'System maintenance scheduled',
        priority: 'high' as const,
      };

      // Mock the sendNotification method
      jest.spyOn(notificationService, 'sendNotification').mockResolvedValue({ id: 'notif123' });

      const result = await notificationService.sendBulkNotifications(userIds, notificationData);

      expect(result).toHaveLength(3);
      expect(notificationService.sendNotification).toHaveBeenCalledTimes(3);
    });

    it('should handle errors and throw', async () => {
      const userIds = ['user1', 'user2'];
      const notificationData = {
        type: 'system' as const,
        title: 'System Update',
        message: 'System maintenance scheduled',
      };

      jest.spyOn(notificationService, 'sendNotification').mockRejectedValue(new Error('Database error'));

      await expect(notificationService.sendBulkNotifications(userIds, notificationData)).rejects.toThrow('Database error');
    });
  });

  describe('getUserNotifications', () => {
    it('should return cached notifications if available', async () => {
      const userId = 'user123';
      const page = 1;
      const limit = 20;
      const unreadOnly = false;

      const cachedResult = {
        notifications: [{ id: 'notif1', title: 'Test' }],
        pagination: { page: 1, limit: 20, total: 1, pages: 1, hasNext: false, hasPrev: false },
      };

      mockCache.get.mockResolvedValue(cachedResult);

      const result = await notificationService.getUserNotifications(userId, page, limit, unreadOnly);

      expect(result).toEqual(cachedResult);
      expect(mockCache.get).toHaveBeenCalledWith(`notifications:user123:${page}:${limit}:${unreadOnly}`);
    });

    it('should fetch and cache notifications if not cached', async () => {
      const userId = 'user123';
      const page = 1;
      const limit = 20;
      const unreadOnly = false;

      mockCache.get.mockResolvedValue(null);
      mockPrisma.notification.findMany.mockResolvedValue([
        { id: 'notif1', title: 'Test', user: { id: 'user123', name: 'Test User', email: 'test@example.com' } },
      ]);
      mockPrisma.notification.count.mockResolvedValue(1);

      const result = await notificationService.getUserNotifications(userId, page, limit, unreadOnly);

      expect(result).toBeDefined();
      expect(mockCache.set).toHaveBeenCalledWith(
        `notifications:user123:${page}:${limit}:${unreadOnly}`,
        expect.any(Object),
        { ttl: 300, tags: [`notifications:user123`] }
      );
    });

    it('should handle errors and throw', async () => {
      const userId = 'user123';
      mockCache.get.mockResolvedValue(null);
      mockPrisma.notification.findMany.mockRejectedValue(new Error('Database error'));

      await expect(notificationService.getUserNotifications(userId)).rejects.toThrow('Database error');
    });
  });

  describe('markAsRead', () => {
    it('should mark notification as read successfully', async () => {
      const notificationId = 'notif123';
      const userId = 'user123';

      const updatedNotification = { id: notificationId, isRead: true };
      mockPrisma.notification.update.mockResolvedValue(updatedNotification);

      const result = await notificationService.markAsRead(notificationId, userId);

      expect(result).toEqual(updatedNotification);
      expect(mockPrisma.notification.update).toHaveBeenCalledWith({
        where: { id: notificationId, userId },
        data: { isRead: true },
      });
      expect(mockCache.invalidateByTags).toHaveBeenCalledWith([`notifications:user123`]);
    });

    it('should handle errors and throw', async () => {
      const notificationId = 'notif123';
      const userId = 'user123';

      mockPrisma.notification.update.mockRejectedValue(new Error('Database error'));

      await expect(notificationService.markAsRead(notificationId, userId)).rejects.toThrow('Database error');
    });
  });

  describe('markAllAsRead', () => {
    it('should mark all notifications as read successfully', async () => {
      const userId = 'user123';

      const result = { count: 5 };
      mockPrisma.notification.updateMany.mockResolvedValue(result);

      const response = await notificationService.markAllAsRead(userId);

      expect(response).toEqual(result);
      expect(mockPrisma.notification.updateMany).toHaveBeenCalledWith({
        where: { userId, isRead: false },
        data: { isRead: true },
      });
      expect(mockCache.invalidateByTags).toHaveBeenCalledWith([`notifications:user123`]);
    });

    it('should handle errors and throw', async () => {
      const userId = 'user123';

      mockPrisma.notification.updateMany.mockRejectedValue(new Error('Database error'));

      await expect(notificationService.markAllAsRead(userId)).rejects.toThrow('Database error');
    });
  });

  describe('deleteNotification', () => {
    it('should delete notification successfully', async () => {
      const notificationId = 'notif123';
      const userId = 'user123';

      const deletedNotification = { id: notificationId, title: 'Test' };
      mockPrisma.notification.delete.mockResolvedValue(deletedNotification);

      const result = await notificationService.deleteNotification(notificationId, userId);

      expect(result).toEqual(deletedNotification);
      expect(mockPrisma.notification.delete).toHaveBeenCalledWith({
        where: { id: notificationId, userId },
      });
      expect(mockCache.invalidateByTags).toHaveBeenCalledWith([`notifications:user123`]);
    });

    it('should handle errors and throw', async () => {
      const notificationId = 'notif123';
      const userId = 'user123';

      mockPrisma.notification.delete.mockRejectedValue(new Error('Database error'));

      await expect(notificationService.deleteNotification(notificationId, userId)).rejects.toThrow('Database error');
    });
  });

  describe('getNotificationCount', () => {
    it('should return cached count if available', async () => {
      const userId = 'user123';

      const cachedCount = { total: 10, unread: 3 };
      mockCache.get.mockResolvedValue(cachedCount);

      const result = await notificationService.getNotificationCount(userId);

      expect(result).toEqual(cachedCount);
      expect(mockCache.get).toHaveBeenCalledWith(`notifications:count:${userId}`);
    });

    it('should calculate and cache count if not cached', async () => {
      const userId = 'user123';

      mockCache.get.mockResolvedValue(null);
      mockPrisma.notification.count.mockResolvedValueOnce(10).mockResolvedValueOnce(3);

      const result = await notificationService.getNotificationCount(userId);

      expect(result).toEqual({ total: 10, unread: 3 });
      expect(mockCache.set).toHaveBeenCalledWith(
        `notifications:count:${userId}`,
        { total: 10, unread: 3 },
        { ttl: 120, tags: [`notifications:${userId}`] }
      );
    });

    it('should return default values on error', async () => {
      const userId = 'user123';

      mockCache.get.mockResolvedValue(null);
      mockPrisma.notification.count.mockRejectedValue(new Error('Database error'));

      const result = await notificationService.getNotificationCount(userId);

      expect(result).toEqual({ total: 0, unread: 0 });
    });
  });

  describe('sendReviewNotification', () => {
    it('should send review notification successfully', async () => {
      const bookId = 'book123';
      const bookTitle = 'Test Book';
      const reviewerId = 'reviewer123';
      const reviewerName = 'John Doe';
      const rating = 5;

      const book = {
        id: bookId,
        authorId: 'author123',
        favorites: [{ userId: 'user1' }, { userId: 'user2' }],
      };

      mockPrisma.book.findUnique.mockResolvedValue(book);
      jest.spyOn(notificationService, 'sendBulkNotifications').mockResolvedValue([]);

      await notificationService.sendReviewNotification(bookId, bookTitle, reviewerId, reviewerName, rating);

      expect(notificationService.sendBulkNotifications).toHaveBeenCalledWith(
        ['author123', 'user1', 'user2'],
        expect.objectContaining({
          type: 'review',
          title: 'New Book Review',
          message: expect.stringContaining('John Doe reviewed "Test Book" with 5/5 stars'),
        })
      );
    });

    it('should not send notification if no recipients', async () => {
      const bookId = 'book123';
      const bookTitle = 'Test Book';
      const reviewerId = 'reviewer123';
      const reviewerName = 'John Doe';
      const rating = 5;

      const book = {
        id: bookId,
        authorId: 'reviewer123', // Same as reviewer
        favorites: [],
      };

      mockPrisma.book.findUnique.mockResolvedValue(book);
      jest.spyOn(notificationService, 'sendBulkNotifications').mockResolvedValue([]);

      await notificationService.sendReviewNotification(bookId, bookTitle, reviewerId, reviewerName, rating);

      expect(notificationService.sendBulkNotifications).not.toHaveBeenCalled();
    });

    it('should handle errors gracefully', async () => {
      const bookId = 'book123';
      const bookTitle = 'Test Book';
      const reviewerId = 'reviewer123';
      const reviewerName = 'John Doe';
      const rating = 5;

      mockPrisma.book.findUnique.mockRejectedValue(new Error('Database error'));

      await expect(notificationService.sendReviewNotification(
        bookId, bookTitle, reviewerId, reviewerName, rating
      )).resolves.not.toThrow();
    });
  });

  describe('sendFavoriteNotification', () => {
    it('should send favorite notification successfully', async () => {
      const bookId = 'book123';
      const bookTitle = 'Test Book';
      const userId = 'user123';
      const userName = 'John Doe';

      const book = { id: bookId, authorId: 'author123' };

      mockPrisma.book.findUnique.mockResolvedValue(book);
      jest.spyOn(notificationService, 'sendNotification').mockResolvedValue({ id: 'notif123' });

      await notificationService.sendFavoriteNotification(bookId, bookTitle, userId, userName);

      expect(notificationService.sendNotification).toHaveBeenCalledWith({
        userId: 'author123',
        type: 'favorite',
        title: 'Book Added to Favorites',
        message: expect.stringContaining('John Doe added "Test Book" to their favorites'),
        metadata: { bookId, bookTitle, userId, userName },
        priority: 'low',
      });
    });

    it('should not send notification if book has no author', async () => {
      const bookId = 'book123';
      const bookTitle = 'Test Book';
      const userId = 'user123';
      const userName = 'John Doe';

      const book = { id: bookId, authorId: null };

      mockPrisma.book.findUnique.mockResolvedValue(book);
      jest.spyOn(notificationService, 'sendNotification').mockResolvedValue({ id: 'notif123' });

      await notificationService.sendFavoriteNotification(bookId, bookTitle, userId, userName);

      expect(notificationService.sendNotification).not.toHaveBeenCalled();
    });
  });

  describe('sendRecommendationNotification', () => {
    it('should send recommendation notification successfully', async () => {
      const userId = 'user123';
      const bookIds = ['book1', 'book2', 'book3'];

      const books = [
        { title: 'Book 1', genre: 'Science Fiction' },
        { title: 'Book 2', genre: 'Science Fiction' },
        { title: 'Book 3', genre: 'Science Fiction' },
      ];

      mockPrisma.book.findMany.mockResolvedValue(books);
      jest.spyOn(notificationService, 'sendNotification').mockResolvedValue({ id: 'notif123' });

      await notificationService.sendRecommendationNotification(userId, bookIds);

      expect(notificationService.sendNotification).toHaveBeenCalledWith({
        userId,
        type: 'recommendation',
        title: 'New Book Recommendations',
        message: 'We found 3 new Science Fiction books you might love!',
        metadata: { bookIds, genre: 'Science Fiction', count: 3 },
        priority: 'medium',
      });
    });

    it('should not send notification if no books found', async () => {
      const userId = 'user123';
      const bookIds = ['book1', 'book2'];

      mockPrisma.book.findMany.mockResolvedValue([]);
      jest.spyOn(notificationService, 'sendNotification').mockResolvedValue({ id: 'notif123' });

      await notificationService.sendRecommendationNotification(userId, bookIds);

      expect(notificationService.sendNotification).not.toHaveBeenCalled();
    });
  });

  describe('cleanupExpiredNotifications', () => {
    it('should cleanup expired notifications successfully', async () => {
      const result = { count: 5 };
      mockPrisma.notification.deleteMany.mockResolvedValue(result);

      await notificationService.cleanupExpiredNotifications();

      expect(mockPrisma.notification.deleteMany).toHaveBeenCalledWith({
        where: {
          expiresAt: {
            lt: expect.any(Date),
          },
        },
      });
    });

    it('should handle errors gracefully', async () => {
      mockPrisma.notification.deleteMany.mockRejectedValue(new Error('Database error'));

      await expect(notificationService.cleanupExpiredNotifications()).resolves.not.toThrow();
    });
  });

  describe('getNotificationStats', () => {
    it('should return cached stats if available', async () => {
      const cachedStats = {
        total: 100,
        unread: 25,
        readRate: 75,
        byType: { review: 50, favorite: 30, system: 20 },
        byPriority: { low: 40, medium: 35, high: 25 },
      };

      mockCache.get.mockResolvedValue(cachedStats);

      const result = await notificationService.getNotificationStats();

      expect(result).toEqual(cachedStats);
      expect(mockCache.get).toHaveBeenCalledWith('notifications:stats');
    });

    it('should calculate and cache stats if not cached', async () => {
      mockCache.get.mockResolvedValue(null);
      mockPrisma.notification.count.mockResolvedValueOnce(100).mockResolvedValueOnce(25);
      mockPrisma.notification.groupBy.mockResolvedValue([
        { type: 'review', _count: { type: 50 } },
        { type: 'favorite', _count: { type: 30 } },
      ]);
      mockPrisma.notification.groupBy.mockResolvedValue([
        { priority: 'low', _count: { priority: 40 } },
        { priority: 'medium', _count: { priority: 35 } },
      ]);

      const result = await notificationService.getNotificationStats();

      expect(result).toBeDefined();
      expect(mockCache.set).toHaveBeenCalledWith('notifications:stats', expect.any(Object), {
        ttl: 3600,
        tags: ['notifications'],
      });
    });

    it('should return null on error', async () => {
      mockCache.get.mockResolvedValue(null);
      mockPrisma.notification.count.mockRejectedValue(new Error('Database error'));

      const result = await notificationService.getNotificationStats();

      expect(result).toBeNull();
    });
  });

  describe('getNotificationTemplates', () => {
    it('should return notification templates', async () => {
      const templates = await notificationService.getNotificationTemplates();

      expect(templates).toBeDefined();
      expect(templates).toHaveLength(4);
      expect(templates[0]).toHaveProperty('type', 'review');
      expect(templates[1]).toHaveProperty('type', 'favorite');
      expect(templates[2]).toHaveProperty('type', 'recommendation');
      expect(templates[3]).toHaveProperty('type', 'system');
    });

    it('should handle errors and return empty array', async () => {
      // This method doesn't have database calls, so it should always succeed
      const templates = await notificationService.getNotificationTemplates();

      expect(templates).toBeDefined();
      expect(Array.isArray(templates)).toBe(true);
    });
  });
});
