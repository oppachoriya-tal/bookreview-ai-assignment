export interface EnvironmentConfig {
  NODE_ENV: 'development' | 'production' | 'test';
  API_BASE_URL: string;
  APP_NAME: string;
  VERSION: string;
  FEATURES: {
    ENABLE_ANALYTICS: boolean;
    ENABLE_DEBUG: boolean;
    ENABLE_MOCK_DATA: boolean;
  };
  STORAGE: {
    TYPE: 'local' | 'aws' | 'folder';
    LOCAL_PATH?: string;
    AWS_BUCKET?: string;
  };
  AWS: {
    REGION: string;
    ACCESS_KEY_ID?: string;
    SECRET_ACCESS_KEY?: string;
    S3_BUCKET?: string;
  };
  LOGGING: {
    LEVEL: string;
    ENABLE_CONSOLE: boolean;
    ENABLE_REMOTE: boolean;
  };
  PERFORMANCE: {
    ENABLE_CACHING: boolean;
    CACHE_TTL: number;
    ENABLE_LAZY_LOADING: boolean;
  };
}

// Development configuration (local resources)
const developmentConfig: EnvironmentConfig = {
  NODE_ENV: 'development',
  API_BASE_URL: process.env.VITE_API_BASE_URL || 'http://localhost:3000/api',
  APP_NAME: 'Book Review Platform (Dev)',
  VERSION: '1.0.0',
  FEATURES: {
    ENABLE_ANALYTICS: false,
    ENABLE_DEBUG: true,
    ENABLE_MOCK_DATA: true,
  },
  STORAGE: {
    TYPE: 'folder',
    LOCAL_PATH: './uploads',
    AWS_BUCKET: undefined,
  },
  AWS: {
    REGION: process.env.VITE_AWS_REGION || 'us-east-1',
    ACCESS_KEY_ID: process.env.VITE_AWS_ACCESS_KEY_ID,
    SECRET_ACCESS_KEY: process.env.VITE_AWS_SECRET_ACCESS_KEY,
    S3_BUCKET: process.env.VITE_AWS_S3_BUCKET,
  },
  LOGGING: {
    LEVEL: 'debug',
    ENABLE_CONSOLE: true,
    ENABLE_REMOTE: false,
  },
  PERFORMANCE: {
    ENABLE_CACHING: true,
    CACHE_TTL: 300000, // 5 minutes
    ENABLE_LAZY_LOADING: true,
  },
};

// Production configuration (AWS resources)
const productionConfig: EnvironmentConfig = {
  NODE_ENV: 'production',
  API_BASE_URL: process.env.VITE_API_BASE_URL || 'https://api.yourdomain.com/api',
  APP_NAME: 'Book Review Platform',
  VERSION: '1.0.0',
  FEATURES: {
    ENABLE_ANALYTICS: true,
    ENABLE_DEBUG: false,
    ENABLE_MOCK_DATA: false,
  },
  STORAGE: {
    TYPE: 'aws',
    LOCAL_PATH: undefined,
    AWS_BUCKET: process.env.VITE_AWS_S3_BUCKET,
  },
  AWS: {
    REGION: process.env.VITE_AWS_REGION || 'us-east-1',
    ACCESS_KEY_ID: process.env.VITE_AWS_ACCESS_KEY_ID,
    SECRET_ACCESS_KEY: process.env.VITE_AWS_SECRET_ACCESS_KEY,
    S3_BUCKET: process.env.VITE_AWS_S3_BUCKET,
  },
  LOGGING: {
    LEVEL: 'error',
    ENABLE_CONSOLE: false,
    ENABLE_REMOTE: true,
  },
  PERFORMANCE: {
    ENABLE_CACHING: true,
    CACHE_TTL: 3600000, // 1 hour
    ENABLE_LAZY_LOADING: true,
  },
};

// Test configuration
const testConfig: EnvironmentConfig = {
  NODE_ENV: 'test',
  API_BASE_URL: 'http://localhost:3001/api',
  APP_NAME: 'Book Review Platform (Test)',
  VERSION: '1.0.0',
  FEATURES: {
    ENABLE_ANALYTICS: false,
    ENABLE_DEBUG: false,
    ENABLE_MOCK_DATA: true,
  },
  STORAGE: {
    TYPE: 'folder',
    LOCAL_PATH: './test-uploads',
    AWS_BUCKET: undefined,
  },
  AWS: {
    REGION: 'us-east-1',
    ACCESS_KEY_ID: undefined,
    SECRET_ACCESS_KEY: undefined,
    S3_BUCKET: undefined,
  },
  LOGGING: {
    LEVEL: 'error',
    ENABLE_CONSOLE: false,
    ENABLE_REMOTE: false,
  },
  PERFORMANCE: {
    ENABLE_CACHING: false,
    CACHE_TTL: 0,
    ENABLE_LAZY_LOADING: false,
  },
};

// Get configuration based on environment
export function getConfig(): EnvironmentConfig {
  const env = import.meta.env.MODE || 'development';
  
  switch (env) {
    case 'production':
      return productionConfig;
    case 'test':
      return testConfig;
    case 'development':
    default:
      return developmentConfig;
  }
}

// Export the configuration
export const config = getConfig();

// Export individual configurations for specific use cases
export const isDevelopment = config.NODE_ENV === 'development';
export const isProduction = config.NODE_ENV === 'production';
export const isTest = config.NODE_ENV === 'test';

// Helper functions
export function isLocalStorage(): boolean {
  return isDevelopment && config.STORAGE.TYPE === 'folder';
}

export function isAWSStorage(): boolean {
  return isProduction || config.STORAGE.TYPE === 'aws';
}

export function shouldEnableDebug(): boolean {
  return config.FEATURES.ENABLE_DEBUG && isDevelopment;
}

export function shouldEnableAnalytics(): boolean {
  return config.FEATURES.ENABLE_ANALYTICS && isProduction;
}

export function shouldEnableMockData(): boolean {
  return config.FEATURES.ENABLE_MOCK_DATA && (isDevelopment || isTest);
}

// API URL helpers
export function getApiUrl(endpoint: string): string {
  const baseUrl = config.API_BASE_URL.replace(/\/$/, '');
  const cleanEndpoint = endpoint.replace(/^\//, '');
  return `${baseUrl}/${cleanEndpoint}`;
}

export function getImageUrl(path: string): string {
  if (isLocalStorage()) {
    return `/uploads/${path}`;
  } else if (isAWSStorage() && config.AWS.S3_BUCKET) {
    return `https://${config.AWS.S3_BUCKET}.s3.${config.AWS.REGION}.amazonaws.com/${path}`;
  }
  return path;
}

// Export default configuration
export default config;
