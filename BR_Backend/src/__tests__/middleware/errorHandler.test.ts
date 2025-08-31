import { Request, Response, NextFunction } from 'express';
import {
  errorHandler,
  notFoundHandler,
  asyncHandler,
  gracefulShutdown,
  AppError,
  ValidationError,
  AuthenticationError,
  AuthorizationError,
  NotFoundError,
  ConflictError,
  RateLimitError,
} from '../../middleware/errorHandler';

describe('Error Handler Middleware', () => {
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let mockNext: NextFunction;

  beforeEach(() => {
    mockRequest = {
      path: '/test',
      method: 'GET',
      ip: '127.0.0.1',
      get: jest.fn().mockReturnValue('test-user-agent'),
    };
    mockResponse = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };
    mockNext = jest.fn();
  });

  describe('Custom Error Classes', () => {
    test('should create AppError with correct properties', () => {
      const error = new AppError('Test error', 400);
      
      expect(error.message).toBe('Test error');
      expect(error.statusCode).toBe(400);
      expect(error.isOperational).toBe(true);
      expect(error).toBeInstanceOf(Error);
    });

    test('should create ValidationError with 400 status', () => {
      const error = new ValidationError('Validation failed');
      
      expect(error.message).toBe('Validation failed');
      expect(error.statusCode).toBe(400);
      expect(error.isOperational).toBe(true);
    });

    test('should create AuthenticationError with 401 status', () => {
      const error = new AuthenticationError('Auth failed');
      
      expect(error.message).toBe('Auth failed');
      expect(error.statusCode).toBe(401);
      expect(error.isOperational).toBe(true);
    });

    test('should create AuthorizationError with 403 status', () => {
      const error = new AuthorizationError('Access denied');
      
      expect(error.message).toBe('Access denied');
      expect(error.statusCode).toBe(403);
      expect(error.isOperational).toBe(true);
    });

    test('should create NotFoundError with 404 status', () => {
      const error = new NotFoundError('Not found');
      
      expect(error.message).toBe('Not found');
      expect(error.statusCode).toBe(404);
      expect(error.isOperational).toBe(true);
    });

    test('should create ConflictError with 409 status', () => {
      const error = new ConflictError('Conflict occurred');
      
      expect(error.message).toBe('Conflict occurred');
      expect(error.statusCode).toBe(409);
      expect(error.isOperational).toBe(true);
    });

    test('should create RateLimitError with 429 status', () => {
      const error = new RateLimitError('Too many requests');
      
      expect(error.message).toBe('Too many requests');
      expect(error.statusCode).toBe(429);
      expect(error.isOperational).toBe(true);
    });
  });

  describe('errorHandler', () => {
    test('should handle AppError correctly', () => {
      const error = new AppError('Custom error', 400);
      
      errorHandler(error, mockRequest as Request, mockResponse as Response, mockNext);
      
      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: false,
        error: {
          message: 'Custom error',
          statusCode: 400,
          timestamp: expect.any(String),
          path: '/test',
          method: 'GET',
        },
      });
    });

    test('should handle Prisma errors correctly', () => {
      const prismaError = new Error('Database error');
      prismaError.name = 'PrismaClientKnownRequestError';
      (prismaError as any).code = 'P2002';
      
      errorHandler(prismaError, mockRequest as Request, mockResponse as Response, mockNext);
      
      expect(mockResponse.status).toHaveBeenCalledWith(409);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: false,
        error: {
          message: 'Resource already exists',
          statusCode: 409,
          timestamp: expect.any(String),
          path: '/test',
          method: 'GET',
        },
      });
    });

    test('should handle JWT errors correctly', () => {
      const jwtError = new Error('JWT error');
      jwtError.name = 'JsonWebTokenError';
      
      errorHandler(jwtError, mockRequest as Request, mockResponse as Response, mockNext);
      
      expect(mockResponse.status).toHaveBeenCalledWith(401);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: false,
        error: {
          message: 'Invalid token',
          statusCode: 401,
          timestamp: expect.any(String),
          path: '/test',
          method: 'GET',
        },
      });
    });

    test('should handle validation errors correctly', () => {
      const validationError = new Error('Validation error');
      validationError.name = 'ValidationError';
      
      errorHandler(validationError, mockRequest as Request, mockResponse as Response, mockNext);
      
      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: false,
        error: {
          message: 'Validation error',
          statusCode: 400,
          timestamp: expect.any(String),
          path: '/test',
          method: 'GET',
        },
      });
    });

    test('should handle unknown errors with 500 status', () => {
      const unknownError = new Error('Unknown error');
      
      errorHandler(unknownError, mockRequest as Request, mockResponse as Response, mockNext);
      
      expect(mockResponse.status).toHaveBeenCalledWith(500);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: false,
        error: {
          message: 'Internal Server Error',
          statusCode: 500,
          timestamp: expect.any(String),
          path: '/test',
          method: 'GET',
        },
      });
    });

    test('should include stack trace in development environment', () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'development';
      
      const error = new Error('Test error');
      error.stack = 'Error: Test error\n    at test.js:1:1';
      
      errorHandler(error, mockRequest as Request, mockResponse as Response, mockNext);
      
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            stack: 'Error: Test error\n    at test.js:1:1',
            details: 'Test error',
          }),
        })
      );
      
      // Restore environment
      process.env.NODE_ENV = originalEnv;
    });
  });

  describe('notFoundHandler', () => {
    test('should return 404 error response', () => {
      notFoundHandler(mockRequest as Request, mockResponse as Response);
      
      expect(mockResponse.status).toHaveBeenCalledWith(404);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: false,
        error: {
          message: 'Route not found',
          statusCode: 404,
          timestamp: expect.any(String),
          path: '/test',
          method: 'GET',
        },
      });
    });
  });

  describe('asyncHandler', () => {
    test('should handle async function without errors', async () => {
      const asyncFn = jest.fn().mockResolvedValue('success');
      const wrappedFn = asyncHandler(asyncFn);
      
      await wrappedFn(mockRequest as Request, mockResponse as Response, mockNext);
      
      expect(asyncFn).toHaveBeenCalledWith(mockRequest, mockResponse, mockNext);
      expect(mockNext).not.toHaveBeenCalled();
    });

    test('should handle async function with errors', async () => {
      const error = new Error('Async error');
      const asyncFn = jest.fn().mockRejectedValue(error);
      const wrappedFn = asyncHandler(asyncFn);
      
      await wrappedFn(mockRequest as Request, mockResponse as Response, mockNext);
      
      expect(asyncFn).toHaveBeenCalledWith(mockRequest, mockResponse, mockNext);
      expect(mockNext).toHaveBeenCalledWith(error);
    });

    test('should handle synchronous function with errors', async () => {
      const error = new Error('Sync error');
      const syncFn = jest.fn().mockImplementation(() => {
        throw error;
      });
      const wrappedFn = asyncHandler(syncFn);
      
      await wrappedFn(mockRequest as Request, mockResponse as Response, mockNext);
      
      expect(syncFn).toHaveBeenCalledWith(mockRequest, mockResponse, mockNext);
      expect(mockNext).toHaveBeenCalledWith(error);
    });
  });

  describe('gracefulShutdown', () => {
    test('should call server.close and exit process', () => {
      const mockServer = {
        close: jest.fn((callback) => callback()),
      };
      const mockExit = jest.spyOn(process, 'exit').mockImplementation(() => undefined as never);
      
      gracefulShutdown(mockServer as any, 'SIGTERM');
      
      expect(mockServer.close).toHaveBeenCalled();
      expect(mockExit).toHaveBeenCalledWith(0);
      
      mockExit.mockRestore();
    });

    test('should force exit after timeout', () => {
      jest.useFakeTimers();
      const mockServer = {
        close: jest.fn(), // Don't call callback
      };
      const mockExit = jest.spyOn(process, 'exit').mockImplementation(() => undefined as never);
      
      gracefulShutdown(mockServer as any, 'SIGTERM');
      
      jest.advanceTimersByTime(30000);
      
      expect(mockExit).toHaveBeenCalledWith(1);
      
      jest.useRealTimers();
      mockExit.mockRestore();
    });
  });
});
