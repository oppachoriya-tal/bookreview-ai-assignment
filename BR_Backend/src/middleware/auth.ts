import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config/environment';
import { redisManager } from '../config/redis';
import { logger } from '../config/logger';
import { AuthenticationError, AuthorizationError } from './errorHandler';

// Extend Express Request interface to include user
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
        username: string;
        role: string;
        permissions: string[];
      };
    }
  }
}

// JWT token verification
export const verifyToken = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AuthenticationError('Access token is required');
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix
    
    // Check if token is blacklisted
    const isBlacklisted = await redisManager.exists(`blacklist:${token}`);
    if (isBlacklisted) {
      throw new AuthenticationError('Token has been revoked');
    }

    // Verify JWT token
    const decoded = jwt.verify(token, config.JWT.SECRET) as any;
    
    // Check if user exists in Redis cache
    const userCache = await redisManager.get(`user:${decoded.id}`);
    let user;
    
    if (userCache) {
      user = JSON.parse(userCache);
    } else {
      // If not in cache, you might want to fetch from database here
      // For now, we'll use the decoded token data
      user = {
        id: decoded.id,
        email: decoded.email,
        username: decoded.username,
        role: decoded.role || 'user',
        permissions: decoded.permissions || [],
      };
      
      // Cache user data for 15 minutes
      await redisManager.set(`user:${decoded.id}`, JSON.stringify(user), 900);
    }

    req.user = user;
    next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      next(new AuthenticationError('Invalid token'));
    } else if (error instanceof jwt.TokenExpiredError) {
      next(new AuthenticationError('Token expired'));
    } else {
      next(error);
    }
  }
};

// Optional token verification (doesn't throw error if no token)
export const optionalAuth = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next(); // Continue without user context
    }

    const token = authHeader.substring(7);
    
    // Check if token is blacklisted
    const isBlacklisted = await redisManager.exists(`blacklist:${token}`);
    if (isBlacklisted) {
      return next(); // Continue without user context
    }

    // Verify JWT token
    const decoded = jwt.verify(token, config.JWT.SECRET) as any;
    
    // Check if user exists in Redis cache
    const userCache = await redisManager.get(`user:${decoded.id}`);
    let user;
    
    if (userCache) {
      user = JSON.parse(userCache);
    } else {
      user = {
        id: decoded.id,
        email: decoded.email,
        username: decoded.username,
        role: decoded.role || 'user',
        permissions: decoded.permissions || [],
      };
      
      // Cache user data for 15 minutes
      await redisManager.set(`user:${decoded.id}`, JSON.stringify(user), 900);
    }

    req.user = user;
    next();
  } catch (error) {
    // Continue without user context on any error
    next();
  }
};

// Role-based access control
export const requireRole = (roles: string | string[]) => {
  const allowedRoles = Array.isArray(roles) ? roles : [roles];
  
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      throw new AuthenticationError('Authentication required');
    }

    if (!allowedRoles.includes(req.user.role)) {
      throw new AuthorizationError(`Access denied. Required roles: ${allowedRoles.join(', ')}`);
    }

    next();
  };
};

// Permission-based access control
export const requirePermission = (permissions: string | string[]) => {
  const requiredPermissions = Array.isArray(permissions) ? permissions : [permissions];
  
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      throw new AuthenticationError('Authentication required');
    }

    const hasAllPermissions = requiredPermissions.every(permission => 
      req.user!.permissions.includes(permission)
    );

    if (!hasAllPermissions) {
      throw new AuthorizationError(`Access denied. Required permissions: ${requiredPermissions.join(', ')}`);
    }

    next();
  };
};

// Resource ownership verification
export const requireOwnership = (resourceType: string, idParam: string = 'id') => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      throw new AuthenticationError('Authentication required');
    }

    const resourceId = req.params[idParam];
    
    if (!resourceId) {
      throw new AuthorizationError('Resource ID is required');
    }

    // For admin users, allow access to all resources
    if (req.user.role === 'admin') {
      return next();
    }

    // Check if user owns the resource
    // This is a generic check - specific implementations might need to query the database
    // For now, we'll assume the resource ID matches the user ID for user-specific resources
    if (resourceType === 'user' && resourceId === req.user.id) {
      return next();
    }

    // For other resource types, you might want to implement specific ownership checks
    // This would typically involve querying the database to verify ownership
    
    throw new AuthorizationError(`Access denied. You don't own this ${resourceType}`);
  };
};

// Rate limiting middleware
export const rateLimit = (maxRequests: number, windowMs: number) => {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const key = `rate_limit:${req.ip}:${req.path}`;
      const current = await redisManager.incrementRateLimit(key, Math.ceil(windowMs / 1000));
      
      // Set rate limit headers
      res.set({
        'X-RateLimit-Limit': maxRequests.toString(),
        'X-RateLimit-Remaining': Math.max(0, maxRequests - current).toString(),
        'X-RateLimit-Reset': (Date.now() + windowMs).toString(),
      });

      if (current > maxRequests) {
        throw new AuthorizationError(`Rate limit exceeded. Try again after ${new Date(Date.now() + windowMs).toISOString()}`);
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};

// Session validation middleware
export const validateSession = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const sessionId = req.headers['x-session-id'] as string;
    
    if (!sessionId) {
      return next(); // Continue without session validation
    }

    const session = await redisManager.getSession(sessionId);
    
    if (!session) {
      throw new AuthenticationError('Invalid or expired session');
    }

    // Check if session has expired
    if (session.expiresAt && new Date(session.expiresAt) < new Date()) {
      await redisManager.deleteSession(sessionId);
      throw new AuthenticationError('Session expired');
    }

    // Add session data to request
    req.user = session.user;
    next();
  } catch (error) {
    next(error);
  }
};

// Logout middleware (blacklist token)
export const logout = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      
      // Add token to blacklist with expiration
      const decoded = jwt.decode(token) as any;
      if (decoded && decoded.exp) {
        const ttl = decoded.exp - Math.floor(Date.now() / 1000);
        if (ttl > 0) {
          await redisManager.set(`blacklist:${token}`, 'revoked', ttl);
        }
      }
    }

    next();
  } catch (error) {
    next(error);
  }
};

// Export middleware functions
export const auth = {
  verifyToken,
  optionalAuth,
  requireRole,
  requirePermission,
  requireOwnership,
  rateLimit,
  validateSession,
  logout,
};
