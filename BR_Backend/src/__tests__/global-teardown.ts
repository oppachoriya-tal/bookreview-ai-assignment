import { logger } from '../config/logger';

// Global test teardown
async function globalTeardown(): Promise<void> {
  try {
    logger.info('🧹 Starting global test teardown...');
    
    // Clean up test data
    await cleanupTestData();
    
    // Clean up temporary files
    await cleanupTempFiles();
    
    // Reset environment
    process.env.NODE_ENV = 'development';
    delete process.env.CI;
    
    logger.info('✅ Global test teardown completed');
  } catch (error) {
    logger.error('❌ Global test teardown failed:', error);
    // Don't throw error during teardown
  }
}

// Clean up test data
async function cleanupTestData(): Promise<void> {
  try {
    // This would typically clean up test database records
    // For now, we'll just log the cleanup
    logger.info('Cleaning up test data...');
    
    // In a real implementation, you might:
    // - Clear test database tables
    // - Remove test files
    // - Clean up Redis test data
    // - Reset test environment variables
    
  } catch (error) {
    logger.warn('Warning: Test data cleanup failed:', error);
  }
}

// Clean up temporary files
async function cleanupTempFiles(): Promise<void> {
  try {
    const fs = require('fs');
    const path = require('path');
    
    // Clean up test-specific directories
    const testDirs = ['test-results', 'coverage'];
    
    for (const dir of testDirs) {
      if (fs.existsSync(dir)) {
        const files = fs.readdirSync(dir);
        for (const file of files) {
          const filePath = path.join(dir, file);
          if (fs.statSync(filePath).isFile()) {
            fs.unlinkSync(filePath);
          }
        }
      }
    }
    
    logger.info('Temporary files cleaned up');
  } catch (error) {
    logger.warn('Warning: Temporary file cleanup failed:', error);
  }
}

export default globalTeardown;
