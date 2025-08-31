import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import {
  verifyToken,
  optionalAuth,
  requireRole,
  requirePermission,
  requireOwnership,
  rateLimit,
  validateSession,
  logout,
  auth,
} from '../../middleware/auth';
import { AuthenticationError, AuthorizationError } from '../../middleware/errorHandler';

// Mock the redis manager
jest.mock('../../config/redis', () => ({
  redisManager: {
    exists: jest.fn(),
    get: jest.fn(),
    set: jest.fn(),
    incrementRateLimit: jest.fn(),
    getRateLimit: jest.fn(),
    setSession: jest.fn(),
    getSession: jest.fn(),
    deleteSession: jest.fn(),
  },
}));

// Mock the config
jest.mock('../../config/environment', () => ({
  config: {
    JWT: {
      SECRET: 'test-secret',
    },
  },
}));

import { redisManager } from '../../config/redis';

describe('Authentication Middleware', () => {
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let mockNext: NextFunction;

  beforeEach(() => {
    mockRequest = {
      path: '/test',
      method: 'GET',
      ip: '127.0.0.1',
      headers: {},
      params: {},
    };
    mockResponse = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
      set: jest.fn().mockReturnThis(),
    };
    mockNext = jest.fn();
    
    // Reset mocks
    jest.clearAllMocks();
  });

  describe('verifyToken', () => {
    test('should verify valid JWT token and set user context', async () => {
      const mockToken = 'valid.jwt.token';
      const mockDecoded = {
        id: 'user-123',
        email: 'test@example.com',
        username: 'testuser',
        role: 'user',
        permissions: ['read:books'],
      };
      
      mockRequest.headers = {
        authorization: `Bearer ${mockToken}`,
      };
      
      (redisManager.exists as jest.Mock).mockResolvedValue(false);
      (redisManager.get as jest.Mock).mockResolvedValue(null);
      (redisManager.set as jest.Mock).mockResolvedValue(undefined);
      
      // Mock JWT verify
      jest.spyOn(jwt, 'verify').mockReturnValue(mockDecoded as any);
      
      await verifyToken(mockRequest as Request, mockResponse as Response, mockNext);
      
      expect(redisManager.exists).toHaveBeenCalledWith(`blacklist:${mockToken}`);
      expect(jwt.verify).toHaveBeenCalledWith(mockToken, 'test-secret');
      expect(redisManager.set).toHaveBeenCalledWith(`user:${mockDecoded.id}`, expect.any(String), 900);
      expect(mockRequest.user).toEqual(mockDecoded);
      expect(mockNext).toHaveBeenCalled();
    });

    test('should reject request without authorization header', async () => {
      await verifyToken(mockRequest as Request, mockResponse as Response, mockNext);
      
      expect(mockNext).toHaveBeenCalledWith(expect.any(AuthenticationError));
      expect(mockNext.mock.calls[0][0].message).toBe('Access token is required');
    });

    test('should reject request with invalid authorization format', async () => {
      mockRequest.headers = {
        authorization: 'InvalidFormat token',
      };
      
      await verifyToken(mockRequest as Request, mockResponse as Response, mockNext);
      
      expect(mockNext).toHaveBeenCalledWith(expect.any(AuthenticationError));
      expect(mockNext.mock.calls[0][0].message).toBe('Access token is required');
    });

    test('should reject blacklisted token', async () => {
      const mockToken = 'blacklisted.token';
      
      mockRequest.headers = {
        authorization: `Bearer ${mockToken}`,
      };
      
      (redisManager.exists as jest.Mock).mockResolvedValue(true);
      
      await verifyToken(mockRequest as Request, mockResponse as Response, mockNext);
      
      expect(mockNext).toHaveBeenCalledWith(expect.any(AuthenticationError));
      expect(mockNext.mock.calls[0][0].message).toBe('Token has been revoked');
    });

    test('should handle JWT verification errors', async () => {
      const mockToken = 'invalid.token';
      
      mockRequest.headers = {
        authorization: `Bearer ${mockToken}`,
      };
      
      (redisManager.exists as jest.Mock).mockResolvedValue(false);
      
      const jwtError = new Error('Invalid token');
      jwtError.name = 'JsonWebTokenError';
      jest.spyOn(jwt, 'verify').mockImplementation(() => {
        throw jwtError;
      });
      
      await verifyToken(mockRequest as Request, mockResponse as Response, mockNext);
      
      expect(mockNext).toHaveBeenCalledWith(expect.any(AuthenticationError));
      expect(mockNext.mock.calls[0][0].message).toBe('Invalid token');
    });

    test('should handle expired token errors', async () => {
      const mockToken = 'expired.token';
      
      mockRequest.headers = {
        authorization: `Bearer ${mockToken}`,
      };
      
      (redisManager.exists as jest.Mock).mockResolvedValue(false);
      
      const jwtError = new Error('Token expired');
      jwtError.name = 'TokenExpiredError';
      jest.spyOn(jwt, 'verify').mockImplementation(() => {
        throw jwtError;
      });
      
      await verifyToken(mockRequest as Request, mockResponse as Response, mockNext);
      
      expect(mockNext).toHaveBeenCalledWith(expect.any(AuthenticationError));
      expect(mockNext.mock.calls[0][0].message).toBe('Token expired');
    });
  });

  describe('optionalAuth', () => {
    test('should continue without user context when no token provided', async () => {
      await optionalAuth(mockRequest as Request, mockResponse as Response, mockNext);
      
      expect(mockNext).toHaveBeenCalled();
      expect(mockRequest.user).toBeUndefined();
    });

    test('should set user context when valid token provided', async () => {
      const mockToken = 'valid.jwt.token';
      const mockDecoded = {
        id: 'user-123',
        email: 'test@example.com',
        username: 'testuser',
        role: 'user',
        permissions: ['read:books'],
      };
      
      mockRequest.headers = {
        authorization: `Bearer ${mockToken}`,
      };
      
      (redisManager.exists as jest.Mock).mockResolvedValue(false);
      (redisManager.get as jest.Mock).mockResolvedValue(null);
      (redisManager.set as jest.Mock).mockResolvedValue(undefined);
      
      jest.spyOn(jwt, 'verify').mockReturnValue(mockDecoded as any);
      
      await optionalAuth(mockRequest as Request, mockResponse as Response, mockNext);
      
      expect(mockRequest.user).toEqual(mockDecoded);
      expect(mockNext).toHaveBeenCalled();
    });

    test('should continue without user context on token errors', async () => {
      const mockToken = 'invalid.token';
      
      mockRequest.headers = {
        authorization: `Bearer ${mockToken}`,
      };
      
      (redisManager.exists as jest.Mock).mockResolvedValue(false);
      
      jest.spyOn(jwt, 'verify').mockImplementation(() => {
        throw new Error('Invalid token');
      });
      
      await optionalAuth(mockRequest as Request, mockResponse as Response, mockNext);
      
      expect(mockNext).toHaveBeenCalled();
      expect(mockRequest.user).toBeUndefined();
    });
  });

  describe('requireRole', () => {
    test('should allow access for user with required role', () => {
      mockRequest.user = {
        id: 'user-123',
        email: 'test@example.com',
        username: 'testuser',
        role: 'admin',
        permissions: ['read:books', 'write:books'],
      };
      
      const middleware = requireRole('admin');
      middleware(mockRequest as Request, mockResponse as Response, mockNext);
      
      expect(mockNext).toHaveBeenCalled();
    });

    test('should allow access for user with one of required roles', () => {
      mockRequest.user = {
        id: 'user-123',
        email: 'test@example.com',
        username: 'testuser',
        role: 'moderator',
        permissions: ['read:books'],
      };
      
      const middleware = requireRole(['admin', 'moderator']);
      middleware(mockRequest as Request, mockResponse as Response, mockNext);
      
      expect(mockNext).toHaveBeenCalled();
    });

    test('should deny access for user without required role', () => {
      mockRequest.user = {
        id: 'user-123',
        email: 'test@example.com',
        username: 'testuser',
        role: 'user',
        permissions: ['read:books'],
      };
      
      const middleware = requireRole('admin');
      middleware(mockRequest as Request, mockResponse as Response, mockNext);
      
      expect(mockNext).toHaveBeenCalledWith(expect.any(AuthorizationError));
      expect(mockNext.mock.calls[0][0].message).toBe('Access denied. Required roles: admin');
    });

    test('should require authentication', () => {
      const middleware = requireRole('admin');
      middleware(mockRequest as Request, mockResponse as Response, mockNext);
      
      expect(mockNext).toHaveBeenCalledWith(expect.any(AuthenticationError));
      expect(mockNext.mock.calls[0][0].message).toBe('Authentication required');
    });
  });

  describe('requirePermission', () => {
    test('should allow access for user with required permissions', () => {
      mockRequest.user = {
        id: 'user-123',
        email: 'test@example.com',
        username: 'testuser',
        role: 'user',
        permissions: ['read:books', 'write:books', 'delete:books'],
      };
      
      const middleware = requirePermission(['read:books', 'write:books']);
      middleware(mockRequest as Request, mockResponse as Response, mockNext);
      
      expect(mockNext).toHaveBeenCalled();
    });

    test('should deny access for user without required permissions', () => {
      mockRequest.user = {
        id: 'user-123',
        email: 'test@example.com',
        username: 'testuser',
        role: 'user',
        permissions: ['read:books'],
      };
      
      const middleware = requirePermission(['read:books', 'write:books']);
      middleware(mockRequest as Request, mockResponse as Response, mockNext);
      
      expect(mockNext).toHaveBeenCalledWith(expect.any(AuthorizationError));
      expect(mockNext.mock.calls[0][0].message).toBe('Access denied. Required permissions: read:books, write:books');
    });

    test('should require authentication', () => {
      const middleware = requirePermission(['read:books']);
      middleware(mockRequest as Request, mockResponse as Response, mockNext);
      
      expect(mockNext).toHaveBeenCalledWith(expect.any(AuthenticationError));
      expect(mockNext.mock.calls[0][0].message).toBe('Authentication required');
    });
  });

  describe('requireOwnership', () => {
    test('should allow admin access to any resource', () => {
      mockRequest.user = {
        id: 'admin-123',
        email: 'admin@example.com',
        username: 'admin',
        role: 'admin',
        permissions: ['*'],
      };
      
      mockRequest.params = { id: 'resource-123' };
      
      const middleware = requireOwnership('book');
      middleware(mockRequest as Request, mockResponse as Response, mockNext);
      
      expect(mockNext).toHaveBeenCalled();
    });

    test('should allow user access to own resource', () => {
      mockRequest.user = {
        id: 'user-123',
        email: 'user@example.com',
        username: 'user',
        role: 'user',
        permissions: ['read:books'],
      };
      
      mockRequest.params = { id: 'user-123' };
      
      const middleware = requireOwnership('user');
      middleware(mockRequest as Request, mockResponse as Response, mockNext);
      
      expect(mockNext).toHaveBeenCalled();
    });

    test('should deny access to other user resource', () => {
      mockRequest.user = {
        id: 'user-123',
        email: 'user@example.com',
        username: 'user',
        role: 'user',
        permissions: ['read:books'],
      };
      
      mockRequest.params = { id: 'other-user-456' };
      
      const middleware = requireOwnership('user');
      middleware(mockRequest as Request, mockResponse as Response, mockNext);
      
      expect(mockNext).toHaveBeenCalledWith(expect.any(AuthorizationError));
      expect(mockNext.mock.calls[0][0].message).toBe('Access denied. You don\'t own this user');
    });

    test('should require resource ID parameter', () => {
      mockRequest.user = {
        id: 'user-123',
        email: 'user@example.com',
        username: 'user',
        role: 'user',
        permissions: ['read:books'],
      };
      
      const middleware = requireOwnership('book');
      middleware(mockRequest as Request, mockResponse as Response, mockNext);
      
      expect(mockNext).toHaveBeenCalledWith(expect.any(AuthorizationError));
      expect(mockNext.mock.calls[0][0].message).toBe('Resource ID is required');
    });

    test('should require authentication', () => {
      mockRequest.params = { id: 'resource-123' };
      
      const middleware = requireOwnership('book');
      middleware(mockRequest as Request, mockResponse as Response, mockNext);
      
      expect(mockNext).toHaveBeenCalledWith(expect.any(AuthenticationError));
      expect(mockNext.mock.calls[0][0].message).toBe('Authentication required');
    });
  });

  describe('rateLimit', () => {
    test('should allow request within rate limit', async () => {
      const maxRequests = 100;
      const windowMs = 15 * 60 * 1000; // 15 minutes
      
      (redisManager.incrementRateLimit as jest.Mock).mockResolvedValue(50);
      
      const middleware = rateLimit(maxRequests, windowMs);
      await middleware(mockRequest as Request, mockResponse as Response, mockNext);
      
      expect(redisManager.incrementRateLimit).toHaveBeenCalledWith(
        `rate_limit:127.0.0.1:/test`,
        Math.ceil(windowMs / 1000)
      );
      expect(mockResponse.set).toHaveBeenCalledWith('X-RateLimit-Limit', '100');
      expect(mockResponse.set).toHaveBeenCalledWith('X-RateLimit-Remaining', '50');
      expect(mockNext).toHaveBeenCalled();
    });

    test('should reject request exceeding rate limit', async () => {
      const maxRequests = 100;
      const windowMs = 15 * 60 * 1000;
      
      (redisManager.incrementRateLimit as jest.Mock).mockResolvedValue(101);
      
      const middleware = rateLimit(maxRequests, windowMs);
      await middleware(mockRequest as Request, mockResponse as Response, mockNext);
      
      expect(mockNext).toHaveBeenCalledWith(expect.any(AuthorizationError));
      expect(mockNext.mock.calls[0][0].message).toContain('Rate limit exceeded');
    });
  });

  describe('validateSession', () => {
    test('should continue without session validation when no session ID', async () => {
      await validateSession(mockRequest as Request, mockResponse as Response, mockNext);
      
      expect(mockNext).toHaveBeenCalled();
      expect(mockRequest.user).toBeUndefined();
    });

    test('should validate valid session', async () => {
      const sessionId = 'session-123';
      const sessionData = {
        user: {
          id: 'user-123',
          email: 'user@example.com',
          username: 'user',
          role: 'user',
          permissions: ['read:books'],
        },
        expiresAt: new Date(Date.now() + 3600000).toISOString(), // 1 hour from now
      };
      
      mockRequest.headers = {
        'x-session-id': sessionId,
      };
      
      (redisManager.getSession as jest.Mock).mockResolvedValue(sessionData);
      
      await validateSession(mockRequest as Request, mockResponse as Response, mockNext);
      
      expect(mockRequest.user).toEqual(sessionData.user);
      expect(mockNext).toHaveBeenCalled();
    });

    test('should reject expired session', async () => {
      const sessionId = 'session-123';
      const sessionData = {
        user: {
          id: 'user-123',
          email: 'user@example.com',
          username: 'user',
          role: 'user',
          permissions: ['read:books'],
        },
        expiresAt: new Date(Date.now() - 3600000).toISOString(), // 1 hour ago
      };
      
      mockRequest.headers = {
        'x-session-id': sessionId,
      };
      
      (redisManager.getSession as jest.Mock).mockResolvedValue(sessionData);
      (redisManager.deleteSession as jest.Mock).mockResolvedValue(undefined);
      
      await validateSession(mockRequest as Request, mockResponse as Response, mockNext);
      
      expect(redisManager.deleteSession).toHaveBeenCalledWith(sessionId);
      expect(mockNext).toHaveBeenCalledWith(expect.any(AuthenticationError));
      expect(mockNext.mock.calls[0][0].message).toBe('Session expired');
    });

    test('should reject invalid session', async () => {
      const sessionId = 'session-123';
      
      mockRequest.headers = {
        'x-session-id': sessionId,
      };
      
      (redisManager.getSession as jest.Mock).mockResolvedValue(null);
      
      await validateSession(mockRequest as Request, mockResponse as Response, mockNext);
      
      expect(mockNext).toHaveBeenCalledWith(expect.any(AuthenticationError));
      expect(mockNext.mock.calls[0][0].message).toBe('Invalid or expired session');
    });
  });

  describe('logout', () => {
    test('should blacklist token on logout', async () => {
      const mockToken = 'valid.jwt.token';
      const mockDecoded = {
        exp: Math.floor(Date.now() / 1000) + 3600, // 1 hour from now
      };
      
      mockRequest.headers = {
        authorization: `Bearer ${mockToken}`,
      };
      
      (redisManager.set as jest.Mock).mockResolvedValue(undefined);
      
      jest.spyOn(jwt, 'decode').mockReturnValue(mockDecoded as any);
      
      await logout(mockRequest as Request, mockResponse as Response, mockNext);
      
      expect(redisManager.set).toHaveBeenCalledWith(`blacklist:${mockToken}`, 'revoked', 3600);
      expect(mockNext).toHaveBeenCalled();
    });

    test('should continue without token on logout', async () => {
      await logout(mockRequest as Request, mockResponse as Response, mockNext);
      
      expect(mockNext).toHaveBeenCalled();
    });
  });

  describe('auth object exports', () => {
    test('should export all authentication functions', () => {
      expect(auth.verifyToken).toBeDefined();
      expect(auth.optionalAuth).toBeDefined();
      expect(auth.requireRole).toBeDefined();
      expect(auth.requirePermission).toBeDefined();
      expect(auth.requireOwnership).toBeDefined();
      expect(auth.rateLimit).toBeDefined();
      expect(auth.validateSession).toBeDefined();
      expect(auth.logout).toBeDefined();
    });
  });
});
