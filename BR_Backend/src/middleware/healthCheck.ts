import { Request, Response, NextFunction } from 'express';
import { checkDatabaseHealth } from '../config/database';
import { redisManager } from '../config/redis';
import { logger } from '../config/logger';

// Health check response interface
interface HealthCheckResponse {
  status: 'healthy' | 'unhealthy' | 'degraded';
  timestamp: string;
  uptime: number;
  version: string;
  environment: string;
  checks: {
    database: {
      status: 'healthy' | 'unhealthy';
      responseTime: number;
      error?: string;
    };
    redis: {
      status: 'healthy' | 'unhealthy';
      responseTime: number;
      error?: string;
    };
    memory: {
      status: 'healthy' | 'unhealthy';
      used: number;
      total: number;
      percentage: number;
    };
    disk: {
      status: 'healthy' | 'unhealthy';
      used: number;
      total: number;
      percentage: number;
    };
  };
}

// Basic health check (lightweight)
export const basicHealthCheck = (req: Request, res: Response): void => {
  const uptime = process.uptime();
  const memoryUsage = process.memoryUsage();
  
  const response: HealthCheckResponse = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: Math.floor(uptime),
    version: process.env['npm_package_version'] || '1.0.0',
    environment: process.env['NODE_ENV'] || 'development',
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
        used: Math.round(memoryUsage.heapUsed / 1024 / 1024),
        total: Math.round(memoryUsage.heapTotal / 1024 / 1024),
        percentage: Math.round((memoryUsage.heapUsed / memoryUsage.heapTotal) * 100),
      },
      disk: {
        status: 'healthy',
        used: 0,
        total: 0,
        percentage: 0,
      },
    },
  };

  // Check memory usage
  if (response.checks.memory.percentage > 90) {
    response.checks.memory.status = 'unhealthy';
    response.status = 'degraded';
  }

  res.status(200).json(response);
};

// Detailed health check (comprehensive)
export const detailedHealthCheck = async (req: Request, res: Response): Promise<void> => {
  const startTime = Date.now();
  const uptime = process.uptime();
  const memoryUsage = process.memoryUsage();
  
  const response: HealthCheckResponse = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: Math.floor(uptime),
    version: process.env['npm_package_version'] || '1.0.0',
    environment: process.env['NODE_ENV'] || 'development',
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
        used: Math.round(memoryUsage.heapUsed / 1024 / 1024),
        total: Math.round(memoryUsage.heapTotal / 1024 / 1024),
        percentage: Math.round((memoryUsage.heapUsed / memoryUsage.heapTotal) * 100),
      },
      disk: {
        status: 'healthy',
        used: 0,
        total: 0,
        percentage: 0,
      },
    },
  };

  try {
    // Check database health
    const dbStartTime = Date.now();
    const dbHealthy = await checkDatabaseHealth();
    const dbResponseTime = Date.now() - dbStartTime;
    
    response.checks.database.responseTime = dbResponseTime;
    if (!dbHealthy) {
      response.checks.database.status = 'unhealthy';
      response.checks.database.error = 'Database connection failed';
      response.status = 'unhealthy';
    }

    // Check Redis health
    const redisStartTime = Date.now();
    const redisHealthy = await redisManager.healthCheck();
    const redisResponseTime = Date.now() - redisStartTime;
    
    response.checks.redis.responseTime = redisResponseTime;
    if (!redisHealthy) {
      response.checks.redis.status = 'unhealthy';
      response.checks.redis.error = 'Redis connection failed';
      response.status = 'unhealthy';
    }

    // Check memory usage
    if (response.checks.memory.percentage > 90) {
      response.checks.memory.status = 'unhealthy';
      if (response.status === 'healthy') response.status = 'degraded';
    } else if (response.checks.memory.percentage > 80) {
      response.checks.memory.status = 'unhealthy';
      if (response.status === 'healthy') response.status = 'degraded';
    }

    // Check response time
    const totalResponseTime = Date.now() - startTime;
    if (totalResponseTime > 5000) { // 5 seconds threshold
      if (response.status === 'healthy') response.status = 'degraded';
    }

    // Set appropriate HTTP status
    const httpStatus = response.status === 'healthy' ? 200 : response.status === 'degraded' ? 200 : 503;
    
    res.status(httpStatus).json({
      ...response,
      responseTime: totalResponseTime,
    });

  } catch (error) {
    logger.error('Health check failed:', error);
    
    response.status = 'unhealthy';
    response.checks.database.status = 'unhealthy';
    response.checks.database.error = 'Health check failed';
    
    res.status(503).json({
      ...response,
      responseTime: Date.now() - startTime,
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

// Readiness check (for Kubernetes readiness probe)
export const readinessCheck = async (req: Request, res: Response): Promise<void> => {
  try {
    // Check if the application is ready to receive traffic
    const dbHealthy = await checkDatabaseHealth();
    const redisHealthy = await redisManager.healthCheck();
    
    if (dbHealthy && redisHealthy) {
      res.status(200).json({
        status: 'ready',
        timestamp: new Date().toISOString(),
        checks: {
          database: 'ready',
          redis: 'ready',
        },
      });
    } else {
      res.status(503).json({
        status: 'not ready',
        timestamp: new Date().toISOString(),
        checks: {
          database: dbHealthy ? 'ready' : 'not ready',
          redis: redisHealthy ? 'ready' : 'not ready',
        },
      });
    }
  } catch (error) {
    logger.error('Readiness check failed:', error);
    res.status(503).json({
      status: 'not ready',
      timestamp: new Date().toISOString(),
      error: 'Readiness check failed',
    });
  }
};

// Liveness check (for Kubernetes liveness probe)
export const livenessCheck = (req: Request, res: Response): void => {
  // Simple check to see if the process is alive
  const uptime = process.uptime();
  const memoryUsage = process.memoryUsage();
  
  // Check if process has been running for at least 10 seconds
  if (uptime < 10) {
    res.status(503).json({
      status: 'starting',
      uptime: Math.floor(uptime),
      timestamp: new Date().toISOString(),
    });
    return;
  }
  
  // Check memory usage
  const memoryPercentage = (memoryUsage.heapUsed / memoryUsage.heapTotal) * 100;
  if (memoryPercentage > 95) {
    res.status(503).json({
      status: 'unhealthy',
      uptime: Math.floor(uptime),
      memoryUsage: Math.round(memoryPercentage),
      timestamp: new Date().toISOString(),
    });
    return;
  }
  
  res.status(200).json({
    status: 'alive',
    uptime: Math.floor(uptime),
    memoryUsage: Math.round(memoryPercentage),
    timestamp: new Date().toISOString(),
  });
};

// Metrics endpoint for monitoring
export const metrics = (req: Request, res: Response): void => {
  const memoryUsage = process.memoryUsage();
  const cpuUsage = process.cpuUsage();
  
  const metrics = {
    timestamp: new Date().toISOString(),
    process: {
      uptime: process.uptime(),
      memory: {
        heapUsed: Math.round(memoryUsage.heapUsed / 1024 / 1024),
        heapTotal: Math.round(memoryUsage.heapTotal / 1024 / 1024),
        external: Math.round(memoryUsage.external / 1024 / 1024),
        rss: Math.round(memoryUsage.rss / 1024 / 1024),
      },
      cpu: {
        user: Math.round(cpuUsage.user / 1000), // Convert to milliseconds
        system: Math.round(cpuUsage.system / 1000),
      },
    },
    system: {
      platform: process.platform,
      arch: process.arch,
      nodeVersion: process.version,
      pid: process.pid,
    },
  };
  
  res.status(200).json(metrics);
};

// Health check middleware for routes
export const healthCheckMiddleware = {
  basic: basicHealthCheck,
  detailed: detailedHealthCheck,
  readiness: readinessCheck,
  liveness: livenessCheck,
  metrics: metrics,
};
