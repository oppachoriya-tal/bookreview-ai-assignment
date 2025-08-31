import { Request, Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import { redisManager } from '../../config/redis';
import { logger } from '../../config/logger';

// Test database client
export const testPrisma = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DATABASE_URL || 'postgresql://test_user:test_password@localhost:5433/book_review_test'
    }
  },
  log: ['error']
});

// Mock request object
export const createMockRequest = (overrides: Partial<Request> = {}): Partial<Request> => ({
  body: {},
  query: {},
  params: {},
  headers: {},
  method: 'GET',
  url: '/test',
  originalUrl: '/test',
  path: '/test',
  ip: '127.0.0.1',
  user: undefined,
  ...overrides
});

// Mock response object
export const createMockResponse = (): Partial<Response> => {
  const res: Partial<Response> = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  res.send = jest.fn().mockReturnValue(res);
  res.end = jest.fn().mockReturnValue(res);
  res.setHeader = jest.fn().mockReturnValue(res);
  res.getHeader = jest.fn().mockReturnValue(undefined);
  res.clearCookie = jest.fn().mockReturnValue(res);
  res.cookie = jest.fn().mockReturnValue(res);
  res.redirect = jest.fn().mockReturnValue(res);
  res.render = jest.fn().mockReturnValue(res);
  res.download = jest.fn().mockReturnValue(res);
  res.sendFile = jest.fn().mockReturnValue(res);
  res.sendStatus = jest.fn().mockReturnValue(res);
  res.type = jest.fn().mockReturnValue(res);
  res.format = jest.fn().mockReturnValue(res);
  res.attachment = jest.fn().mockReturnValue(res);
  res.app = {} as any;
  res.locals = {};
  res.statusCode = 200;
  return res;
};

// Mock next function
export const createMockNext = (): jest.MockedFunction<NextFunction> => {
  return jest.fn();
};

// Test user data
export const testUsers = {
  admin: {
    id: 'admin-user-id',
    email: 'admin@test.com',
    username: 'admin',
    role: 'ADMIN',
    isVerified: true,
    isActive: true
  },
  user: {
    id: 'regular-user-id',
    email: 'user@test.com',
    username: 'user',
    role: 'USER',
    isVerified: true,
    isActive: true
  },
  moderator: {
    id: 'moderator-user-id',
    email: 'moderator@test.com',
    username: 'moderator',
    role: 'MODERATOR',
    isVerified: true,
    isActive: true
  }
};

// Test book data
export const testBooks = {
  fiction: {
    id: 'fiction-book-id',
    title: 'Test Fiction Book',
    author: 'Test Author',
    isbn: '1234567890123',
    description: 'A test fiction book',
    category: 'FICTION',
    publishedYear: 2023,
    pageCount: 300,
    language: 'English',
    publisher: 'Test Publisher'
  },
  nonFiction: {
    id: 'nonfiction-book-id',
    title: 'Test Non-Fiction Book',
    author: 'Test Author 2',
    isbn: '1234567890124',
    description: 'A test non-fiction book',
    category: 'NON_FICTION',
    publishedYear: 2022,
    pageCount: 250,
    language: 'English',
    publisher: 'Test Publisher 2'
  }
};

// Test review data
export const testReviews = {
  positive: {
    id: 'positive-review-id',
    rating: 5,
    title: 'Great Book!',
    content: 'This is an excellent book that I highly recommend.',
    isPublic: true,
    helpfulCount: 10
  },
  negative: {
    id: 'negative-review-id',
    rating: 2,
    title: 'Disappointing',
    content: 'This book did not meet my expectations.',
    isPublic: true,
    helpfulCount: 2
  }
};

// Test comment data
export const testComments = {
  positive: {
    id: 'positive-comment-id',
    content: 'Great review! I agree with your points.',
    isPublic: true
  },
  negative: {
    id: 'negative-comment-id',
    content: 'I disagree with your review.',
    isPublic: true
  }
};

// Database utilities
export const databaseUtils = {
  // Clean up test database
  async cleanup(): Promise<void> {
    try {
      // Delete in reverse order to avoid foreign key constraints
      await testPrisma.comment.deleteMany();
      await testPrisma.review.deleteMany();
      await testPrisma.book.deleteMany();
      await testPrisma.user.deleteMany();
      
      logger.info('Test database cleaned up');
    } catch (error) {
      logger.error('Error cleaning up test database:', error);
    }
  },

  // Seed test data
  async seed(): Promise<void> {
    try {
      // Create test users
      const adminUser = await testPrisma.user.create({
        data: testUsers.admin
      });
      
      const regularUser = await testPrisma.user.create({
        data: testUsers.user
      });
      
      const moderatorUser = await testPrisma.user.create({
        data: testUsers.moderator
      });

      // Create test books
      const fictionBook = await testPrisma.book.create({
        data: testBooks.fiction
      });
      
      const nonFictionBook = await testPrisma.book.create({
        data: testBooks.nonFiction
      });

      // Create test reviews
      const positiveReview = await testPrisma.review.create({
        data: {
          ...testReviews.positive,
          userId: regularUser.id,
          bookId: fictionBook.id
        }
      });
      
      const negativeReview = await testPrisma.review.create({
        data: {
          ...testReviews.negative,
          userId: regularUser.id,
          bookId: nonFictionBook.id
        }
      });

      // Create test comments
      await testPrisma.comment.create({
        data: {
          ...testComments.positive,
          userId: adminUser.id,
          reviewId: positiveReview.id
        }
      });
      
      await testPrisma.comment.create({
        data: {
          ...testComments.negative,
          userId: moderatorUser.id,
          reviewId: negativeReview.id
        }
      });

      logger.info('Test data seeded successfully');
    } catch (error) {
      logger.error('Error seeding test data:', error);
      throw error;
    }
  },

  // Get test data by ID
  async getTestData(): Promise<{
    users: any[];
    books: any[];
    reviews: any[];
    comments: any[];
  }> {
    const users = await testPrisma.user.findMany();
    const books = await testPrisma.book.findMany();
    const reviews = await testPrisma.review.findMany();
    const comments = await testPrisma.comment.findMany();

    return { users, books, reviews, comments };
  }
};

// Redis utilities
export const redisUtils = {
  // Clean up test Redis data
  async cleanup(): Promise<void> {
    try {
      await redisManager.flushAll();
      logger.info('Test Redis data cleaned up');
    } catch (error) {
      logger.error('Error cleaning up test Redis data:', error);
    }
  },

  // Seed test Redis data
  async seed(): Promise<void> {
    try {
      await redisManager.set('test:user:session', JSON.stringify(testUsers.user));
      await redisManager.set('test:book:cache', JSON.stringify(testBooks.fiction));
      await redisManager.set('test:rate:limit:127.0.0.1', '5');
      
      logger.info('Test Redis data seeded successfully');
    } catch (error) {
      logger.error('Error seeding test Redis data:', error);
      throw error;
    }
  }
};

// JWT utilities
export const jwtUtils = {
  // Generate test JWT token
  generateToken(payload: any, secret: string = 'test-secret'): string {
    const jwt = require('jsonwebtoken');
    return jwt.sign(payload, secret, { expiresIn: '1h' });
  },

  // Verify test JWT token
  verifyToken(token: string, secret: string = 'test-secret'): any {
    const jwt = require('jsonwebtoken');
    try {
      return jwt.verify(token, secret);
    } catch (error) {
      return null;
    }
  }
};

// Validation utilities
export const validationUtils = {
  // Test valid data
  validUserData: {
    email: 'test@example.com',
    username: 'testuser',
    password: 'TestPassword123!',
    firstName: 'Test',
    lastName: 'User'
  },

  // Test invalid data
  invalidUserData: {
    email: 'invalid-email',
    username: '',
    password: 'weak',
    firstName: 'A'.repeat(101), // Too long
    lastName: 'B'.repeat(101)   // Too long
  },

  // Test valid book data
  validBookData: {
    title: 'Test Book',
    author: 'Test Author',
    isbn: '1234567890123',
    description: 'A test book description',
    category: 'FICTION',
    publishedYear: 2023,
    pageCount: 300,
    language: 'English',
    publisher: 'Test Publisher'
  },

  // Test invalid book data
  invalidBookData: {
    title: '',
    author: '',
    isbn: 'invalid-isbn',
    description: '',
    category: 'INVALID_CATEGORY',
    publishedYear: 1800, // Too old
    pageCount: -1,       // Negative
    language: '',
    publisher: ''
  }
};

// HTTP utilities
export const httpUtils = {
  // Create HTTP headers
  createHeaders(overrides: Record<string, string> = {}): Record<string, string> {
    return {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'User-Agent': 'Jest-Test-Suite',
      ...overrides
    };
  },

  // Create authenticated headers
  createAuthHeaders(token: string, overrides: Record<string, string> = {}): Record<string, string> {
    return this.createHeaders({
      'Authorization': `Bearer ${token}`,
      ...overrides
    });
  },

  // Parse response body
  parseResponseBody(res: any): any {
    try {
      return JSON.parse(res.send.mock.calls[0][0]);
    } catch {
      try {
        return JSON.parse(res.json.mock.calls[0][0]);
      } catch {
        return res.send.mock.calls[0][0] || res.json.mock.calls[0][0];
      }
    }
  }
};

// Test environment utilities
export const testEnvUtils = {
  // Set test environment variables
  setTestEnv(): void {
    process.env.NODE_ENV = 'test';
    process.env.CI = 'true';
    process.env.DATABASE_URL = 'postgresql://test_user:test_password@localhost:5433/book_review_test';
    process.env.REDIS_HOST = 'localhost';
    process.env.REDIS_PORT = '6380';
    process.env.REDIS_PASSWORD = 'test_redis_password';
    process.env.JWT_SECRET = 'test-jwt-secret';
    process.env.SESSION_SECRET = 'test-session-secret';
  },

  // Reset environment variables
  resetEnv(): void {
    delete process.env.NODE_ENV;
    delete process.env.CI;
    delete process.env.DATABASE_URL;
    delete process.env.REDIS_HOST;
    delete process.env.REDIS_PORT;
    delete process.env.REDIS_PASSWORD;
    delete process.env.JWT_SECRET;
    delete process.env.SESSION_SECRET;
  }
};

// Export all utilities
export default {
  testPrisma,
  createMockRequest,
  createMockResponse,
  createMockNext,
  testUsers,
  testBooks,
  testReviews,
  testComments,
  databaseUtils,
  redisUtils,
  jwtUtils,
  validationUtils,
  httpUtils,
  testEnvUtils
};
