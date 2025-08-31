import { Request, Response, NextFunction } from 'express';
import Joi from 'joi';
import { ValidationError } from './errorHandler';
import { logger } from '../config/logger';

// Common validation schemas
export const commonSchemas = {
  id: Joi.string().uuid().required(),
  pagination: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(10),
    sortBy: Joi.string().valid('createdAt', 'updatedAt', 'title', 'rating', 'author').default('createdAt'),
    sortOrder: Joi.string().valid('asc', 'desc').default('desc'),
  }),
  search: Joi.object({
    query: Joi.string().min(1).max(100).required(),
    category: Joi.string().optional(),
    author: Joi.string().optional(),
    rating: Joi.number().min(1).max(5).optional(),
  }),
};

// User validation schemas
export const userSchemas = {
  register: Joi.object({
    username: Joi.string().alphanum().min(3).max(30).required(),
    email: Joi.string().email().required(),
    password: Joi.string().min(8).pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/).required()
      .messages({
        'string.pattern.base': 'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character',
      }),
    firstName: Joi.string().min(1).max(50).required(),
    lastName: Joi.string().min(1).max(50).required(),
    bio: Joi.string().max(500).optional(),
    avatar: Joi.string().uri().optional(),
  }),
  
  login: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().required(),
  }),
  
  update: Joi.object({
    username: Joi.string().alphanum().min(3).max(30).optional(),
    firstName: Joi.string().min(1).max(50).optional(),
    lastName: Joi.string().min(1).max(50).optional(),
    bio: Joi.string().max(500).optional(),
    avatar: Joi.string().uri().optional(),
  }),
  
  changePassword: Joi.object({
    currentPassword: Joi.string().required(),
    newPassword: Joi.string().min(8).pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/).required()
      .messages({
        'string.pattern.base': 'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character',
      }),
  }),
};

// Book validation schemas
export const bookSchemas = {
  create: Joi.object({
    title: Joi.string().min(1).max(200).required(),
    author: Joi.string().min(1).max(100).required(),
    isbn: Joi.string().pattern(/^(?:[0-9]{10}|[0-9]{13})$/).optional(),
    description: Joi.string().min(10).max(2000).required(),
    category: Joi.string().min(1).max(50).required(),
    publishedYear: Joi.number().integer().min(1800).max(new Date().getFullYear()).optional(),
    pageCount: Joi.number().integer().min(1).optional(),
    language: Joi.string().min(2).max(10).default('en'),
    coverImage: Joi.string().uri().optional(),
    tags: Joi.array().items(Joi.string().min(1).max(30)).max(10).optional(),
  }),
  
  update: Joi.object({
    title: Joi.string().min(1).max(200).optional(),
    author: Joi.string().min(1).max(100).optional(),
    isbn: Joi.string().pattern(/^(?:[0-9]{10}|[0-9]{13})$/).optional(),
    description: Joi.string().min(10).max(2000).optional(),
    category: Joi.string().min(1).max(50).optional(),
    publishedYear: Joi.number().integer().min(1800).max(new Date().getFullYear()).optional(),
    pageCount: Joi.number().integer().min(1).optional(),
    language: Joi.string().min(2).max(10).optional(),
    coverImage: Joi.string().uri().optional(),
    tags: Joi.array().items(Joi.string().min(1).max(30)).max(10).optional(),
  }),
  
  search: Joi.object({
    query: Joi.string().min(1).max(100).required(),
    category: Joi.string().optional(),
    author: Joi.string().optional(),
    minRating: Joi.number().min(0).max(5).optional(),
    maxRating: Joi.number().min(0).max(5).optional(),
    publishedAfter: Joi.number().integer().min(1800).max(new Date().getFullYear()).optional(),
    publishedBefore: Joi.number().integer().min(1800).max(new Date().getFullYear()).optional(),
    language: Joi.string().min(2).max(10).optional(),
    tags: Joi.array().items(Joi.string()).optional(),
  }),
};

// Review validation schemas
export const reviewSchemas = {
  create: Joi.object({
    bookId: Joi.string().uuid().required(),
    rating: Joi.number().integer().min(1).max(5).required(),
    title: Joi.string().min(1).max(100).required(),
    content: Joi.string().min(10).max(2000).required(),
    isPublic: Joi.boolean().default(true),
    tags: Joi.array().items(Joi.string().min(1).max(30)).max(5).optional(),
  }),
  
  update: Joi.object({
    rating: Joi.number().integer().min(1).max(5).optional(),
    title: Joi.string().min(1).max(100).optional(),
    content: Joi.string().min(10).max(2000).optional(),
    isPublic: Joi.boolean().optional(),
    tags: Joi.array().items(Joi.string().min(1).max(30)).max(5).optional(),
  }),
  
  search: Joi.object({
    bookId: Joi.string().uuid().optional(),
    userId: Joi.string().uuid().optional(),
    rating: Joi.number().integer().min(1).max(5).optional(),
    minRating: Joi.number().integer().min(1).max(5).optional(),
    maxRating: Joi.number().integer().min(1).max(5).optional(),
    isPublic: Joi.boolean().optional(),
    tags: Joi.array().items(Joi.string()).optional(),
  }),
};

// Comment validation schemas
export const commentSchemas = {
  create: Joi.object({
    reviewId: Joi.string().uuid().required(),
    content: Joi.string().min(1).max(500).required(),
    parentId: Joi.string().uuid().optional(), // For nested comments
  }),
  
  update: Joi.object({
    content: Joi.string().min(1).max(500).required(),
  }),
};

// Generic validation middleware
export const validate = (schema: Joi.ObjectSchema, property: 'body' | 'query' | 'params' = 'body') => {
  return (req: Request, res: Response, next: NextFunction) => {
    const { error, value } = schema.validate(req[property], {
      abortEarly: false,
      stripUnknown: true,
      allowUnknown: false,
    });

    if (error) {
      const validationErrors = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message,
        value: detail.context?.value,
      }));

      logger.warn('Validation failed', {
        path: req.path,
        method: req.method,
        errors: validationErrors,
      });

      throw new ValidationError(`Validation failed: ${validationErrors.map(e => e.message).join(', ')}`);
    }

    // Replace the request property with validated data
    req[property] = value;
    next();
  };
};

// File upload validation
export const validateFileUpload = (allowedTypes: string[], maxSize: number) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.file) {
      return next();
    }

    const { mimetype, size } = req.file;

    if (!allowedTypes.includes(mimetype)) {
      throw new ValidationError(`File type ${mimetype} is not allowed. Allowed types: ${allowedTypes.join(', ')}`);
    }

    if (size > maxSize) {
      throw new ValidationError(`File size ${size} bytes exceeds maximum allowed size of ${maxSize} bytes`);
    }

    next();
  };
};

// Rate limiting validation
export const validateRateLimit = (maxRequests: number, windowMs: number) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const key = `rate_limit:${req.ip}:${req.path}`;
    const current = parseInt(req.headers['x-rate-limit-current'] as string) || 0;
    const limit = parseInt(req.headers['x-rate-limit-limit'] as string) || maxRequests;
    const reset = parseInt(req.headers['x-rate-limit-reset'] as string) || Date.now() + windowMs;

    if (current >= limit) {
      throw new ValidationError(`Rate limit exceeded. Try again after ${new Date(reset).toISOString()}`);
    }

    next();
  };
};

// Export all schemas
export const schemas = {
  common: commonSchemas,
  user: userSchemas,
  book: bookSchemas,
  review: reviewSchemas,
  comment: commentSchemas,
};
