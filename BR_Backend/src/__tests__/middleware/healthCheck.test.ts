import { Request, Response } from 'express';
import {
  basicHealthCheck,
  detailedHealthCheck,
  readinessCheck,
  livenessCheck,
  metrics,
  healthCheckMiddleware,
} from '../../middleware/healthCheck';

// Mock the database health check
jest.mock('../../config/database', () => ({
  checkDatabaseHealth: jest.fn(),
}));

// Mock the redis manager
jest.mock('../../config/redis', () => ({
  redisManager: {
    healthCheck: jest.fn(),
  },
}));

import { checkDatabaseHealth } from '../../config/database';
import { redisManager } from '../../config/redis';

describe('Health Check Middleware', () => {
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;

  beforeEach(() => {
    mockRequest = {
      path: '/health',
      method: 'GET',
      ip: '127.0.0.1',
    };
    mockResponse = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };
    
    // Reset mocks
    jest.clearAllMocks();
    
    // Mock process methods
    jest.spyOn(process, 'uptime').mockReturnValue(3600); // 1 hour
    jest.spyOn(process, 'memoryUsage').mockReturnValue({
      heapUsed: 50 * 1024 * 1024, // 50MB
      heapTotal: 100 * 1024 * 1024, // 100MB
      external: 10 * 1024 * 1024, // 10MB
      rss: 80 * 1024 * 1024, // 80MB
    });
    jest.spyOn(process, 'cpuUsage').mockReturnValue({
      user: 1000000, // 1 second
      system: 500000, // 0.5 seconds
    });
    
    // Mock environment variables
    process.env.npm_package_version = '1.0.0';
    process.env.NODE_ENV = 'development';
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('basicHealthCheck', () => {
    test('should return basic health status', () => {
      basicHealthCheck(mockRequest as Request, mockResponse as Response);
      
      expect(mockResponse.json).toHaveBeenCalledWith({
        status: 'healthy',
        timestamp: expect.any(String),
        uptime: 3600,
        version: '1.0.0',
        environment: 'development',
        checks: {
          database: {
            status: 'healthy',
            responseTime: 0,
          },
          redis: {
            status: 'healthy',
            responseTime: 0,
          },
          memory: {
            status: 'healthy',
            used: 50,
            total: 100,
            percentage: 50,
          },
          disk: {
            status: 'healthy',
            used: 0,
            total: 0,
            percentage: 0,
          },
        },
      });
    });

    test('should mark memory as unhealthy when usage is high', () => {
      jest.spyOn(process, 'memoryUsage').mockReturnValue({
        heapUsed: 95 * 1024 * 1024, // 95MB
        heapTotal: 100 * 1024 * 1024, // 100MB
        external: 10 * 1024 * 1024,
        rss: 80 * 1024 * 1024,
      });
      
      basicHealthCheck(mockRequest as Request, mockResponse as Response);
      
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          status: 'degraded',
          checks: expect.objectContaining({
            memory: expect.objectContaining({
              status: 'unhealthy',
              percentage: 95,
            }),
          }),
        })
      );
    });
  });

  describe('detailedHealthCheck', () => {
    test('should return detailed health status when all services are healthy', async () => {
      (checkDatabaseHealth as jest.Mock).mockResolvedValue(true);
      (redisManager.healthCheck as jest.Mock).mockResolvedValue(true);
      
      await detailedHealthCheck(mockRequest as Request, mockResponse as Response);
      
      expect(mockResponse.status).toHaveBeenCalledWith(200);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          status: 'healthy',
          timestamp: expect.any(String),
          uptime: 3600,
          version: '1.0.0',
          environment: 'development',
          responseTime: expect.any(Number),
          checks: {
            database: {
              status: 'healthy',
              responseTime: expect.any(Number),
            },
            redis: {
              status: 'healthy',
              responseTime: expect.any(Number),
            },
            memory: {
              status: 'healthy',
              used: 50,
              total: 100,
              percentage: 50,
            },
            disk: {
              status: 'healthy',
              used: 0,
              total: 0,
              percentage: 0,
            },
          },
        })
      );
    });

    test('should return unhealthy status when database is down', async () => {
      (checkDatabaseHealth as jest.Mock).mockResolvedValue(false);
      (redisManager.healthCheck as jest.Mock).mockResolvedValue(true);
      
      await detailedHealthCheck(mockRequest as Request, mockResponse as Response);
      
      expect(mockResponse.status).toHaveBeenCalledWith(503);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          status: 'unhealthy',
          checks: expect.objectContaining({
            database: expect.objectContaining({
              status: 'unhealthy',
              error: 'Database connection failed',
            }),
          }),
        })
      );
    });

    test('should return unhealthy status when Redis is down', async () => {
      (checkDatabaseHealth as jest.Mock).mockResolvedValue(true);
      (redisManager.healthCheck as jest.Mock).mockResolvedValue(false);
      
      await detailedHealthCheck(mockRequest as Request, mockResponse as Response);
      
      expect(mockResponse.status).toHaveBeenCalledWith(503);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          status: 'unhealthy',
          checks: expect.objectContaining({
            redis: expect.objectContaining({
              status: 'unhealthy',
              error: 'Redis connection failed',
            }),
          }),
        })
      );
    });

    test('should return degraded status when memory usage is high', async () => {
      (checkDatabaseHealth as jest.Mock).mockResolvedValue(true);
      (redisManager.healthCheck as jest.Mock).mockResolvedValue(true);
      
      jest.spyOn(process, 'memoryUsage').mockReturnValue({
        heapUsed: 85 * 1024 * 1024, // 85MB
        heapTotal: 100 * 1024 * 1024, // 100MB
        external: 10 * 1024 * 1024,
        rss: 80 * 1024 * 1024,
      });
      
      await detailedHealthCheck(mockRequest as Request, mockResponse as Response);
      
      expect(mockResponse.status).toHaveBeenCalledWith(200);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          status: 'degraded',
          checks: expect.objectContaining({
            memory: expect.objectContaining({
              status: 'unhealthy',
              percentage: 85,
            }),
          }),
        })
      );
    });

    test('should return degraded status when response time is slow', async () => {
      (checkDatabaseHealth as jest.Mock).mockResolvedValue(true);
      (redisManager.healthCheck as jest.Mock).mockResolvedValue(true);
      
      // Mock slow response time
      jest.spyOn(Date, 'now')
        .mockReturnValueOnce(1000) // start time
        .mockReturnValueOnce(7000); // end time (6 seconds later)
      
      await detailedHealthCheck(mockRequest as Request, mockResponse as Response);
      
      expect(mockResponse.status).toHaveBeenCalledWith(200);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          status: 'degraded',
          responseTime: 6000,
        })
      );
    });

    test('should handle errors gracefully', async () => {
      (checkDatabaseHealth as jest.Mock).mockRejectedValue(new Error('Database error'));
      
      await detailedHealthCheck(mockRequest as Request, mockResponse as Response);
      
      expect(mockResponse.status).toHaveBeenCalledWith(503);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          status: 'unhealthy',
          error: 'Database error',
        })
      );
    });
  });

  describe('readinessCheck', () => {
    test('should return ready status when all services are healthy', async () => {
      (checkDatabaseHealth as jest.Mock).mockResolvedValue(true);
      (redisManager.healthCheck as jest.Mock).mockResolvedValue(true);
      
      await readinessCheck(mockRequest as Request, mockResponse as Response);
      
      expect(mockResponse.status).toHaveBeenCalledWith(200);
      expect(mockResponse.json).toHaveBeenCalledWith({
        status: 'ready',
        timestamp: expect.any(String),
        checks: {
          database: 'ready',
          redis: 'ready',
        },
      });
    });

    test('should return not ready status when database is down', async () => {
      (checkDatabaseHealth as jest.Mock).mockResolvedValue(false);
      (redisManager.healthCheck as jest.Mock).mockResolvedValue(true);
      
      await readinessCheck(mockRequest as Request, mockResponse as Response);
      
      expect(mockResponse.status).toHaveBeenCalledWith(503);
      expect(mockResponse.json).toHaveBeenCalledWith({
        status: 'not ready',
        timestamp: expect.any(String),
        checks: {
          database: 'not ready',
          redis: 'ready',
        },
      });
    });

    test('should return not ready status when Redis is down', async () => {
      (checkDatabaseHealth as jest.Mock).mockResolvedValue(true);
      (redisManager.healthCheck as jest.Mock).mockResolvedValue(false);
      
      await readinessCheck(mockRequest as Request, mockResponse as Response);
      
      expect(mockResponse.status).toHaveBeenCalledWith(503);
      expect(mockResponse.json).toHaveBeenCalledWith({
        status: 'not ready',
        timestamp: expect.any(String),
        checks: {
          database: 'ready',
          redis: 'not ready',
        },
      });
    });

    test('should handle errors gracefully', async () => {
      (checkDatabaseHealth as jest.Mock).mockRejectedValue(new Error('Service error'));
      
      await readinessCheck(mockRequest as Request, mockResponse as Response);
      
      expect(mockResponse.status).toHaveBeenCalledWith(503);
      expect(mockResponse.json).toHaveBeenCalledWith({
        status: 'not ready',
        timestamp: expect.any(String),
        error: 'Readiness check failed',
      });
    });
  });

  describe('livenessCheck', () => {
    test('should return alive status for healthy process', () => {
      livenessCheck(mockRequest as Request, mockResponse as Response);
      
      expect(mockResponse.status).toHaveBeenCalledWith(200);
      expect(mockResponse.json).toHaveBeenCalledWith({
        status: 'alive',
        uptime: 3600,
        memoryUsage: 50,
        timestamp: expect.any(String),
      });
    });

    test('should return starting status for new process', () => {
      jest.spyOn(process, 'uptime').mockReturnValue(5); // 5 seconds
      
      livenessCheck(mockRequest as Request, mockResponse as Response);
      
      expect(mockResponse.status).toHaveBeenCalledWith(503);
      expect(mockResponse.json).toHaveBeenCalledWith({
        status: 'starting',
        uptime: 5,
        timestamp: expect.any(String),
      });
    });

    test('should return unhealthy status for high memory usage', () => {
      jest.spyOn(process, 'memoryUsage').mockReturnValue({
        heapUsed: 98 * 1024 * 1024, // 98MB
        heapTotal: 100 * 1024 * 1024, // 100MB
        external: 10 * 1024 * 1024,
        rss: 80 * 1024 * 1024,
      });
      
      livenessCheck(mockRequest as Request, mockResponse as Response);
      
      expect(mockResponse.status).toHaveBeenCalledWith(503);
      expect(mockResponse.json).toHaveBeenCalledWith({
        status: 'unhealthy',
        uptime: 3600,
        memoryUsage: 98,
        timestamp: expect.any(String),
      });
    });
  });

  describe('metrics', () => {
    test('should return process and system metrics', () => {
      metrics(mockRequest as Request, mockResponse as Response);
      
      expect(mockResponse.json).toHaveBeenCalledWith({
        timestamp: expect.any(String),
        process: {
          uptime: 3600,
          memory: {
            heapUsed: 50,
            heapTotal: 100,
            external: 10,
            rss: 80,
          },
          cpu: {
            user: 1000,
            system: 500,
          },
        },
        system: {
          platform: process.platform,
          arch: process.arch,
          nodeVersion: process.version,
          pid: process.pid,
        },
      });
    });
  });

  describe('healthCheckMiddleware exports', () => {
    test('should export all health check functions', () => {
      expect(healthCheckMiddleware.basic).toBeDefined();
      expect(healthCheckMiddleware.detailed).toBeDefined();
      expect(healthCheckMiddleware.readiness).toBeDefined();
      expect(healthCheckMiddleware.liveness).toBeDefined();
      expect(healthCheckMiddleware.metrics).toBeDefined();
      
      expect(typeof healthCheckMiddleware.basic).toBe('function');
      expect(typeof healthCheckMiddleware.detailed).toBe('function');
      expect(typeof healthCheckMiddleware.readiness).toBe('function');
      expect(typeof healthCheckMiddleware.liveness).toBe('function');
      expect(typeof healthCheckMiddleware.metrics).toBe('function');
    });
  });

  describe('Environment-specific behavior', () => {
    test('should handle missing npm package version', () => {
      delete process.env.npm_package_version;
      
      basicHealthCheck(mockRequest as Request, mockResponse as Response);
      
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          version: '1.0.0',
        })
      );
    });

    test('should handle missing NODE_ENV', () => {
      delete process.env.NODE_ENV;
      
      basicHealthCheck(mockRequest as Request, mockResponse as Response);
      
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          environment: 'development',
        })
      );
    });
  });
});
