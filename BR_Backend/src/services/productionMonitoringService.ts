import { PrismaClient } from '@prisma/client';
import { redisManager } from '../config/redis';
import { logger } from '../config/logger';
import { config } from '../config/environment';
import { EventEmitter } from 'events';
import { v4 as uuidv4 } from 'uuid';

const prisma = new PrismaClient();

export interface MonitoringAlert {
  id: string;
  name: string;
  description: string;
  severity: 'info' | 'warning' | 'error' | 'critical';
  status: 'active' | 'acknowledged' | 'resolved' | 'suppressed';
  source: string;
  metric: string;
  threshold: number;
  currentValue: number;
  condition: 'gt' | 'lt' | 'gte' | 'lte' | 'eq' | 'ne';
  triggeredAt: Date;
  acknowledgedAt?: Date;
  resolvedAt?: Date;
  acknowledgedBy?: string;
  metadata: Record<string, any>;
}

export interface MonitoringMetric {
  id: string;
  name: string;
  value: number;
  unit: string;
  timestamp: Date;
  labels: Record<string, string>;
  source: string;
  type: 'counter' | 'gauge' | 'histogram' | 'summary';
  metadata: Record<string, any>;
}

export interface SystemMetrics {
  timestamp: Date;
  cpu: {
    usage: number;
    load: number;
    cores: number;
    temperature?: number;
  };
  memory: {
    total: number;
    used: number;
    available: number;
    swap: {
      total: number;
      used: number;
      available: number;
    };
  };
  disk: {
    total: number;
    used: number;
    available: number;
    io: {
      read: number;
      write: number;
    };
  };
  network: {
    bytesIn: number;
    bytesOut: number;
    packetsIn: number;
    packetsOut: number;
    connections: number;
  };
  processes: {
    total: number;
    running: number;
    sleeping: number;
    stopped: number;
    zombie: number;
  };
}

export interface ApplicationMetrics {
  timestamp: Date;
  requests: {
    total: number;
    successful: number;
    failed: number;
    rate: number; // requests per second
  };
  responseTime: {
    average: number;
    median: number;
    p90: number;
    p95: number;
    p99: number;
    max: number;
  };
  errors: {
    total: number;
    rate: number;
    byType: Record<string, number>;
    byEndpoint: Record<string, number>;
  };
  throughput: {
    requestsPerSecond: number;
    bytesPerSecond: number;
    concurrentUsers: number;
  };
  availability: {
    uptime: number;
    downtime: number;
    percentage: number;
  };
}

export interface DatabaseMetrics {
  timestamp: Date;
  connections: {
    active: number;
    idle: number;
    max: number;
    waiting: number;
  };
  queries: {
    total: number;
    slow: number;
    failed: number;
    averageTime: number;
  };
  performance: {
    cacheHitRatio: number;
    indexUsage: number;
    tableScans: number;
    deadlocks: number;
  };
  storage: {
    size: number;
    growth: number;
    fragmentation: number;
  };
}

export interface CacheMetrics {
  timestamp: Date;
  memory: {
    used: number;
    peak: number;
    available: number;
    evicted: number;
  };
  operations: {
    hits: number;
    misses: number;
    hitRatio: number;
    total: number;
  };
  performance: {
    averageLatency: number;
    maxLatency: number;
    throughput: number;
  };
  keys: {
    total: number;
    expired: number;
    evicted: number;
  };
}

export interface ExternalServiceMetrics {
  timestamp: Date;
  service: string;
  endpoint: string;
  status: 'healthy' | 'degraded' | 'unhealthy' | 'unknown';
  responseTime: number;
  availability: number;
  errors: {
    total: number;
    rate: number;
    lastError?: string;
  };
  throughput: {
    requestsPerSecond: number;
    bytesPerSecond: number;
  };
  metadata: Record<string, any>;
}

export interface MonitoringDashboard {
  id: string;
  name: string;
  description: string;
  widgets: DashboardWidget[];
  refreshInterval: number; // seconds
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
  metadata: Record<string, any>;
}

export interface DashboardWidget {
  id: string;
  type: 'chart' | 'metric' | 'table' | 'alert' | 'status';
  title: string;
  position: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  config: Record<string, any>;
  dataSource: string;
  refreshInterval: number; // seconds
}

export interface MonitoringConfig {
  enabled: boolean;
  collection: {
    systemMetrics: boolean;
    applicationMetrics: boolean;
    databaseMetrics: boolean;
    cacheMetrics: boolean;
    externalServices: boolean;
  };
  alerting: {
    enabled: boolean;
    channels: string[];
    thresholds: Record<string, number>;
    escalation: boolean;
  };
  storage: {
    retention: number; // days
    compression: boolean;
    aggregation: boolean;
  };
  dashboards: {
    enabled: boolean;
    defaultRefresh: number; // seconds
    maxWidgets: number;
  };
}

export class ProductionMonitoringService extends EventEmitter {
  private readonly CACHE_TTL = 300; // 5 minutes
  private readonly MONITORING_CACHE_PREFIX = 'monitoring:';
  private readonly ALERT_CACHE_TTL = 1800; // 30 minutes
  private config: MonitoringConfig;
  private alerts: Map<string, MonitoringAlert>;
  private metrics: Map<string, MonitoringMetric[]>;
  private dashboards: Map<string, MonitoringDashboard>;
  private collectionInterval?: NodeJS.Timeout;
  private alertCheckInterval?: NodeJS.Timeout;

  constructor() {
    super();
    this.config = this.getDefaultConfig();
    this.alerts = new Map();
    this.metrics = new Map();
    this.dashboards = new Map();
    
    this.initializeDefaultDashboards();
    this.startMetricsCollection();
    this.startAlertChecking();
  }

  private getDefaultConfig(): MonitoringConfig {
    return {
      enabled: true,
      collection: {
        systemMetrics: true,
        applicationMetrics: true,
        databaseMetrics: true,
        cacheMetrics: true,
        externalServices: true,
      },
      alerting: {
        enabled: true,
        channels: ['email', 'slack', 'webhook'],
        thresholds: {
          'cpu_usage': 80,
          'memory_usage': 85,
          'disk_usage': 90,
          'response_time': 2000,
          'error_rate': 5,
          'database_connections': 80,
        },
        escalation: true,
      },
      storage: {
        retention: 30, // 30 days
        compression: true,
        aggregation: true,
      },
      dashboards: {
        enabled: true,
        defaultRefresh: 30, // 30 seconds
        maxWidgets: 50,
      },
    };
  }

  private initializeDefaultDashboards(): void {
    const defaultDashboard: MonitoringDashboard = {
      id: 'system-overview',
      name: 'System Overview',
      description: 'High-level system health and performance overview',
      widgets: [
        {
          id: 'cpu-usage',
          type: 'chart',
          title: 'CPU Usage',
          position: { x: 0, y: 0, width: 6, height: 4 },
          config: { type: 'line', color: '#2196F3' },
          dataSource: 'system.cpu.usage',
          refreshInterval: 30,
        },
        {
          id: 'memory-usage',
          type: 'chart',
          title: 'Memory Usage',
          position: { x: 6, y: 0, width: 6, height: 4 },
          config: { type: 'line', color: '#4CAF50' },
          dataSource: 'system.memory.usage',
          refreshInterval: 30,
        },
        {
          id: 'response-time',
          type: 'chart',
          title: 'Response Time',
          position: { x: 0, y: 4, width: 6, height: 4 },
          config: { type: 'line', color: '#FF9800' },
          dataSource: 'application.response_time',
          refreshInterval: 30,
        },
        {
          id: 'error-rate',
          type: 'chart',
          title: 'Error Rate',
          position: { x: 6, y: 4, width: 6, height: 4 },
          config: { type: 'line', color: '#F44336' },
          dataSource: 'application.error_rate',
          refreshInterval: 30,
        },
        {
          id: 'active-alerts',
          type: 'alert',
          title: 'Active Alerts',
          position: { x: 0, y: 8, width: 12, height: 3 },
          config: { maxAlerts: 10 },
          dataSource: 'alerts.active',
          refreshInterval: 10,
        },
      ],
      refreshInterval: 30,
      createdBy: 'system',
      createdAt: new Date(),
      updatedAt: new Date(),
      metadata: {
        category: 'system',
        priority: 'high',
      },
    };

    this.dashboards.set('system-overview', defaultDashboard);
  }

  private startMetricsCollection(): void {
    if (this.collectionInterval) {
      clearInterval(this.collectionInterval);
    }

    this.collectionInterval = setInterval(async () => {
      try {
        await this.collectMetrics();
      } catch (error) {
        logger.error('Error during metrics collection:', error);
      }
    }, 30000); // Collect every 30 seconds
  }

  private startAlertChecking(): void {
    if (this.alertCheckInterval) {
      clearInterval(this.alertCheckInterval);
    }

    this.alertCheckInterval = setInterval(async () => {
      try {
        await this.checkAlerts();
      } catch (error) {
        logger.error('Error during alert checking:', error);
      }
    }, 10000); // Check every 10 seconds
  }

  /**
   * Collect system and application metrics
   */
  private async collectMetrics(): Promise<void> {
    try {
      const timestamp = new Date();

      // Collect system metrics
      if (this.config.collection.systemMetrics) {
        const systemMetrics = await this.collectSystemMetrics(timestamp);
        await this.storeMetrics('system', systemMetrics);
      }

      // Collect application metrics
      if (this.config.collection.applicationMetrics) {
        const appMetrics = await this.collectApplicationMetrics(timestamp);
        await this.storeMetrics('application', appMetrics);
      }

      // Collect database metrics
      if (this.config.collection.databaseMetrics) {
        const dbMetrics = await this.collectDatabaseMetrics(timestamp);
        await this.storeMetrics('database', dbMetrics);
      }

      // Collect cache metrics
      if (this.config.collection.cacheMetrics) {
        const cacheMetrics = await this.collectCacheMetrics(timestamp);
        await this.storeMetrics('cache', cacheMetrics);
      }

      // Collect external service metrics
      if (this.config.collection.externalServices) {
        const externalMetrics = await this.collectExternalServiceMetrics(timestamp);
        await this.storeMetrics('external', externalMetrics);
      }

      logger.debug('Metrics collection completed');
    } catch (error) {
      logger.error('Error collecting metrics:', error);
    }
  }

  /**
   * Collect system metrics
   */
  private async collectSystemMetrics(timestamp: Date): Promise<SystemMetrics> {
    // This would collect actual system metrics
    // For now, return mock data
    return {
      timestamp,
      cpu: {
        usage: Math.random() * 100,
        load: Math.random() * 10,
        cores: 8,
        temperature: 45 + Math.random() * 20,
      },
      memory: {
        total: 16 * 1024 * 1024 * 1024, // 16GB
        used: (8 + Math.random() * 4) * 1024 * 1024 * 1024,
        available: (4 - Math.random() * 4) * 1024 * 1024 * 1024,
        swap: {
          total: 8 * 1024 * 1024 * 1024, // 8GB
          used: Math.random() * 2 * 1024 * 1024 * 1024,
          available: (8 - Math.random() * 2) * 1024 * 1024 * 1024,
        },
      },
      disk: {
        total: 500 * 1024 * 1024 * 1024, // 500GB
        used: (200 + Math.random() * 100) * 1024 * 1024 * 1024,
        available: (300 - Math.random() * 100) * 1024 * 1024 * 1024,
        io: {
          read: Math.random() * 1000,
          write: Math.random() * 500,
        },
      },
      network: {
        bytesIn: Math.random() * 1000000,
        bytesOut: Math.random() * 500000,
        packetsIn: Math.random() * 10000,
        packetsOut: Math.random() * 8000,
        connections: Math.floor(Math.random() * 1000) + 100,
      },
      processes: {
        total: 200 + Math.floor(Math.random() * 50),
        running: 50 + Math.floor(Math.random() * 20),
        sleeping: 100 + Math.floor(Math.random() * 30),
        stopped: Math.floor(Math.random() * 10),
        zombie: Math.floor(Math.random() * 5),
      },
    };
  }

  /**
   * Collect application metrics
   */
  private async collectApplicationMetrics(timestamp: Date): Promise<ApplicationMetrics> {
    // This would collect actual application metrics
    // For now, return mock data
    const totalRequests = 1000 + Math.floor(Math.random() * 500);
    const failedRequests = Math.floor(Math.random() * 50);
    const successfulRequests = totalRequests - failedRequests;

    return {
      timestamp,
      requests: {
        total: totalRequests,
        successful: successfulRequests,
        failed: failedRequests,
        rate: totalRequests / 60, // requests per second over last minute
      },
      responseTime: {
        average: 150 + Math.random() * 100,
        median: 120 + Math.random() * 80,
        p90: 200 + Math.random() * 150,
        p95: 300 + Math.random() * 200,
        p99: 500 + Math.random() * 300,
        max: 800 + Math.random() * 400,
      },
      errors: {
        total: failedRequests,
        rate: failedRequests / 60,
        byType: {
          'validation_error': Math.floor(failedRequests * 0.3),
          'database_error': Math.floor(failedRequests * 0.2),
          'authentication_error': Math.floor(failedRequests * 0.1),
          'rate_limit_error': Math.floor(failedRequests * 0.1),
          'other': Math.floor(failedRequests * 0.3),
        },
        byEndpoint: {
          '/api/books': Math.floor(failedRequests * 0.4),
          '/api/reviews': Math.floor(failedRequests * 0.3),
          '/api/users': Math.floor(failedRequests * 0.2),
          '/api/search': Math.floor(failedRequests * 0.1),
        },
      },
      throughput: {
        requestsPerSecond: totalRequests / 60,
        bytesPerSecond: (totalRequests * 1024) / 60, // 1KB per request
        concurrentUsers: Math.floor(Math.random() * 100) + 50,
      },
      availability: {
        uptime: 99.9 - Math.random() * 0.1,
        downtime: Math.random() * 0.1,
        percentage: 99.9 - Math.random() * 0.1,
      },
    };
  }

  /**
   * Collect database metrics
   */
  private async collectDatabaseMetrics(timestamp: Date): Promise<DatabaseMetrics> {
    // This would collect actual database metrics
    // For now, return mock data
    return {
      timestamp,
      connections: {
        active: Math.floor(Math.random() * 50) + 20,
        idle: Math.floor(Math.random() * 30) + 10,
        max: 100,
        waiting: Math.floor(Math.random() * 5),
      },
      queries: {
        total: 5000 + Math.floor(Math.random() * 2000),
        slow: Math.floor(Math.random() * 100),
        failed: Math.floor(Math.random() * 50),
        averageTime: 10 + Math.random() * 20,
      },
      performance: {
        cacheHitRatio: 85 + Math.random() * 10,
        indexUsage: 90 + Math.random() * 8,
        tableScans: Math.floor(Math.random() * 20),
        deadlocks: Math.floor(Math.random() * 5),
      },
      storage: {
        size: 50 + Math.random() * 20, // GB
        growth: Math.random() * 5, // GB per day
        fragmentation: Math.random() * 20, // percentage
      },
    };
  }

  /**
   * Collect cache metrics
   */
  private async collectCacheMetrics(timestamp: Date): Promise<CacheMetrics> {
    // This would collect actual cache metrics
    // For now, return mock data
    const hits = 8000 + Math.floor(Math.random() * 2000);
    const misses = 200 + Math.floor(Math.random() * 100);
    const total = hits + misses;

    return {
      timestamp,
      memory: {
        used: (2 + Math.random() * 1) * 1024 * 1024 * 1024, // 2-3GB
        peak: (3 + Math.random() * 1) * 1024 * 1024 * 1024, // 3-4GB
        available: (1 + Math.random() * 1) * 1024 * 1024 * 1024, // 1-2GB
        evicted: Math.floor(Math.random() * 100),
      },
      operations: {
        hits,
        misses,
        hitRatio: (hits / total) * 100,
        total,
      },
      performance: {
        averageLatency: 1 + Math.random() * 2, // milliseconds
        maxLatency: 5 + Math.random() * 10, // milliseconds
        throughput: total / 60, // operations per second
      },
      keys: {
        total: 10000 + Math.floor(Math.random() * 5000),
        expired: Math.floor(Math.random() * 100),
        evicted: Math.floor(Math.random() * 50),
      },
    };
  }

  /**
   * Collect external service metrics
   */
  private async collectExternalServiceMetrics(timestamp: Date): Promise<ExternalServiceMetrics[]> {
    // This would collect actual external service metrics
    // For now, return mock data
    return [
      {
        timestamp,
        service: 'OpenAI API',
        endpoint: 'https://api.openai.com/v1/chat/completions',
        status: Math.random() > 0.1 ? 'healthy' : 'degraded',
        responseTime: 200 + Math.random() * 800,
        availability: 99.5 + Math.random() * 0.5,
        errors: {
          total: Math.floor(Math.random() * 10),
          rate: Math.random() * 0.1,
          lastError: Math.random() > 0.8 ? 'Rate limit exceeded' : undefined,
        },
        throughput: {
          requestsPerSecond: 10 + Math.random() * 20,
          bytesPerSecond: (10 + Math.random() * 20) * 1024,
        },
        metadata: {
          apiVersion: 'v1',
          model: 'gpt-4',
        },
      },
      {
        timestamp,
        service: 'AWS S3',
        endpoint: 'https://s3.amazonaws.com',
        status: 'healthy',
        responseTime: 50 + Math.random() * 100,
        availability: 99.9 + Math.random() * 0.1,
        errors: {
          total: Math.floor(Math.random() * 5),
          rate: Math.random() * 0.01,
        },
        throughput: {
          requestsPerSecond: 100 + Math.random() * 200,
          bytesPerSecond: (100 + Math.random() * 200) * 1024 * 1024, // MB/s
        },
        metadata: {
          region: 'us-west-2',
          bucket: 'bookreview-assets',
        },
      },
    ];
  }

  /**
   * Store metrics in cache
   */
  private async storeMetrics(category: string, metrics: any): Promise<void> {
    try {
      const key = `${this.MONITORING_CACHE_PREFIX}${category}`;
      const existingMetrics = this.metrics.get(category) || [];
      
      // Add new metrics
      existingMetrics.push(metrics);
      
      // Keep only last 1000 metrics per category
      if (existingMetrics.length > 1000) {
        existingMetrics.splice(0, existingMetrics.length - 1000);
      }
      
      this.metrics.set(category, existingMetrics);
      
      // Cache in Redis
      await redisManager.set(key, JSON.stringify(existingMetrics), this.CACHE_TTL);
    } catch (error) {
      logger.error(`Error storing ${category} metrics:`, error);
    }
  }

  /**
   * Check for alert conditions
   */
  private async checkAlerts(): Promise<void> {
    try {
      if (!this.config.alerting.enabled) return;

      const thresholds = this.config.alerting.thresholds;
      
      // Check CPU usage
      const cpuMetrics = this.metrics.get('system') || [];
      if (cpuMetrics.length > 0) {
        const latestCpu = cpuMetrics[cpuMetrics.length - 1];
        if (latestCpu.cpu?.usage > thresholds['cpu_usage']) {
          await this.createAlert({
            name: 'High CPU Usage',
            description: `CPU usage is ${latestCpu.cpu.usage.toFixed(1)}%, exceeding threshold of ${thresholds['cpu_usage']}%`,
            severity: 'warning',
            source: 'system',
            metric: 'cpu_usage',
            threshold: thresholds['cpu_usage'],
            currentValue: latestCpu.cpu.usage,
            condition: 'gt',
          });
        }
      }

      // Check memory usage
      const memoryMetrics = this.metrics.get('system') || [];
      if (memoryMetrics.length > 0) {
        const latestMemory = memoryMetrics[memoryMetrics.length - 1];
        const memoryUsage = (latestMemory.memory.used / latestMemory.memory.total) * 100;
        if (memoryUsage > thresholds['memory_usage']) {
          await this.createAlert({
            name: 'High Memory Usage',
            description: `Memory usage is ${memoryUsage.toFixed(1)}%, exceeding threshold of ${thresholds['memory_usage']}%`,
            severity: 'warning',
            source: 'system',
            metric: 'memory_usage',
            threshold: thresholds['memory_usage'],
            currentValue: memoryUsage,
            condition: 'gt',
          });
        }
      }

      // Check response time
      const appMetrics = this.metrics.get('application') || [];
      if (appMetrics.length > 0) {
        const latestApp = appMetrics[appMetrics.length - 1];
        if (latestApp.responseTime?.average > thresholds['response_time']) {
          await this.createAlert({
            name: 'High Response Time',
            description: `Average response time is ${latestApp.responseTime.average.toFixed(0)}ms, exceeding threshold of ${thresholds['response_time']}ms`,
            severity: 'warning',
            source: 'application',
            metric: 'response_time',
            threshold: thresholds['response_time'],
            currentValue: latestApp.responseTime.average,
            condition: 'gt',
          });
        }
      }

      // Check error rate
      if (appMetrics.length > 0) {
        const latestApp = appMetrics[appMetrics.length - 1];
        const errorRate = (latestApp.requests.failed / latestApp.requests.total) * 100;
        if (errorRate > thresholds['error_rate']) {
          await this.createAlert({
            name: 'High Error Rate',
            description: `Error rate is ${errorRate.toFixed(2)}%, exceeding threshold of ${thresholds['error_rate']}%`,
            severity: 'error',
            source: 'application',
            metric: 'error_rate',
            threshold: thresholds['error_rate'],
            currentValue: errorRate,
            condition: 'gt',
          });
        }
      }
    } catch (error) {
      logger.error('Error checking alerts:', error);
    }
  }

  /**
   * Create monitoring alert
   */
  async createAlert(data: Omit<MonitoringAlert, 'id' | 'status' | 'triggeredAt'>): Promise<MonitoringAlert> {
    try {
      const alert: MonitoringAlert = {
        id: uuidv4(),
        ...data,
        status: 'active',
        triggeredAt: new Date(),
      };

      this.alerts.set(alert.id, alert);
      await this.cacheAlert(alert);

      // Emit alert created event
      this.emit('alertCreated', {
        alertId: alert.id,
        name: alert.name,
        severity: alert.severity,
        source: alert.source,
        timestamp: new Date(),
      });

      logger.warn(`Monitoring alert created: ${alert.name} (${alert.severity})`);
      return alert;
    } catch (error) {
      logger.error('Error creating monitoring alert:', error);
      throw error;
    }
  }

  /**
   * Acknowledge alert
   */
  async acknowledgeAlert(alertId: string, acknowledgedBy: string): Promise<MonitoringAlert> {
    try {
      const alert = this.alerts.get(alertId);
      if (!alert) {
        throw new Error(`Alert not found: ${alertId}`);
      }

      alert.status = 'acknowledged';
      alert.acknowledgedAt = new Date();
      alert.acknowledgedBy = acknowledgedBy;

      this.alerts.set(alert.id, alert);
      await this.cacheAlert(alert);

      // Emit alert acknowledged event
      this.emit('alertAcknowledged', {
        alertId: alert.id,
        name: alert.name,
        acknowledgedBy,
        timestamp: new Date(),
      });

      logger.info(`Alert acknowledged: ${alert.name} by ${acknowledgedBy}`);
      return alert;
    } catch (error) {
      logger.error('Error acknowledging alert:', error);
      throw error;
    }
  }

  /**
   * Resolve alert
   */
  async resolveAlert(alertId: string): Promise<MonitoringAlert> {
    try {
      const alert = this.alerts.get(alertId);
      if (!alert) {
        throw new Error(`Alert not found: ${alertId}`);
      }

      alert.status = 'resolved';
      alert.resolvedAt = new Date();

      this.alerts.set(alert.id, alert);
      await this.cacheAlert(alert);

      // Emit alert resolved event
      this.emit('alertResolved', {
        alertId: alert.id,
        name: alert.name,
        timestamp: new Date(),
      });

      logger.info(`Alert resolved: ${alert.name}`);
      return alert;
    } catch (error) {
      logger.error('Error resolving alert:', error);
      throw error;
    }
  }

  /**
   * Get active alerts
   */
  async getActiveAlerts(): Promise<MonitoringAlert[]> {
    try {
      const cacheKey = `${this.MONITORING_CACHE_PREFIX}active_alerts`;
      
      // Check cache first
      const cached = await redisManager.get(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }

      const activeAlerts = Array.from(this.alerts.values()).filter(alert => alert.status === 'active');
      
      // Cache result
      await redisManager.set(cacheKey, JSON.stringify(activeAlerts), this.ALERT_CACHE_TTL);

      return activeAlerts;
    } catch (error) {
      logger.error('Error getting active alerts:', error);
      return [];
    }
  }

  /**
   * Get metrics by category
   */
  async getMetrics(category: string, limit: number = 100): Promise<MonitoringMetric[]> {
    try {
      const cacheKey = `${this.MONITORING_CACHE_PREFIX}${category}`;
      
      // Check cache first
      const cached = await redisManager.get(cacheKey);
      if (cached) {
        const metrics = JSON.parse(cached);
        return metrics.slice(-limit);
      }

      const metrics = this.metrics.get(category) || [];
      return metrics.slice(-limit);
    } catch (error) {
      logger.error(`Error getting ${category} metrics:`, error);
      return [];
    }
  }

  /**
   * Get monitoring dashboard
   */
  async getDashboard(dashboardId: string): Promise<MonitoringDashboard | null> {
    try {
      const dashboard = this.dashboards.get(dashboardId);
      return dashboard || null;
    } catch (error) {
      logger.error('Error getting dashboard:', error);
      return null;
    }
  }

  /**
   * Get all dashboards
   */
  async getAllDashboards(): Promise<MonitoringDashboard[]> {
    try {
      return Array.from(this.dashboards.values());
    } catch (error) {
      logger.error('Error getting all dashboards:', error);
      return [];
    }
  }

  // Private helper methods
  private async cacheAlert(alert: MonitoringAlert): Promise<void> {
    try {
      await redisManager.set(
        `${this.MONITORING_CACHE_PREFIX}alert:${alert.id}`,
        JSON.stringify(alert),
        this.ALERT_CACHE_TTL
      );
    } catch (error) {
      logger.error('Error caching alert:', error);
    }
  }

  /**
   * Clear production monitoring service cache
   */
  async clearCache(): Promise<void> {
    try {
      const keys = await redisManager.keys(`${this.MONITORING_CACHE_PREFIX}*`);
      if (keys.length > 0) {
        await Promise.all(keys.map(key => redisManager.del(key)));
        logger.info(`Cleared ${keys.length} production monitoring service cache keys`);
      }
    } catch (error) {
      logger.error('Error clearing production monitoring service cache:', error);
    }
  }
}

export const productionMonitoringService = new ProductionMonitoringService();
export default productionMonitoringService;
