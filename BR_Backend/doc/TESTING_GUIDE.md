# Book Review Backend - Testing Guide

## Table of Contents

1. [Overview](#overview)
2. [Testing Strategy](#testing-strategy)
3. [Test Types](#test-types)
4. [Running Tests](#running-tests)
5. [Test Configuration](#test-configuration)
6. [Test Utilities](#test-utilities)
7. [Writing Tests](#writing-tests)
8. [Test Coverage](#test-coverage)
9. [Continuous Integration](#continuous-integration)
10. [Troubleshooting](#troubleshooting)

## Overview

This guide covers comprehensive testing for the Book Review Backend application. The testing infrastructure is designed to ensure code quality, reliability, and maintainability through multiple testing layers.

## Testing Strategy

### Testing Pyramid
```
    /\
   /  \     E2E Tests (Few)
  /____\    Integration Tests (Some)
 /      \   Unit Tests (Many)
/________\  Component Tests (Many)
```

### Testing Principles
- **Test First**: Write tests before or alongside code
- **Comprehensive Coverage**: Aim for 80%+ code coverage
- **Fast Execution**: Unit tests should run in milliseconds
- **Isolation**: Tests should not depend on external services
- **Maintainability**: Tests should be easy to understand and modify

## Test Types

### 1. Unit Tests
- **Purpose**: Test individual functions and methods in isolation
- **Location**: `src/**/__tests__/*.test.ts`
- **Execution Time**: < 100ms per test
- **Coverage**: Business logic, utilities, helpers

### 2. Integration Tests
- **Purpose**: Test interactions between components
- **Location**: `src/**/__tests__/integration/*.test.ts`
- **Execution Time**: < 1s per test
- **Coverage**: Database operations, external API calls

### 3. Middleware Tests
- **Purpose**: Test Express middleware functions
- **Location**: `src/**/__tests__/middleware/*.test.ts`
- **Execution Time**: < 500ms per test
- **Coverage**: Authentication, validation, error handling

### 4. Service Tests
- **Purpose**: Test business logic services
- **Location**: `src/**/__tests__/services/*.test.ts`
- **Execution Time**: < 1s per test
- **Coverage**: Data processing, business rules

### 5. Route Tests
- **Purpose**: Test API endpoints
- **Location**: `src/**/__tests__/routes/*.test.ts`
- **Execution Time**: < 2s per test
- **Coverage**: Request/response handling, status codes

### 6. End-to-End Tests
- **Purpose**: Test complete user workflows
- **Location**: `src/**/__tests__/e2e/*.test.ts`
- **Execution Time**: < 10s per test
- **Coverage**: Full application flow

## Running Tests

### Prerequisites
```bash
# Install dependencies
npm install

# Ensure test environment is set up
cp env.test .env.test
```

### Test Commands

#### Run All Tests
```bash
# With coverage
npm run test:coverage

# Without coverage
npm test
```

#### Run Specific Test Types
```bash
# Unit tests only
npm run test:unit

# Middleware tests only
npm run test:middleware

# Service tests only
npm run test:services

# Route tests only
npm run test:routes

# Integration tests only
npm run test:integration

# E2E tests only
npm run test:e2e
```

#### Run Tests with Docker
```bash
# From root directory
./scripts/run-backend-tests.sh --docker

# From backend directory
./scripts/test-runner.sh --all
```

#### Run Tests Locally
```bash
# From root directory
./scripts/run-backend-tests.sh --local

# From backend directory
./scripts/test-runner.sh --all
```

#### Run Specific Test File
```bash
# Run specific test file
npm test -- src/__tests__/middleware/auth.test.ts

# Run tests matching pattern
npm test -- --testNamePattern="auth"
```

#### Watch Mode
```bash
# Run tests in watch mode
npm run test:watch

# Run specific tests in watch mode
npm run test:watch -- --testNamePattern="auth"
```

### Test Runner Scripts

#### Root Level Script
```bash
# Run all backend tests with Docker
./scripts/run-backend-tests.sh --docker

# Run specific test category
./scripts/run-backend-tests.sh --category unit

# Run tests with database
./scripts/run-backend-tests.sh --with-db

# Show coverage report
./scripts/run-backend-tests.sh --coverage

# Clean test artifacts
./scripts/run-backend-tests.sh --clean
```

#### Backend Level Script
```bash
# Run all tests
./scripts/test-runner.sh --all

# Run specific test types
./scripts/test-runner.sh --unit
./scripts/test-runner.sh --middleware
./scripts/test-runner.sh --services

# Run tests with database
./scripts/test-runner.sh --with-db

# Run specific test file
./scripts/test-runner.sh --specific src/__tests__/auth.test.ts
```

## Test Configuration

### Jest Configuration
- **Main Config**: `jest.config.js`
- **Test Config**: `jest.config.test.js`
- **Test Environment**: Node.js
- **Coverage Threshold**: 80%
- **Test Timeout**: 30 seconds

### TypeScript Configuration
- **Main Config**: `tsconfig.json`
- **Test Config**: `tsconfig.test.json`
- **Target**: ES2020
- **Module**: CommonJS

### Environment Configuration
- **Test Environment**: `env.test`
- **Test Database**: PostgreSQL on port 5433
- **Test Redis**: Redis on port 6380
- **Test Port**: 3001

### Docker Configuration
- **Test Compose**: `docker-compose.test.yml`
- **Test Dockerfile**: `Dockerfile.test`
- **Test Nginx**: `nginx.test.conf`

## Test Utilities

### Test Setup Files
- **Global Setup**: `src/__tests__/global-setup.ts`
- **Global Teardown**: `src/__tests__/global-teardown.ts`
- **Test Setup**: `src/__tests__/setup.ts`
- **Test Sequencer**: `src/__tests__/test-sequencer.js`

### Utility Functions
```typescript
import {
  createMockRequest,
  createMockResponse,
  createMockNext,
  testUsers,
  testBooks,
  testReviews,
  databaseUtils,
  redisUtils,
  jwtUtils,
  validationUtils,
  httpUtils
} from '../utils/test-utils';
```

### Mock Data
- **Users**: Admin, regular user, moderator
- **Books**: Fiction, non-fiction
- **Reviews**: Positive, negative
- **Comments**: Various types

## Writing Tests

### Test Structure
```typescript
import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';

describe('Feature Name', () => {
  beforeEach(() => {
    // Setup before each test
  });

  afterEach(() => {
    // Cleanup after each test
  });

  describe('Method Name', () => {
    it('should do something when condition is met', () => {
      // Arrange
      const input = 'test';
      
      // Act
      const result = someFunction(input);
      
      // Assert
      expect(result).toBe('expected');
    });

    it('should handle error cases', () => {
      // Arrange
      const invalidInput = null;
      
      // Act & Assert
      expect(() => someFunction(invalidInput)).toThrow('Invalid input');
    });
  });
});
```

### Testing Patterns

#### Mocking
```typescript
// Mock external dependencies
jest.mock('../../config/redis');
jest.mock('../../config/logger');

// Mock functions
const mockFunction = jest.fn().mockReturnValue('mocked value');
const mockAsyncFunction = jest.fn().mockResolvedValue('mocked async value');
```

#### Testing Async Code
```typescript
it('should handle async operations', async () => {
  // Arrange
  const input = 'test';
  
  // Act
  const result = await asyncFunction(input);
  
  // Assert
  expect(result).toBe('expected');
});
```

#### Testing Error Handling
```typescript
it('should handle errors gracefully', async () => {
  // Arrange
  const error = new Error('Test error');
  jest.spyOn(someService, 'method').mockRejectedValue(error);
  
  // Act & Assert
  await expect(handler()).rejects.toThrow('Test error');
});
```

#### Testing Middleware
```typescript
it('should call next() when validation passes', () => {
  // Arrange
  const req = createMockRequest({ body: validData });
  const res = createMockResponse();
  const next = createMockNext();
  
  // Act
  validationMiddleware(req, res, next);
  
  // Assert
  expect(next).toHaveBeenCalled();
  expect(res.status).not.toHaveBeenCalled();
});
```

### Best Practices

1. **Test Naming**: Use descriptive test names that explain the scenario
2. **Arrange-Act-Assert**: Structure tests in three clear sections
3. **One Assertion Per Test**: Keep tests focused on a single behavior
4. **Test Isolation**: Ensure tests don't affect each other
5. **Mock External Dependencies**: Don't rely on external services in unit tests
6. **Use Test Utilities**: Leverage the provided test utilities for consistency

## Test Coverage

### Coverage Reports
- **HTML Report**: `coverage/lcov-report/index.html`
- **LCOV Report**: `coverage/lcov.info`
- **JSON Summary**: `coverage/coverage-summary.json`

### Coverage Thresholds
```javascript
coverageThreshold: {
  global: {
    branches: 80,
    functions: 80,
    lines: 80,
    statements: 80
  }
}
```

### Viewing Coverage
```bash
# Open HTML report
open coverage/lcov-report/index.html

# View in browser
# http://localhost:8080 (when running with Docker)
```

## Continuous Integration

### GitHub Actions
```yaml
name: Backend Tests
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
      - run: npm ci
      - run: npm run test:coverage
```

### Pre-commit Hooks
```json
{
  "husky": {
    "hooks": {
      "pre-commit": "npm run test:unit",
      "pre-push": "npm run test:coverage"
    }
  }
}
```

## Troubleshooting

### Common Issues

#### Tests Failing
```bash
# Check test output
npm test -- --verbose

# Run specific failing test
npm test -- --testNamePattern="failing test name"

# Check test environment
echo $NODE_ENV
```

#### Database Connection Issues
```bash
# Check if test database is running
docker ps | grep postgres_test

# Restart test services
docker-compose -f docker-compose.test.yml restart

# Check database logs
docker-compose -f docker-compose.test.yml logs postgres_test
```

#### Redis Connection Issues
```bash
# Check if test Redis is running
docker ps | grep redis_test

# Restart Redis service
docker-compose -f docker-compose.test.yml restart redis_test

# Check Redis logs
docker-compose -f docker-compose.test.yml logs redis_test
```

#### Coverage Issues
```bash
# Clean coverage directory
rm -rf coverage/

# Regenerate coverage
npm run test:coverage

# Check coverage thresholds
npm run test:coverage -- --coverageThreshold
```

#### Performance Issues
```bash
# Run tests with performance profiling
npm test -- --verbose --detectOpenHandles

# Check for memory leaks
npm test -- --runInBand --logHeapUsage
```

### Debug Mode
```bash
# Run tests in debug mode
NODE_OPTIONS="--inspect-brk" npm test

# Run specific test in debug mode
NODE_OPTIONS="--inspect-brk" npm test -- --testNamePattern="debug test"
```

### Logging
```bash
# Enable debug logging
DEBUG=* npm test

# Enable specific debug categories
DEBUG=jest:*,test:* npm test
```

## Additional Resources

### Documentation
- [Jest Documentation](https://jestjs.io/docs/getting-started)
- [Testing Best Practices](https://github.com/goldbergyoni/javascript-testing-best-practices)
- [Node.js Testing](https://nodejs.org/en/docs/guides/testing-and-debugging/)

### Tools
- [Jest](https://jestjs.io/) - Testing framework
- [Supertest](https://github.com/visionmedia/supertest) - HTTP testing
- [Faker](https://fakerjs.dev/) - Test data generation
- [Testcontainers](https://testcontainers.org/) - Integration testing

### Examples
- See existing test files in `src/**/__tests__/` for examples
- Check `src/__tests__/utils/test-utils.ts` for utility functions
- Review middleware tests for Express.js testing patterns

---

**Note**: This testing guide is a living document. Update it as the testing infrastructure evolves and new patterns emerge.
