import { PrismaClient } from '@prisma/client';
import { config } from './environment';
import { logger } from './logger';

// Create Prisma client instance
const prisma = new PrismaClient({
  datasources: {
    db: {
      url: config.DATABASE.URL,
    },
  },
  log: config.NODE_ENV === 'development' ? ['query', 'info', 'warn', 'error'] : ['error'],
});

// Database connection function
export async function connectDatabase(): Promise<void> {
  try {
    await prisma.$connect();
    logger.info(`✅ Database connected successfully to ${config.DATABASE.HOST}:${config.DATABASE.PORT}/${config.DATABASE.NAME}`);
    
    if (config.DATABASE.HOST === 'localhost' || config.DATABASE.HOST === '127.0.0.1') {
      logger.info('📍 Using local database connection');
    } else {
      logger.info('☁️ Using production database connection (RDS)');
    }
  } catch (error) {
    logger.error('❌ Database connection failed:', error);
    throw error;
  }
}

// Database disconnection function
export async function disconnectDatabase(): Promise<void> {
  try {
    await prisma.$disconnect();
    logger.info('✅ Database disconnected successfully');
  } catch (error) {
    logger.error('❌ Database disconnection failed:', error);
    throw error;
  }
}

// Health check function
export async function checkDatabaseHealth(): Promise<boolean> {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return true;
  } catch (error) {
    logger.error('❌ Database health check failed:', error);
    return false;
  }
}

// Graceful shutdown handler
process.on('SIGINT', async () => {
  logger.info('🔄 Shutting down gracefully...');
  await disconnectDatabase();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  logger.info('🔄 Shutting down gracefully...');
  await disconnectDatabase();
  process.exit(0);
});

export default prisma;
