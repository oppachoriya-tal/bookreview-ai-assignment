import { PrismaClient } from '@prisma/client';
import { redisManager } from '../config/redis';
import { logger } from '../config/logger';
import { config } from '../config/environment';
import { EventEmitter } from 'events';
import os from 'os';
import { performance } from 'perf_hooks';

const prisma = new PrismaClient();

export interface SystemMetrics {
  timestamp: Date;
  cpu: {
    usage: number; // Percentage
    loadAverage: number[];
    cores: number;
  };
  memory: {
    total: number; // Bytes
    used: number; // Bytes
    free: number; // Bytes
    available: number; // Bytes
    usage: number; // Percentage
  };
  disk: {
    total: number; // Bytes
    used: number; // Bytes
    free: number; // Bytes
    usage: number; // Percentage
  };
  network: {
    bytesIn: number;
    bytesOut: number;
    connections: number;
  };
  process: {
    pid: number;
    uptime: number; // Seconds
    memoryUsage: {
      rss: number; // Resident Set Size
      heapTotal: number;
      heapUsed: number;
      external: number;
    };
    cpuUsage: {
      user: number;
      system: number;
    };
  };
}

export interface ApplicationMetrics {
  timestamp: Date;
  requests: {
    total: number;
    perSecond: number;
    active: number;
    queued: number;
  };
  response: {
    averageTime: number; // Milliseconds
    p50: number; // 50th percentile
    p90: number; // 90th percentile
    p95: number; // 95th percentile
    p99: number; // 99th percentile
    maxTime: number;
    minTime: number;
  };
  errors: {
    total: number;
    perSecond: number;
    rate: number; // Error rate percentage
    byType: Record<string, number>;
  };
  database: {
    connections: number;
    activeConnections: number;
    idleConnections: number;
    queryTime: {
      average: number;
      p95: number;
      max: number;
    };
    queriesPerSecond: number;
  };
  cache: {
    hitRate: number; // Percentage
    missRate: number; // Percentage
    keys: number;
    memoryUsage: number;
    evictions: number;
  };
  external: {
    apiCalls: number;
    averageResponseTime: number;
    errorRate: number;
    timeoutRate: number;
  };
}

export interface PerformanceAlert {
  id: string;
  type: 'warning' | 'critical' | 'error';
  category: 'system' | 'application' | 'database' | 'cache' | 'external';
  metric: string;
  currentValue: number;
  threshold: number;
  message: string;
  timestamp: Date;
  acknowledged: boolean;
  acknowledgedBy?: string;
  acknowledgedAt?: Date;
  resolved: boolean;
  resolvedAt?: Date;
}

export interface PerformanceThreshold {
  metric: string;
  category: string;
  warning: number;
  critical: number;
  enabled: boolean;
  description: string;
}

export interface PerformanceReport {
  reportId: string;
  generatedAt: Date;
  timeRange: {
    startDate: Date;
    endDate: Date;
    duration: string;
  };
  summary: {
    overallHealth: 'healthy' | 'warning' | 'critical' | 'error';
    criticalIssues: number;
    warnings: number;
    recommendations: string[];
  };
  metrics: {
    system: SystemMetrics[];
    application: ApplicationMetrics[];
  };
  alerts: PerformanceAlert[];
  trends: {
    cpu: Array<{ timestamp: Date; value: number }>;
    memory: Array<{ timestamp: Date; value: number }>;
    responseTime: Array<{ timestamp: Date; value: number }>;
    errorRate: Array<{ timestamp: Date; value: number }>;
  };
  insights: string[];
  actions: string[];
}

export interface PerformanceConfig {
  enabled: boolean;
  collectionInterval: number; // Milliseconds
  retentionPeriod: number; // Days
  alerting: {
    enabled: boolean;
    thresholds: PerformanceThreshold[];
    notificationChannels: string[];
  };
  monitoring: {
    system: boolean;
    application: boolean;
    database: boolean;
    cache: boolean;
    external: boolean;
  };
  reporting: {
    enabled: boolean;
    frequency: 'realtime' | 'hourly' | 'daily' | 'weekly';
    recipients: string[];
  };
}

export class PerformanceMonitoringService extends EventEmitter {
  private readonly CACHE_TTL = 300; // 5 minutes
  private readonly PERFORMANCE_CACHE_PREFIX = 'perf:';
  private config: PerformanceConfig;
  private collectionInterval?: NodeJS.Timeout;
  private metricsHistory: {
    system: SystemMetrics[];
    application: ApplicationMetrics[];
  };
  private requestTimings: Map<string, number[]>;
  private errorCounts: Map<string, number>;
  private startTime: number;

  constructor() {
    super();
    this.config = this.getDefaultConfig();
    this.metricsHistory = {
      system: [],
      application: []
    };
    this.requestTimings = new Map();
    this.errorCounts = new Map();
    this.startTime = Date.now();

    if (this.config.enabled) {
      this.startMonitoring();
    }
  }

  private getDefaultConfig(): PerformanceConfig {
    return {
      enabled: true,
      collectionInterval: 30000, // 30 seconds
      retentionPeriod: 30, // 30 days
      alerting: {
        enabled: true,
        thresholds: [
          {
            metric: 'cpu_usage',
            category: 'system',
            warning: 70,
            critical: 90,
            enabled: true,
            description: 'CPU usage threshold'
          },
          {
            metric: 'memory_usage',
            category: 'system',
            warning: 80,
            critical: 95,
            enabled: true,
            description: 'Memory usage threshold'
          },
          {
            metric: 'response_time_p95',
            category: 'application',
            warning: 1000,
            critical: 3000,
            enabled: true,
            description: '95th percentile response time threshold'
          },
          {
            metric: 'error_rate',
            category: 'application',
            warning: 5,
            critical: 10,
            enabled: true,
            description: 'Error rate threshold'
          }
        ],
        notificationChannels: ['email', 'slack', 'webhook']
      },
      monitoring: {
        system: true,
        application: true,
        database: true,
        cache: true,
        external: true
      },
      reporting: {
        enabled: true,
        frequency: 'hourly',
        recipients: ['ops@bookreview.com']
      }
    };
  }

  /**
   * Start performance monitoring
   */
  startMonitoring(): void {
    if (this.collectionInterval) {
      clearInterval(this.collectionInterval);
    }

    this.collectionInterval = setInterval(async () => {
      try {
        await this.collectMetrics();
      } catch (error) {
        logger.error('Error collecting performance metrics:', error);
      }
    }, this.config.collectionInterval);

    logger.info('Performance monitoring started');
  }

  /**
   * Stop performance monitoring
   */
  stopMonitoring(): void {
    if (this.collectionInterval) {
      clearInterval(this.collectionInterval);
      this.collectionInterval = undefined;
    }

    logger.info('Performance monitoring stopped');
  }

  /**
   * Collect current performance metrics
   */
  async collectMetrics(): Promise<void> {
    try {
      const timestamp = new Date();

      // Collect system metrics
      if (this.config.monitoring.system) {
        const systemMetrics = await this.collectSystemMetrics(timestamp);
        this.metricsHistory.system.push(systemMetrics);
        
        // Keep only recent metrics
        if (this.metricsHistory.system.length > 1000) {
          this.metricsHistory.system = this.metricsHistory.system.slice(-1000);
        }

        // Check thresholds and emit alerts
        await this.checkThresholds(systemMetrics, 'system');
      }

      // Collect application metrics
      if (this.config.monitoring.application) {
        const applicationMetrics = await this.collectApplicationMetrics(timestamp);
        this.metricsHistory.application.push(applicationMetrics);
        
        // Keep only recent metrics
        if (this.metricsHistory.application.length > 1000) {
          this.metricsHistory.application = this.metricsHistory.application.slice(-1000);
        }

        // Check thresholds and emit alerts
        await this.checkThresholds(applicationMetrics, 'application');
      }

      // Emit metrics collected event
      this.emit('metricsCollected', { timestamp });

    } catch (error) {
      logger.error('Error collecting performance metrics:', error);
    }
  }

  /**
   * Collect system metrics
   */
  private async collectSystemMetrics(timestamp: Date): Promise<SystemMetrics> {
    const cpuUsage = await this.getCPUUsage();
    const loadAverage = os.loadavg();
    const memoryInfo = this.getMemoryInfo();
    const diskInfo = await this.getDiskInfo();
    const networkInfo = await this.getNetworkInfo();
    const processInfo = this.getProcessInfo();

    return {
      timestamp,
      cpu: {
        usage: cpuUsage,
        loadAverage,
        cores: os.cpus().length
      },
      memory: memoryInfo,
      disk: diskInfo,
      network: networkInfo,
      process: processInfo
    };
  }

  /**
   * Collect application metrics
   */
  private async collectApplicationMetrics(timestamp: Date): Promise<ApplicationMetrics> {
    const requestMetrics = this.getRequestMetrics();
    const responseMetrics = this.getResponseMetrics();
    const errorMetrics = this.getErrorMetrics();
    const databaseMetrics = await this.getDatabaseMetrics();
    const cacheMetrics = await this.getCacheMetrics();
    const externalMetrics = await this.getExternalMetrics();

    return {
      timestamp,
      requests: requestMetrics,
      response: responseMetrics,
      errors: errorMetrics,
      database: databaseMetrics,
      cache: cacheMetrics,
      external: externalMetrics
    };
  }

  /**
   * Get current system metrics
   */
  async getCurrentSystemMetrics(): Promise<SystemMetrics | null> {
    try {
      const cacheKey = `${this.PERFORMANCE_CACHE_PREFIX}system:current`;
      
      // Check cache first
      const cached = await redisManager.get(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }

      const metrics = await this.collectSystemMetrics(new Date());

      // Cache result
      await redisManager.set(cacheKey, JSON.stringify(metrics), this.CACHE_TTL);

      return metrics;
    } catch (error) {
      logger.error('Error getting current system metrics:', error);
      return null;
    }
  }

  /**
   * Get current application metrics
   */
  async getCurrentApplicationMetrics(): Promise<ApplicationMetrics | null> {
    try {
      const cacheKey = `${this.PERFORMANCE_CACHE_PREFIX}application:current`;
      
      // Check cache first
      const cached = await redisManager.get(cacheKey);
      if (cached) {
        return JSON.stringify(cached);
      }

      const metrics = await this.collectApplicationMetrics(new Date());

      // Cache result
      await redisManager.set(cacheKey, JSON.stringify(metrics), this.CACHE_TTL);

      return metrics;
    } catch (error) {
      logger.error('Error getting current application metrics:', error);
      return null;
    }
  }

  /**
   * Get metrics history
   */
  async getMetricsHistory(
    type: 'system' | 'application',
    timeRange: { startDate: Date; endDate: Date },
    limit: number = 1000
  ): Promise<Array<SystemMetrics | ApplicationMetrics>> {
    try {
      const cacheKey = `${this.PERFORMANCE_CACHE_PREFIX}${type}:history:${timeRange.startDate.getTime()}:${timeRange.endDate.getTime()}:${limit}`;
      
      // Check cache first
      const cached = await redisManager.get(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }

      const metrics = this.metricsHistory[type].filter(
        m => m.timestamp >= timeRange.startDate && m.timestamp <= timeRange.endDate
      ).slice(-limit);

      // Cache result
      await redisManager.set(cacheKey, JSON.stringify(metrics), this.CACHE_TTL);

      return metrics;
    } catch (error) {
      logger.error('Error getting metrics history:', error);
      return [];
    }
  }

  /**
   * Track request timing
   */
  trackRequestTiming(endpoint: string, duration: number): void {
    if (!this.requestTimings.has(endpoint)) {
      this.requestTimings.set(endpoint, []);
    }

    const timings = this.requestTimings.get(endpoint)!;
    timings.push(duration);

    // Keep only recent timings (last 1000)
    if (timings.length > 1000) {
      timings.splice(0, timings.length - 1000);
    }
  }

  /**
   * Track error occurrence
   */
  trackError(errorType: string): void {
    const currentCount = this.errorCounts.get(errorType) || 0;
    this.errorCounts.set(errorType, currentCount + 1);
  }

  /**
   * Get performance report
   */
  async getPerformanceReport(
    timeRange: { startDate: Date; endDate: Date }
  ): Promise<PerformanceReport> {
    try {
      const cacheKey = `${this.PERFORMANCE_CACHE_PREFIX}report:${timeRange.startDate.getTime()}:${timeRange.endDate.getTime()}`;
      
      // Check cache first
      const cached = await redisManager.get(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }

      const systemMetrics = await this.getMetricsHistory('system', timeRange);
      const applicationMetrics = await this.getMetricsHistory('application', timeRange);
      const alerts = await this.getAlerts(timeRange);

      const report: PerformanceReport = {
        reportId: `perf_report_${Date.now()}`,
        generatedAt: new Date(),
        timeRange: {
          startDate: timeRange.startDate,
          endDate: timeRange.endDate,
          duration: this.formatDuration(timeRange.endDate.getTime() - timeRange.startDate.getTime())
        },
        summary: await this.generateSummary(systemMetrics, applicationMetrics, alerts),
        metrics: {
          system: systemMetrics as SystemMetrics[],
          application: applicationMetrics as ApplicationMetrics[]
        },
        alerts,
        trends: this.generateTrends(systemMetrics, applicationMetrics),
        insights: this.generateInsights(systemMetrics, applicationMetrics, alerts),
        actions: this.generateActions(systemMetrics, applicationMetrics, alerts)
      };

      // Cache result
      await redisManager.set(cacheKey, JSON.stringify(report), this.CACHE_TTL);

      return report;
    } catch (error) {
      logger.error('Error generating performance report:', error);
      throw error;
    }
  }

  /**
   * Get active alerts
   */
  async getActiveAlerts(): Promise<PerformanceAlert[]> {
    try {
      const cacheKey = `${this.PERFORMANCE_CACHE_PREFIX}alerts:active`;
      
      // Check cache first
      const cached = await redisManager.get(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }

      // This would query the database for active alerts
      // For now, return mock data
      const alerts: PerformanceAlert[] = [];

      // Cache result
      await redisManager.set(cacheKey, JSON.stringify(alerts), this.CACHE_TTL);

      return alerts;
    } catch (error) {
      logger.error('Error getting active alerts:', error);
      return [];
    }
  }

  /**
   * Acknowledge alert
   */
  async acknowledgeAlert(alertId: string, acknowledgedBy: string): Promise<void> {
    try {
      // This would update the alert in the database
      logger.info(`Alert ${alertId} acknowledged by ${acknowledgedBy}`);
      
      // Clear cache
      await this.clearAlertCache();
    } catch (error) {
      logger.error('Error acknowledging alert:', error);
      throw error;
    }
  }

  /**
   * Resolve alert
   */
  async resolveAlert(alertId: string): Promise<void> {
    try {
      // This would update the alert in the database
      logger.info(`Alert ${alertId} resolved`);
      
      // Clear cache
      await this.clearAlertCache();
    } catch (error) {
      logger.error('Error resolving alert:', error);
      throw error;
    }
  }

  /**
   * Update performance thresholds
   */
  async updateThresholds(thresholds: PerformanceThreshold[]): Promise<void> {
    try {
      this.config.alerting.thresholds = thresholds;
      logger.info('Performance thresholds updated');
    } catch (error) {
      logger.error('Error updating performance thresholds:', error);
      throw error;
    }
  }

  // Private helper methods
  private async getCPUUsage(): Promise<number> {
    const startUsage = process.cpuUsage();
    await new Promise(resolve => setTimeout(resolve, 100));
    const endUsage = process.cpuUsage();
    
    const userDiff = endUsage.user - startUsage.user;
    const systemDiff = endUsage.system - startUsage.system;
    const totalDiff = userDiff + systemDiff;
    
    return (totalDiff / 1000000) * 100; // Convert to percentage
  }

  private getMemoryInfo(): SystemMetrics['memory'] {
    const total = os.totalmem();
    const free = os.freemem();
    const used = total - free;
    const available = free;

    return {
      total,
      used,
      free,
      available,
      usage: (used / total) * 100
    };
  }

  private async getDiskInfo(): Promise<SystemMetrics['disk']> {
    // This would get actual disk information
    // For now, return mock data
    const total = 1000000000000; // 1TB
    const used = 600000000000; // 600GB
    const free = total - used;

    return {
      total,
      used,
      free,
      usage: (used / total) * 100
    };
  }

  private async getNetworkInfo(): Promise<SystemMetrics['network']> {
    // This would get actual network information
    // For now, return mock data
    return {
      bytesIn: 1000000,
      bytesOut: 500000,
      connections: 150
    };
  }

  private getProcessInfo(): SystemMetrics['process'] {
    const memoryUsage = process.memoryUsage();
    const cpuUsage = process.cpuUsage();

    return {
      pid: process.pid,
      uptime: process.uptime(),
      memoryUsage,
      cpuUsage
    };
  }

  private getRequestMetrics(): ApplicationMetrics['requests'] {
    // This would calculate actual request metrics
    // For now, return mock data
    return {
      total: 10000,
      perSecond: 50,
      active: 25,
      queued: 5
    };
  }

  private getResponseMetrics(): ApplicationMetrics['response'] {
    const allTimings: number[] = [];
    this.requestTimings.forEach(timings => {
      allTimings.push(...timings);
    });

    if (allTimings.length === 0) {
      return {
        averageTime: 0,
        p50: 0,
        p90: 0,
        p95: 0,
        p99: 0,
        maxTime: 0,
        minTime: 0
      };
    }

    const sorted = allTimings.sort((a, b) => a - b);
    const len = sorted.length;

    return {
      averageTime: allTimings.reduce((sum, t) => sum + t, 0) / len,
      p50: sorted[Math.floor(len * 0.5)],
      p90: sorted[Math.floor(len * 0.9)],
      p95: sorted[Math.floor(len * 0.95)],
      p99: sorted[Math.floor(len * 0.99)],
      maxTime: sorted[len - 1],
      minTime: sorted[0]
    };
  }

  private getErrorMetrics(): ApplicationMetrics['errors'] {
    const total = Array.from(this.errorCounts.values()).reduce((sum, count) => sum + count, 0);
    const byType: Record<string, number> = {};
    
    this.errorCounts.forEach((count, type) => {
      byType[type] = count;
    });

    return {
      total,
      perSecond: total / (this.config.collectionInterval / 1000),
      rate: total > 0 ? (total / 10000) * 100 : 0, // Assuming 10k total requests
      byType
    };
  }

  private async getDatabaseMetrics(): Promise<ApplicationMetrics['database']> {
    try {
      // This would get actual database metrics
      // For now, return mock data
      return {
        connections: 20,
        activeConnections: 15,
        idleConnections: 5,
        queryTime: {
          average: 150,
          p95: 500,
          max: 2000
        },
        queriesPerSecond: 100
      };
    } catch (error) {
      logger.error('Error getting database metrics:', error);
      return {
        connections: 0,
        activeConnections: 0,
        idleConnections: 0,
        queryTime: { average: 0, p95: 0, max: 0 },
        queriesPerSecond: 0
      };
    }
  }

  private async getCacheMetrics(): Promise<ApplicationMetrics['cache']> {
    try {
      // This would get actual cache metrics
      // For now, return mock data
      return {
        hitRate: 85,
        missRate: 15,
        keys: 10000,
        memoryUsage: 500000000, // 500MB
        evictions: 100
      };
    } catch (error) {
      logger.error('Error getting cache metrics:', error);
      return {
        hitRate: 0,
        missRate: 0,
        keys: 0,
        memoryUsage: 0,
        evictions: 0
      };
    }
  }

  private async getExternalMetrics(): Promise<ApplicationMetrics['external']> {
    // This would get actual external API metrics
    // For now, return mock data
    return {
      apiCalls: 500,
      averageResponseTime: 200,
      errorRate: 2,
      timeoutRate: 1
    };
  }

  private async checkThresholds(metrics: SystemMetrics | ApplicationMetrics, category: string): Promise<void> {
    if (!this.config.alerting.enabled) return;

    for (const threshold of this.config.alerting.thresholds) {
      if (!threshold.enabled || threshold.category !== category) continue;

      const currentValue = this.extractMetricValue(metrics, threshold.metric);
      if (currentValue === undefined) continue;

      if (currentValue >= threshold.critical) {
        await this.createAlert('critical', category, threshold.metric, currentValue, threshold.critical, threshold.description);
      } else if (currentValue >= threshold.warning) {
        await this.createAlert('warning', category, threshold.metric, currentValue, threshold.warning, threshold.description);
      }
    }
  }

  private extractMetricValue(metrics: SystemMetrics | ApplicationMetrics, metricPath: string): number | undefined {
    const path = metricPath.split('.');
    let value: any = metrics;

    for (const key of path) {
      if (value && typeof value === 'object' && key in value) {
        value = value[key];
      } else {
        return undefined;
      }
    }

    return typeof value === 'number' ? value : undefined;
  }

  private async createAlert(
    type: PerformanceAlert['type'],
    category: string,
    metric: string,
    currentValue: number,
    threshold: number,
    description: string
  ): Promise<void> {
    try {
      const alert: PerformanceAlert = {
        id: `alert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        type,
        category: category as PerformanceAlert['category'],
        metric,
        currentValue,
        threshold,
        message: `${description}: ${metric} is ${currentValue} (threshold: ${threshold})`,
        timestamp: new Date(),
        acknowledged: false,
        resolved: false
      };

      // This would store the alert in the database
      logger.warn(`Performance alert created: ${alert.message}`);

      // Emit alert event
      this.emit('alert', alert);

      // Clear cache
      await this.clearAlertCache();
    } catch (error) {
      logger.error('Error creating performance alert:', error);
    }
  }

  private async getAlerts(timeRange: { startDate: Date; endDate: Date }): Promise<PerformanceAlert[]> {
    // This would query the database for alerts in the time range
    // For now, return mock data
    return [];
  }

  private async generateSummary(
    systemMetrics: any[],
    applicationMetrics: any[],
    alerts: PerformanceAlert[]
  ): Promise<PerformanceReport['summary']> {
    const criticalIssues = alerts.filter(a => a.type === 'critical').length;
    const warnings = alerts.filter(a => a.type === 'warning').length;

    let overallHealth: PerformanceReport['summary']['overallHealth'] = 'healthy';
    if (criticalIssues > 0) {
      overallHealth = 'critical';
    } else if (warnings > 0) {
      overallHealth = 'warning';
    }

    const recommendations: string[] = [];
    if (criticalIssues > 0) {
      recommendations.push('Immediate attention required for critical performance issues');
    }
    if (warnings > 0) {
      recommendations.push('Monitor warning conditions to prevent escalation');
    }

    return {
      overallHealth,
      criticalIssues,
      warnings,
      recommendations
    };
  }

  private generateTrends(
    systemMetrics: any[],
    applicationMetrics: any[]
  ): PerformanceReport['trends'] {
    const cpu = systemMetrics.map(m => ({ timestamp: m.timestamp, value: m.cpu.usage }));
    const memory = systemMetrics.map(m => ({ timestamp: m.timestamp, value: m.memory.usage }));
    const responseTime = applicationMetrics.map(m => ({ timestamp: m.timestamp, value: m.response.averageTime }));
    const errorRate = applicationMetrics.map(m => ({ timestamp: m.timestamp, value: m.errors.rate }));

    return { cpu, memory, responseTime, errorRate };
  }

  private generateInsights(
    systemMetrics: any[],
    applicationMetrics: any[],
    alerts: PerformanceAlert[]
  ): string[] {
    const insights: string[] = [];

    if (systemMetrics.length > 0) {
      const latestSystem = systemMetrics[systemMetrics.length - 1];
      if (latestSystem.cpu.usage > 80) {
        insights.push('High CPU usage detected - consider scaling or optimization');
      }
      if (latestSystem.memory.usage > 90) {
        insights.push('Memory usage is critical - immediate action required');
      }
    }

    if (applicationMetrics.length > 0) {
      const latestApp = applicationMetrics[applicationMetrics.length - 1];
      if (latestApp.response.p95 > 2000) {
        insights.push('Response times are high - investigate performance bottlenecks');
      }
      if (latestApp.errors.rate > 5) {
        insights.push('Error rate is elevated - review application logs');
      }
    }

    return insights;
  }

  private generateActions(
    systemMetrics: any[],
    applicationMetrics: any[],
    alerts: PerformanceAlert[]
  ): string[] {
    const actions: string[] = [];

    if (alerts.some(a => a.type === 'critical')) {
      actions.push('Investigate and resolve critical performance issues immediately');
    }

    if (systemMetrics.some(m => m.cpu.usage > 80)) {
      actions.push('Scale CPU resources or optimize CPU-intensive operations');
    }

    if (systemMetrics.some(m => m.memory.usage > 90)) {
      actions.push('Scale memory resources or investigate memory leaks');
    }

    if (applicationMetrics.some(m => m.response.p95 > 2000)) {
      actions.push('Optimize slow database queries and external API calls');
    }

    return actions;
  }

  private formatDuration(milliseconds: number): string {
    const seconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) return `${days}d ${hours % 24}h`;
    if (hours > 0) return `${hours}h ${minutes % 60}m`;
    if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
    return `${seconds}s`;
  }

  private async clearAlertCache(): Promise<void> {
    try {
      const keys = await redisManager.keys(`${this.PERFORMANCE_CACHE_PREFIX}alerts:*`);
      if (keys.length > 0) {
        await Promise.all(keys.map(key => redisManager.del(key)));
      }
    } catch (error) {
      logger.error('Error clearing alert cache:', error);
    }
  }

  /**
   * Clear performance monitoring service cache
   */
  async clearCache(): Promise<void> {
    try {
      const keys = await redisManager.keys(`${this.PERFORMANCE_CACHE_PREFIX}*`);
      if (keys.length > 0) {
        await Promise.all(keys.map(key => redisManager.del(key)));
        logger.info(`Cleared ${keys.length} performance monitoring service cache keys`);
      }
    } catch (error) {
      logger.error('Error clearing performance monitoring service cache:', error);
    }
  }
}

export const performanceMonitoringService = new PerformanceMonitoringService();
export default performanceMonitoringService;
