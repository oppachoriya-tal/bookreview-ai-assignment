import express from 'express';
import { config } from './config/environment';
import { connectDatabase, disconnectDatabase } from './config/database';
import { redisManager } from './config/redis';
import { logger } from './config/logger';

// Import middleware
import {
  setupSecurityMiddleware,
  errorHandler,
  notFoundHandler,
  gracefulShutdown,
} from './middleware';

// Import health check middleware
import { healthCheckMiddleware } from './middleware/healthCheck';

// Import routes
import routes from './routes';

const app = express();

// Setup security middleware
setupSecurityMiddleware(app);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Health check endpoints
app.get('/health', healthCheckMiddleware.basic);
app.get('/health/detailed', healthCheckMiddleware.detailed);
app.get('/health/ready', healthCheckMiddleware.readiness);
app.get('/health/live', healthCheckMiddleware.liveness);
app.get('/metrics', healthCheckMiddleware.metrics);

// Root endpoint
app.get('/', (_req, res) => {
  res.json({
    message: 'Welcome to Book Review Platform API',
    version: process.env['npm_package_version'] || '1.0.0',
    environment: config.NODE_ENV,
    health: '/health',
    endpoints: {
      auth: '/api/auth',
      users: '/api/users',
      books: '/api/books',
      reviews: '/api/reviews',
      comments: '/api/comments',
      favorites: '/api/favorites',
      search: '/api/search',
      integrations: '/api/integrations',
      data: '/api/data',
      health: '/health',
      metrics: '/metrics',
    },
    documentation: '/api-docs',
  });
});

// API Routes
app.use(routes);

// Simple test endpoints (keeping for backward compatibility)
app.get('/api/test', (_req, res) => {
  res.json({
    message: 'API is working!',
    timestamp: new Date().toISOString(),
    environment: config.NODE_ENV,
  });
});

// 404 handler
app.use('*', notFoundHandler);

// Global error handler
app.use(errorHandler);

// Start server function
async function startServer() {
  try {
    const port = config.SERVER.PORT;
    const host = config.SERVER.HOST;

    logger.info('🚀 Starting Book Review Platform API...');
    logger.info(`📍 Environment: ${config.NODE_ENV}`);
    logger.info(`🔧 Configuration loaded successfully`);

    // Connect to database
    await connectDatabase();
    logger.info('✅ Database connected successfully');

    // Connect to Redis
    await redisManager.connect();
    logger.info('✅ Redis connected successfully');

    // Start server
    const server = app.listen(port, host, () => {
      logger.info(`🚀 Server running on http://${host}:${port}`);
      logger.info(`💚 Health Check: http://${host}:${port}/health`);
      logger.info(`📊 Metrics: http://${host}:${port}/metrics`);
      logger.info(`🔐 Auth Routes: http://${host}:${port}/api/auth`);
      logger.info(`👥 User Routes: http://${host}:${port}/api/users`);
      logger.info(`📚 Book Routes: http://${host}:${port}/api/books`);
      logger.info(`⭐ Review Routes: http://${host}:${port}/api/reviews`);
      logger.info(`💬 Comment Routes: http://${host}:${port}/api/comments`);
      logger.info(`❤️ Favorite Routes: http://${host}:${port}/api/favorites`);
      logger.info(`🔍 Search Routes: http://${host}:${port}/api/search`);
      logger.info(`🔗 Integration Routes: http://${host}:${port}/api/integrations`);
      logger.info(`📊 Data Management Routes: http://${host}:${port}/api/data`);
      logger.info(`📖 API Documentation: http://${host}:${port}/api-docs`);
    });

    // Setup graceful shutdown
    process.on('SIGTERM', () => gracefulShutdown(server, 'SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown(server, 'SIGINT'));

    // Handle uncaught exceptions
    process.on('uncaughtException', (error) => {
      logger.error('❌ Uncaught Exception:', error);
      process.exit(1);
    });

    // Handle unhandled promise rejections
    process.on('unhandledRejection', (reason, promise) => {
      logger.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
      process.exit(1);
    });

  } catch (error) {
    logger.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

// Start the server
startServer();

export default app;
