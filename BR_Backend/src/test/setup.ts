import { PrismaClient } from '@prisma/client';
import { config } from 'dotenv';

// Load environment variables for testing
config({ path: '.env' });

// Global test setup
beforeAll(async () => {
  // Setup test database connection
  process.env['NODE_ENV'] = 'test';
  process.env['DATABASE_URL'] = process.env['DATABASE_URL'] || 'postgresql://opachoriya@localhost:5432/book_review_dev';
  
  // Initialize test database
  const prisma = new PrismaClient({
    datasources: {
      db: {
        url: process.env['DATABASE_URL'],
      },
    },
  });

  try {
    await prisma.$connect();
    console.log('Test database connected');
    
    // Clean up any existing test data
    await prisma.review.deleteMany({});
    await prisma.favorite.deleteMany({});
    await prisma.book.deleteMany({});
    await prisma.user.deleteMany({});
    console.log('Initial test data cleanup completed');
  } catch (error) {
    console.error('Failed to connect to test database:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
});

// Global test teardown
afterAll(async () => {
  // Cleanup test resources
  console.log('Tests completed, cleaning up...');
});

// Global test utilities
(global as any).testUtils = {
  // Generate test user data
  generateTestUser: () => ({
    email: `test-${Date.now()}@example.com`,
    password: 'TestPass123',
    name: 'Test User',
  }),

  // Generate test book data
  generateTestBook: () => ({
    title: `Test Book ${Date.now()}`,
    author: 'Test Author',
    description: 'A test book for testing purposes',
    coverImageUrl: 'https://example.com/test-cover.jpg',
    genres: ['fiction', 'test'],
    publishedYear: 2024,
  }),

  // Generate test review data
  generateTestReview: (bookId: string) => ({
    bookId,
    text: 'This is a test review for testing purposes.',
    rating: 4,
  }),

  // Clean up test data
  cleanupTestData: async (prisma: PrismaClient) => {
    try {
      await prisma.review.deleteMany({});
      await prisma.favorite.deleteMany({});
      await prisma.book.deleteMany({});
      await prisma.user.deleteMany({});
      console.log('Test data cleaned up');
    } catch (error) {
      console.error('Error cleaning up test data:', error);
    }
  },
};

// Extend global types
declare global {
  namespace NodeJS {
    interface Global {
      testUtils: {
        generateTestUser: () => any;
        generateTestBook: () => any;
        generateTestReview: (bookId: string) => any;
        cleanupTestData: (prisma: PrismaClient) => Promise<void>;
      };
    }
  }
}
