import { Request, Response, NextFunction } from 'express';
import Joi from 'joi';
import {
  validate,
  validateFileUpload,
  validateRateLimit,
  schemas,
  commonSchemas,
  userSchemas,
  bookSchemas,
  reviewSchemas,
  commentSchemas,
} from '../../middleware/validation';
import { ValidationError } from '../../middleware/errorHandler';

describe('Validation Middleware', () => {
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let mockNext: NextFunction;

  beforeEach(() => {
    mockRequest = {
      path: '/test',
      method: 'POST',
      body: {},
      query: {},
      params: {},
    };
    mockResponse = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };
    mockNext = jest.fn();
  });

  describe('Validation Schemas', () => {
    describe('Common Schemas', () => {
      test('should validate UUID ID correctly', () => {
        const validId = '123e4567-e89b-12d3-a456-426614174000';
        const result = commonSchemas.id.validate(validId);
        
        expect(result.error).toBeUndefined();
        expect(result.value).toBe(validId);
      });

      test('should reject invalid UUID', () => {
        const invalidId = 'invalid-uuid';
        const result = commonSchemas.id.validate(invalidId);
        
        expect(result.error).toBeDefined();
        expect(result.error?.message).toContain('must be a valid GUID');
      });

      test('should validate pagination with defaults', () => {
        const result = commonSchemas.pagination.validate({});
        
        expect(result.error).toBeUndefined();
        expect(result.value).toEqual({
          page: 1,
          limit: 10,
          sortBy: 'createdAt',
          sortOrder: 'desc',
        });
      });

      test('should validate pagination with custom values', () => {
        const customPagination = {
          page: 2,
          limit: 25,
          sortBy: 'title',
          sortOrder: 'asc',
        };
        const result = commonSchemas.pagination.validate(customPagination);
        
        expect(result.error).toBeUndefined();
        expect(result.value).toEqual(customPagination);
      });

      test('should validate search query', () => {
        const searchQuery = {
          query: 'test search',
          category: 'FICTION',
          author: 'Test Author',
          rating: 4,
        };
        const result = commonSchemas.search.validate(searchQuery);
        
        expect(result.error).toBeUndefined();
        expect(result.value).toEqual(searchQuery);
      });
    });

    describe('User Schemas', () => {
      test('should validate user registration data', () => {
        const userData = {
          username: 'testuser',
          email: 'test@example.com',
          password: 'Password123!',
          firstName: 'Test',
          lastName: 'User',
          bio: 'Test bio',
        };
        const result = userSchemas.register.validate(userData);
        
        expect(result.error).toBeUndefined();
        expect(result.value).toEqual(userData);
      });

      test('should reject weak password', () => {
        const userData = {
          username: 'testuser',
          email: 'test@example.com',
          password: 'weak',
          firstName: 'Test',
          lastName: 'User',
        };
        const result = userSchemas.register.validate(userData);
        
        expect(result.error).toBeDefined();
        expect(result.error?.message).toContain('Password must contain at least one uppercase letter');
      });

      test('should validate user login data', () => {
        const loginData = {
          email: 'test@example.com',
          password: 'password123',
        };
        const result = userSchemas.login.validate(loginData);
        
        expect(result.error).toBeUndefined();
        expect(result.value).toEqual(loginData);
      });

      test('should validate user update data', () => {
        const updateData = {
          username: 'newusername',
          firstName: 'New',
          lastName: 'Name',
          bio: 'Updated bio',
        };
        const result = userSchemas.update.validate(updateData);
        
        expect(result.error).toBeUndefined();
        expect(result.value).toEqual(updateData);
      });
    });

    describe('Book Schemas', () => {
      test('should validate book creation data', () => {
        const bookData = {
          title: 'Test Book',
          author: 'Test Author',
          description: 'A comprehensive test book for validation testing',
          category: 'FICTION',
          publishedYear: 2023,
          pageCount: 300,
          language: 'en',
          tags: ['test', 'validation'],
        };
        const result = bookSchemas.create.validate(bookData);
        
        expect(result.error).toBeUndefined();
        expect(result.value).toEqual(bookData);
      });

      test('should validate ISBN format', () => {
        const validISBN13 = '978-0-7475-3269-9';
        const validISBN10 = '0-7475-3269-9';
        
        const result13 = bookSchemas.create.validate({ 
          title: 'Test', 
          author: 'Test', 
          description: 'Test', 
          category: 'FICTION',
          isbn: validISBN13 
        });
        const result10 = bookSchemas.create.validate({ 
          title: 'Test', 
          author: 'Test', 
          description: 'Test', 
          category: 'FICTION',
          isbn: validISBN10 
        });
        
        expect(result13.error).toBeUndefined();
        expect(result10.error).toBeUndefined();
      });

      test('should reject invalid ISBN', () => {
        const invalidISBN = 'invalid-isbn';
        const result = bookSchemas.create.validate({ 
          title: 'Test', 
          author: 'Test', 
          description: 'Test', 
          category: 'FICTION',
          isbn: invalidISBN 
        });
        
        expect(result.error).toBeDefined();
        expect(result.error?.message).toContain('must match');
      });

      test('should validate book search data', () => {
        const searchData = {
          query: 'test book',
          category: 'FICTION',
          minRating: 3,
          maxRating: 5,
          publishedAfter: 2020,
          publishedBefore: 2023,
          language: 'en',
          tags: ['fiction', 'adventure'],
        };
        const result = bookSchemas.search.validate(searchData);
        
        expect(result.error).toBeUndefined();
        expect(result.value).toEqual(searchData);
      });
    });

    describe('Review Schemas', () => {
      test('should validate review creation data', () => {
        const reviewData = {
          bookId: '123e4567-e89b-12d3-a456-426614174000',
          rating: 5,
          title: 'Great Book!',
          content: 'This is an excellent book that I highly recommend to everyone.',
          isPublic: true,
          tags: ['recommended', 'excellent'],
        };
        const result = reviewSchemas.create.validate(reviewData);
        
        expect(result.error).toBeUndefined();
        expect(result.value).toEqual(reviewData);
      });

      test('should validate rating range', () => {
        const validRating = { bookId: '123e4567-e89b-12d3-a456-426614174000', rating: 3, title: 'Good', content: 'Good book' };
        const invalidRating = { bookId: '123e4567-e89b-12d3-a456-426614174000', rating: 6, title: 'Good', content: 'Good book' };
        
        const validResult = reviewSchemas.create.validate(validRating);
        const invalidResult = reviewSchemas.create.validate(invalidRating);
        
        expect(validResult.error).toBeUndefined();
        expect(invalidResult.error).toBeDefined();
        expect(invalidResult.error?.message).toContain('must be less than or equal to 5');
      });
    });

    describe('Comment Schemas', () => {
      test('should validate comment creation data', () => {
        const commentData = {
          reviewId: '123e4567-e89b-12d3-a456-426614174000',
          content: 'Great review! I agree with your points.',
          parentId: '123e4567-e89b-12d3-a456-426614174001',
        };
        const result = commentSchemas.create.validate(commentData);
        
        expect(result.error).toBeUndefined();
        expect(result.value).toEqual(commentData);
      });

      test('should validate comment content length', () => {
        const shortContent = { reviewId: '123e4567-e89b-12d3-a456-426614174000', content: 'Short' };
        const result = commentSchemas.create.validate(shortContent);
        
        expect(result.error).toBeDefined();
        expect(result.error?.message).toContain('must be at least 1 character');
      });
    });
  });

  describe('validate middleware function', () => {
    test('should validate request body successfully', () => {
      const schema = Joi.object({
        name: Joi.string().required(),
        email: Joi.string().email().required(),
      });
      
      mockRequest.body = {
        name: 'Test User',
        email: 'test@example.com',
      };
      
      const validationMiddleware = validate(schema);
      validationMiddleware(mockRequest as Request, mockResponse as Response, mockNext);
      
      expect(mockNext).toHaveBeenCalled();
      expect(mockRequest.body).toEqual({
        name: 'Test User',
        email: 'test@example.com',
      });
    });

    test('should validate request query successfully', () => {
      const schema = Joi.object({
        page: Joi.number().default(1),
        limit: Joi.number().default(10),
      });
      
      mockRequest.query = {
        page: '2',
        limit: '25',
      };
      
      const validationMiddleware = validate(schema, 'query');
      validationMiddleware(mockRequest as Request, mockResponse as Response, mockNext);
      
      expect(mockNext).toHaveBeenCalled();
      expect(mockRequest.query).toEqual({
        page: 2,
        limit: 25,
      });
    });

    test('should validate request params successfully', () => {
      const schema = Joi.object({
        id: Joi.string().uuid().required(),
      });
      
      mockRequest.params = {
        id: '123e4567-e89b-12d3-a456-426614174000',
      };
      
      const validationMiddleware = validate(schema, 'params');
      validationMiddleware(mockRequest as Request, mockResponse as Response, mockNext);
      
      expect(mockNext).toHaveBeenCalled();
      expect(mockRequest.params).toEqual({
        id: '123e4567-e89b-12d3-a456-426614174000',
      });
    });

    test('should throw ValidationError for invalid data', () => {
      const schema = Joi.object({
        email: Joi.string().email().required(),
      });
      
      mockRequest.body = {
        email: 'invalid-email',
      };
      
      const validationMiddleware = validate(schema);
      
      expect(() => {
        validationMiddleware(mockRequest as Request, mockResponse as Response, mockNext);
      }).toThrow(ValidationError);
    });

    test('should strip unknown fields', () => {
      const schema = Joi.object({
        name: Joi.string().required(),
      });
      
      mockRequest.body = {
        name: 'Test User',
        unknownField: 'should be removed',
      };
      
      const validationMiddleware = validate(schema);
      validationMiddleware(mockRequest as Request, mockResponse as Response, mockNext);
      
      expect(mockNext).toHaveBeenCalled();
      expect(mockRequest.body).toEqual({
        name: 'Test User',
      });
    });
  });

  describe('validateFileUpload middleware', () => {
    test('should allow valid file upload', () => {
      const allowedTypes = ['image/jpeg', 'image/png'];
      const maxSize = 5 * 1024 * 1024; // 5MB
      
      mockRequest.file = {
        mimetype: 'image/jpeg',
        size: 1024 * 1024, // 1MB
      } as any;
      
      const validationMiddleware = validateFileUpload(allowedTypes, maxSize);
      validationMiddleware(mockRequest as Request, mockResponse as Response, mockNext);
      
      expect(mockNext).toHaveBeenCalled();
    });

    test('should reject invalid file type', () => {
      const allowedTypes = ['image/jpeg', 'image/png'];
      const maxSize = 5 * 1024 * 1024;
      
      mockRequest.file = {
        mimetype: 'application/pdf',
        size: 1024 * 1024,
      } as any;
      
      const validationMiddleware = validateFileUpload(allowedTypes, maxSize);
      
      expect(() => {
        validationMiddleware(mockRequest as Request, mockResponse as Response, mockNext);
      }).toThrow(ValidationError);
    });

    test('should reject oversized file', () => {
      const allowedTypes = ['image/jpeg', 'image/png'];
      const maxSize = 1 * 1024 * 1024; // 1MB
      
      mockRequest.file = {
        mimetype: 'image/jpeg',
        size: 2 * 1024 * 1024, // 2MB
      } as any;
      
      const validationMiddleware = validateFileUpload(allowedTypes, maxSize);
      
      expect(() => {
        validationMiddleware(mockRequest as Request, mockResponse as Response, mockNext);
      }).toThrow(ValidationError);
    });

    test('should continue without file', () => {
      const allowedTypes = ['image/jpeg', 'image/png'];
      const maxSize = 5 * 1024 * 1024;
      
      mockRequest.file = undefined;
      
      const validationMiddleware = validateFileUpload(allowedTypes, maxSize);
      validationMiddleware(mockRequest as Request, mockResponse as Response, mockNext);
      
      expect(mockNext).toHaveBeenCalled();
    });
  });

  describe('validateRateLimit middleware', () => {
    test('should allow request within rate limit', () => {
      const maxRequests = 100;
      const windowMs = 15 * 60 * 1000; // 15 minutes
      
      mockRequest.headers = {
        'x-rate-limit-current': '50',
        'x-rate-limit-limit': '100',
        'x-rate-limit-reset': (Date.now() + windowMs).toString(),
      };
      
      const validationMiddleware = validateRateLimit(maxRequests, windowMs);
      validationMiddleware(mockRequest as Request, mockResponse as Response, mockNext);
      
      expect(mockNext).toHaveBeenCalled();
    });

    test('should reject request exceeding rate limit', () => {
      const maxRequests = 100;
      const windowMs = 15 * 60 * 1000;
      
      mockRequest.headers = {
        'x-rate-limit-current': '100',
        'x-rate-limit-limit': '100',
        'x-rate-limit-reset': (Date.now() + windowMs).toString(),
      };
      
      const validationMiddleware = validateRateLimit(maxRequests, windowMs);
      
      expect(() => {
        validationMiddleware(mockRequest as Request, mockResponse as Response, mockNext);
      }).toThrow(ValidationError);
    });
  });

  describe('Schema exports', () => {
    test('should export all schemas correctly', () => {
      expect(schemas.common).toBeDefined();
      expect(schemas.user).toBeDefined();
      expect(schemas.book).toBeDefined();
      expect(schemas.review).toBeDefined();
      expect(schemas.comment).toBeDefined();
      
      expect(commonSchemas).toBeDefined();
      expect(userSchemas).toBeDefined();
      expect(bookSchemas).toBeDefined();
      expect(reviewSchemas).toBeDefined();
      expect(commentSchemas).toBeDefined();
    });
  });
});
