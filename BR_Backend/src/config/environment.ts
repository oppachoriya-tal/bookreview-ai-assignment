import Joi from 'joi';
import dotenv from 'dotenv';

// Load environment variables based on NODE_ENV
const envFile = process.env['NODE_ENV'] === 'production' ? 'env.production' : 'env.development';
dotenv.config({ path: envFile });

// Environment validation schema
const envSchema = Joi.object({
  // Node Environment
  NODE_ENV: Joi.string()
    .valid('development', 'production', 'test')
    .default('development'),

  // Server Configuration
  PORT: Joi.number().default(3000),
  HOST: Joi.string().default('localhost'),

  // Database Configuration
  DATABASE_URL: Joi.string().required(),
  DATABASE_HOST: Joi.string().default('localhost'),
  DATABASE_PORT: Joi.number().default(5432),
  DATABASE_NAME: Joi.string().default('book_review'),
  DATABASE_USERNAME: Joi.string().default('postgres'),
  DATABASE_PASSWORD: Joi.string().default('password'),

  // Redis Configuration
  REDIS_HOST: Joi.string().default('localhost'),
  REDIS_PORT: Joi.number().default(6379),
  REDIS_PASSWORD: Joi.string().allow('').default(''),
  REDIS_DB: Joi.number().default(0),

  // JWT Configuration
  JWT_SECRET: Joi.string().required(),
  JWT_EXPIRES_IN: Joi.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: Joi.string().default('7d'),

  // OpenAI Configuration
  OPENAI_API_KEY: Joi.string().allow('').default(''),
  OPENAI_MODEL: Joi.string().default('gpt-3.5-turbo'),

  // AWS Configuration (for file uploads)
  AWS_ACCESS_KEY_ID: Joi.string().allow('').default(''),
  AWS_SECRET_ACCESS_KEY: Joi.string().allow('').default(''),
  AWS_REGION: Joi.string().default('us-east-1'),
  AWS_S3_BUCKET: Joi.string().allow('').default(''),

  // Rate Limiting
  RATE_LIMIT_WINDOW_MS: Joi.number().default(15 * 60 * 1000), // 15 minutes
  RATE_LIMIT_MAX_REQUESTS: Joi.number().default(100),

  // Security
  CORS_ORIGIN: Joi.string().default('*'),
  SESSION_SECRET: Joi.string().default('your-session-secret'),

  // Logging
  LOG_LEVEL: Joi.string().valid('error', 'warn', 'info', 'http', 'debug').default('info'),
  LOG_FILE_ENABLED: Joi.boolean().default(true),

  // Feature Flags
  ENABLE_AI_RECOMMENDATIONS: Joi.boolean().default(true),
  ENABLE_FILE_UPLOADS: Joi.boolean().default(false),
  ENABLE_ANALYTICS: Joi.boolean().default(true),
  ENABLE_NOTIFICATIONS: Joi.boolean().default(true),
});

// Validate environment variables
const { error, value: envVars } = envSchema.validate(process.env, {
  allowUnknown: true,
  stripUnknown: true,
});

if (error) {
  throw new Error(`Environment validation error: ${error.message}`);
}

// Export validated environment configuration
export const config = {
  NODE_ENV: envVars.NODE_ENV,
  SERVER: {
    PORT: envVars.PORT,
    HOST: envVars.HOST,
  },
  DATABASE: {
    URL: envVars.DATABASE_URL,
    HOST: envVars.DATABASE_HOST,
    PORT: envVars.DATABASE_PORT,
    NAME: envVars.DATABASE_NAME,
    USERNAME: envVars.DATABASE_USERNAME,
    PASSWORD: envVars.DATABASE_PASSWORD,
  },
  REDIS: {
    HOST: envVars.REDIS_HOST,
    PORT: envVars.REDIS_PORT,
    PASSWORD: envVars.REDIS_PASSWORD,
    DB: envVars.REDIS_DB,
  },
  JWT: {
    SECRET: envVars.JWT_SECRET,
    EXPIRES_IN: envVars.JWT_EXPIRES_IN,
    REFRESH_EXPIRES_IN: envVars.JWT_REFRESH_EXPIRES_IN,
  },
  OPENAI: {
    API_KEY: envVars.OPENAI_API_KEY,
    MODEL: envVars.OPENAI_MODEL,
  },
  AWS: {
    ACCESS_KEY_ID: envVars.AWS_ACCESS_KEY_ID,
    SECRET_ACCESS_KEY: envVars.AWS_SECRET_ACCESS_KEY,
    REGION: envVars.AWS_REGION,
    S3_BUCKET: envVars.AWS_S3_BUCKET,
  },
  RATE_LIMIT: {
    WINDOW_MS: envVars.RATE_LIMIT_WINDOW_MS,
    MAX_REQUESTS: envVars.RATE_LIMIT_MAX_REQUESTS,
  },
  SECURITY: {
    CORS_ORIGIN: envVars.CORS_ORIGIN,
    SESSION_SECRET: envVars.SESSION_SECRET,
  },
  LOGGING: {
    LEVEL: envVars.LOG_LEVEL,
    FILE_ENABLED: envVars.LOG_FILE_ENABLED,
  },
  FEATURES: {
    AI_RECOMMENDATIONS: envVars.ENABLE_AI_RECOMMENDATIONS,
    FILE_UPLOADS: envVars.ENABLE_FILE_UPLOADS,
    ANALYTICS: envVars.ENABLE_ANALYTICS,
    NOTIFICATIONS: envVars.ENABLE_NOTIFICATIONS,
  },
};

// Helper functions
export const isDevelopment = () => config.NODE_ENV === 'development';
export const isProduction = () => config.NODE_ENV === 'production';
export const isTest = () => config.NODE_ENV === 'test';

export const isLocalDatabase = () => {
  const dbUrl = config.DATABASE.URL;
  return dbUrl.includes('localhost') || dbUrl.includes('127.0.0.1');
};

export const isLocalRedis = () => {
  return config.REDIS.HOST === 'localhost' || config.REDIS.HOST === '127.0.0.1';
};

export default config;
