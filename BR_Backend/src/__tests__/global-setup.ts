import { config } from 'dotenv';
import { join } from 'path';
import { logger } from '../config/logger';

// Load test environment variables
config({ path: join(process.cwd(), 'env.test') });

// Global test setup
async function globalSetup(): Promise<void> {
  try {
    logger.info('🚀 Starting global test setup...');
    
    // Set test environment
    process.env.NODE_ENV = 'test';
    process.env.CI = 'true';
    
    // Create necessary directories
    const fs = require('fs');
    const dirs = ['logs', 'coverage', 'test-results'];
    
    for (const dir of dirs) {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    }
    
    // Set test timeouts
    jest.setTimeout(30000);
    
    // Global test configuration
    global.testConfig = {
      baseUrl: 'http://localhost:3001',
      timeout: 30000,
      retries: 3
    };
    
    logger.info('✅ Global test setup completed');
  } catch (error) {
    logger.error('❌ Global test setup failed:', error);
    throw error;
  }
}

export default globalSetup;
