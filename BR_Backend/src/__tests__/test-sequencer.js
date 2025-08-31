const TestSequencer = require('@jest/test-sequencer').default;
const path = require('path');

class CustomTestSequencer extends TestSequencer {
  sort(tests) {
    // Define test execution order
    const testOrder = [
      // 1. Configuration and setup tests first
      'config',
      'environment',
      'logger',
      
      // 2. Database and Redis tests
      'database',
      'redis',
      
      // 3. Middleware tests
      'middleware',
      'errorHandler',
      'validation',
      'auth',
      'security',
      'healthCheck',
      
      // 4. Utility and helper tests
      'utils',
      'helpers',
      
      // 5. Service tests
      'services',
      
      // 6. Route tests
      'routes',
      
      // 7. Integration tests
      'integration',
      
      // 8. E2E tests last
      'e2e'
    ];
    
    return tests.sort((testA, testB) => {
      const pathA = testA.path;
      const pathB = testB.path;
      
      // Get the test category from the path
      const getTestCategory = (testPath) => {
        const relativePath = path.relative(process.cwd(), testPath);
        const pathParts = relativePath.split(path.sep);
        
        // Look for test category in path
        for (const part of pathParts) {
          if (testOrder.includes(part)) {
            return part;
          }
        }
        
        // Default category based on file location
        if (relativePath.includes('__tests__')) {
          const testDir = pathParts[pathParts.indexOf('__tests__') + 1];
          return testDir || 'other';
        }
        
        return 'other';
      };
      
      const categoryA = getTestCategory(pathA);
      const categoryB = getTestCategory(pathB);
      
      const indexA = testOrder.indexOf(categoryA);
      const indexB = testOrder.indexOf(categoryB);
      
      // If both categories are in the order list, sort by their index
      if (indexA !== -1 && indexB !== -1) {
        return indexA - indexB;
      }
      
      // If only one is in the order list, prioritize it
      if (indexA !== -1) return -1;
      if (indexB !== -1) return 1;
      
      // If neither is in the order list, sort alphabetically
      return pathA.localeCompare(pathB);
    });
  }
}

module.exports = CustomTestSequencer;
