import { config } from 'dotenv';
import { PrismaClient } from '@prisma/client';

// Load test environment variables
config({ path: '.env.test' });

// Global test setup
beforeAll(async () => {
  // Set test environment
  process.env.NODE_ENV = 'test';
  
  // Initialize test database connection
  const prisma = new PrismaClient({
    datasources: {
      db: {
        url: process.env.DATABASE_URL || 'postgresql://postgres:password@localhost:5432/book_review_test',
      },
    },
  });
  
  // Store prisma instance globally for tests
  (global as any).prisma = prisma;
  
  // Clean up test database
  await cleanupTestDatabase();
});

// Global test teardown
afterAll(async () => {
  // Clean up test database
  await cleanupTestDatabase();
  
  // Close database connection
  if ((global as any).prisma) {
    await (global as any).prisma.$disconnect();
  }
  
  // Clean up any remaining handles
  await new Promise(resolve => setTimeout(resolve, 500));
});

// Clean up test database
async function cleanupTestDatabase() {
  try {
    const prisma = (global as any).prisma;
    if (prisma) {
      // Delete all data in reverse order of dependencies
      await prisma.reviewHelpfulVote.deleteMany();
      await prisma.review.deleteMany();
      await prisma.favorite.deleteMany();
      await prisma.book.deleteMany();
      await prisma.user.deleteMany();
    }
  } catch (error) {
    console.error('Error cleaning up test database:', error);
  }
}

// Mock Redis for tests
jest.mock('../config/redis', () => ({
  redisManager: {
    connect: jest.fn(),
    disconnect: jest.fn(),
    healthCheck: jest.fn().mockResolvedValue(true),
    get: jest.fn(),
    set: jest.fn(),
    del: jest.fn(),
    exists: jest.fn(),
    expire: jest.fn(),
    setSession: jest.fn(),
    getSession: jest.fn(),
    deleteSession: jest.fn(),
    incrementRateLimit: jest.fn(),
    getRateLimit: jest.fn(),
  },
  redis: {
    ping: jest.fn().mockResolvedValue('PONG'),
  },
}));

// Mock logger for tests
jest.mock('../config/logger', () => ({
  logger: {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    debug: jest.fn(),
    http: jest.fn(),
  },
  stream: {
    write: jest.fn(),
  },
}));

// Mock OpenAI for tests
jest.mock('openai', () => ({
  OpenAI: jest.fn().mockImplementation(() => ({
    chat: {
      completions: {
        create: jest.fn().mockResolvedValue({
          choices: [
            {
              message: {
                content: 'Mock AI response for testing',
              },
            },
          ],
        }),
      },
    },
  })),
}));

// Mock AWS SDK for tests
jest.mock('aws-sdk', () => ({
  S3: jest.fn().mockImplementation(() => ({
    upload: jest.fn().mockReturnValue({
      promise: jest.fn().mockResolvedValue({ Location: 'https://mock-s3-url.com/file.jpg' }),
    }),
    deleteObject: jest.fn().mockReturnValue({
      promise: jest.fn().mockResolvedValue({}),
    }),
  })),
}));

// Mock bcrypt for tests
jest.mock('bcryptjs', () => ({
  hash: jest.fn().mockResolvedValue('hashedPassword123'),
  compare: jest.fn().mockResolvedValue(true),
  genSalt: jest.fn().mockResolvedValue('salt123'),
}));

// Mock JWT for tests
jest.mock('jsonwebtoken', () => ({
  sign: jest.fn().mockReturnValue('mock.jwt.token'),
  verify: jest.fn().mockReturnValue({
    id: 'test-user-id',
    email: 'test@example.com',
    username: 'testuser',
    role: 'user',
    permissions: ['read:books'],
  }),
  decode: jest.fn().mockReturnValue({
    id: 'test-user-id',
    email: 'test@example.com',
    username: 'testuser',
    role: 'user',
    permissions: ['read:books'],
    exp: Date.now() / 1000 + 3600, // 1 hour from now
  }),
}));

// Mock multer for tests
jest.mock('multer', () => {
  return jest.fn().mockReturnValue({
    single: jest.fn().mockReturnValue((req: any, res: any, next: any) => {
      req.file = {
        fieldname: 'file',
        originalname: 'test.jpg',
        encoding: '7bit',
        mimetype: 'image/jpeg',
        size: 1024,
        destination: '/tmp',
        filename: 'test-123.jpg',
        path: '/tmp/test-123.jpg',
        buffer: Buffer.from('test image data'),
      };
      next();
    }),
    array: jest.fn().mockReturnValue((req: any, res: any, next: any) => {
      req.files = [];
      next();
    }),
  });
});

// Mock rate limiting for tests
jest.mock('express-rate-limit', () => {
  return jest.fn().mockReturnValue((req: any, res: any, next: any) => {
    next();
  });
});

// Mock compression for tests
jest.mock('compression', () => {
  return jest.fn().mockReturnValue((req: any, res: any, next: any) => {
    next();
  });
});

// Mock morgan for tests
jest.mock('morgan', () => {
  return jest.fn().mockReturnValue((req: any, res: any, next: any) => {
    next();
  });
});

// Mock helmet for tests
jest.mock('helmet', () => {
  return jest.fn().mockReturnValue((req: any, res: any, next: any) => {
    next();
  });
});

// Mock CORS for tests
jest.mock('cors', () => {
  return jest.fn().mockReturnValue((req: any, res: any, next: any) => {
    next();
  });
});

// Global test utilities
(global as any).createTestUser = async (userData = {}) => {
  const prisma = (global as any).prisma;
  return await prisma.user.create({
    data: {
      email: 'test@example.com',
      passwordHash: 'hashedPassword123',
      username: 'testuser',
      name: 'Test User',
      bio: 'Test user for testing',
      ...userData,
    },
  });
};

(global as any).createTestBook = async (bookData = {}) => {
  const prisma = (global as any).prisma;
  return await prisma.book.create({
    data: {
      title: 'Test Book',
      author: 'Test Author',
      description: 'A test book for testing purposes',
      category: 'FICTION',
      publishedYear: 2023,
      ...bookData,
    },
  });
};

(global as any).createTestReview = async (reviewData = {}) => {
  const prisma = (global as any).prisma;
  
  // Create test user and book if not provided
  const user = reviewData.userId ? undefined : await (global as any).createTestUser();
  const book = reviewData.bookId ? undefined : await (global as any).createTestBook();
  
  return await prisma.review.create({
    data: {
      rating: 4,
      title: 'Test Review',
      content: 'This is a test review for testing purposes',
      isPublic: true,
      userId: reviewData.userId || user.id,
      bookId: reviewData.bookId || book.id,
      ...reviewData,
    },
  });
};

// Mock request and response objects for testing
(global as any).createMockRequest = (data = {}) => ({
  body: {},
  query: {},
  params: {},
  headers: {},
  method: 'GET',
  url: '/test',
  path: '/test',
  ip: '127.0.0.1',
  get: jest.fn(),
  ...data,
});

(global as any).createMockResponse = () => {
  const res: any = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  res.send = jest.fn().mockReturnValue(res);
  res.set = jest.fn().mockReturnValue(res);
  res.removeHeader = jest.fn().mockReturnValue(res);
  res.on = jest.fn().mockReturnValue(res);
  return res;
};

(global as any).createMockNext = () => jest.fn();

// Test environment variables
process.env.JWT_SECRET = 'test-jwt-secret';
process.env.DATABASE_URL = 'postgresql://postgres:password@localhost:5432/book_review_test';
process.env.REDIS_HOST = 'localhost';
process.env.REDIS_PORT = '6379';
process.env.NODE_ENV = 'test';
