import { Request, Response, NextFunction } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { config } from '../config/environment';
import { logger } from '../config/logger';

// CORS configuration
export const corsOptions = {
  origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    
    const allowedOrigins = config.SECURITY.CORS_ORIGIN === '*' 
      ? ['*'] 
      : config.SECURITY.CORS_ORIGIN.split(',').map(o => o.trim());
    
    if (allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      logger.warn(`CORS blocked request from origin: ${origin}`);
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: [
    'Origin',
    'X-Requested-With',
    'Content-Type',
    'Accept',
    'Authorization',
    'X-API-Key',
    'X-Session-ID',
  ],
  exposedHeaders: [
    'X-RateLimit-Limit',
    'X-RateLimit-Remaining',
    'X-RateLimit-Reset',
    'X-Total-Count',
    'X-Page-Count',
  ],
  maxAge: 86400, // 24 hours
};

// Rate limiting configuration
export const rateLimitOptions = {
  windowMs: config.RATE_LIMIT.WINDOW_MS,
  max: config.RATE_LIMIT.MAX_REQUESTS,
  message: {
    success: false,
    error: {
      message: 'Too many requests from this IP, please try again later.',
      statusCode: 429,
      timestamp: new Date().toISOString(),
    },
  },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req: Request, res: Response) => {
    logger.warn('Rate limit exceeded', {
      ip: req.ip,
      path: req.path,
      method: req.method,
    });
    res.status(429).json({
      success: false,
      error: {
        message: 'Too many requests from this IP, please try again later.',
        statusCode: 429,
        timestamp: new Date().toISOString(),
        retryAfter: Math.ceil(config.RATE_LIMIT.WINDOW_MS / 1000),
      },
    });
  },
};

// Helmet configuration for security headers
export const helmetOptions = {
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "https:"],
      scriptSrc: ["'self'"],
      connectSrc: ["'self'"],
      frameSrc: ["'none'"],
      objectSrc: ["'none'"],
      upgradeInsecureRequests: [],
    },
  },
  hsts: {
    maxAge: 31536000, // 1 year
    includeSubDomains: true,
    preload: true,
  },
  noSniff: true,
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  frameguard: { action: 'deny' },
  xssFilter: true,
  hidePoweredBy: true,
};

// Morgan logging configuration
export const morganOptions = {
  stream: {
    write: (message: string) => {
      logger.http(message.trim());
    },
  },
  format: ':remote-addr - :remote-user [:date[clf]] ":method :url HTTP/:http-version" :status :res[content-length] ":referrer" ":user-agent" :response-time ms',
};

// Compression configuration
export const compressionOptions = {
  level: 6,
  threshold: 1024,
  filter: (req: Request, res: Response) => {
    if (req.headers['x-no-compression']) {
      return false;
    }
    return compression.filter(req, res);
  },
};

// Security middleware setup
export const setupSecurityMiddleware = (app: any) => {
  // Trust proxy for rate limiting
  app.set('trust proxy', 1);

  // Security headers
  app.use(helmet(helmetOptions));

  // CORS
  app.use(cors(corsOptions));

  // Compression
  app.use(compression(compressionOptions));

  // Rate limiting
  app.use(rateLimit(rateLimitOptions));

  // Logging
  app.use(morgan(morganOptions.format, morganOptions));

  // Body parsing limits
  app.use((req: Request, res: Response, next: NextFunction) => {
    // Limit request body size
    if (req.headers['content-length']) {
      const contentLength = parseInt(req.headers['content-length']);
      if (contentLength > 10 * 1024 * 1024) { // 10MB limit
        return res.status(413).json({
          success: false,
          error: {
            message: 'Request entity too large',
            statusCode: 413,
            timestamp: new Date().toISOString(),
          },
        });
      }
    }
    next();
  });

  // Request sanitization
  app.use((req: Request, res: Response, next: NextFunction) => {
    // Remove potentially dangerous headers
    delete req.headers['x-forwarded-for'];
    delete req.headers['x-real-ip'];
    
    // Sanitize query parameters
    if (req.query) {
      Object.keys(req.query).forEach(key => {
        if (typeof req.query[key] === 'string') {
          req.query[key] = (req.query[key] as string).replace(/[<>]/g, '');
        }
      });
    }
    
    next();
  });

  // Security response headers
  app.use((req: Request, res: Response, next: NextFunction) => {
    // Remove server information
    res.removeHeader('X-Powered-By');
    
    // Add security headers
    res.set({
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'X-XSS-Protection': '1; mode=block',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Permissions-Policy': 'geolocation=(), microphone=(), camera=()',
    });
    
    next();
  });
};

// IP whitelist middleware
export const ipWhitelist = (allowedIPs: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const clientIP = req.ip || req.connection.remoteAddress || '';
    
    if (allowedIPs.includes(clientIP) || allowedIPs.includes('*')) {
      next();
    } else {
      logger.warn('IP not in whitelist', { ip: clientIP, path: req.path });
      res.status(403).json({
        success: false,
        error: {
          message: 'Access denied',
          statusCode: 403,
          timestamp: new Date().toISOString(),
        },
      });
    }
  };
};

// API key validation middleware
export const validateApiKey = (req: Request, res: Response, next: NextFunction) => {
  const apiKey = req.headers['x-api-key'] as string;
  
  if (!apiKey) {
    return res.status(401).json({
      success: false,
      error: {
        message: 'API key is required',
        statusCode: 401,
        timestamp: new Date().toISOString(),
      },
    });
  }

  // Here you would validate the API key against your database or configuration
  // For now, we'll use a simple check
  if (apiKey !== process.env['API_KEY']) {
    logger.warn('Invalid API key provided', { ip: req.ip, path: req.path });
    return res.status(401).json({
      success: false,
      error: {
        message: 'Invalid API key',
        statusCode: 401,
        timestamp: new Date().toISOString(),
      },
    });
  }

  next();
};

// Request timeout middleware
export const requestTimeout = (timeoutMs: number) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const timeout = setTimeout(() => {
      logger.warn('Request timeout', { ip: req.ip, path: req.path, method: req.method });
      res.status(408).json({
        success: false,
        error: {
          message: 'Request timeout',
          statusCode: 408,
          timestamp: new Date().toISOString(),
        },
      });
    }, timeoutMs);

    res.on('finish', () => {
      clearTimeout(timeout);
    });

    next();
  };
};

// Export all security functions
export const security = {
  setupSecurityMiddleware,
  ipWhitelist,
  validateApiKey,
  requestTimeout,
  corsOptions,
  rateLimitOptions,
  helmetOptions,
};
