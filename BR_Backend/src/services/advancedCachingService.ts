import { PrismaClient } from '@prisma/client';
import { redisManager } from '../config/redis';
import { logger } from '../config/logger';
import { config } from '../config/environment';
import { EventEmitter } from 'events';
import { v4 as uuidv4 } from 'uuid';

const prisma = new PrismaClient();

export interface CacheLayer {
  id: string;
  name: string;
  type: 'memory' | 'redis' | 'database' | 'file' | 'cdn';
  description: string;
  configuration: CacheConfiguration;
  status: 'active' | 'inactive' | 'error';
  metrics: CacheMetrics;
  createdAt: Date;
  updatedAt: Date;
}

export interface CacheConfiguration {
  ttl: number; // seconds
  maxSize: number; // MB
  evictionPolicy: 'lru' | 'lfu' | 'fifo' | 'random' | 'ttl';
  compression: boolean;
  encryption: boolean;
  persistence: boolean;
  replication: boolean;
  sharding: boolean;
  loadBalancing: boolean;
  healthChecks: boolean;
  failover: boolean;
}

export interface CacheMetrics {
  hits: number;
  misses: number;
  hitRatio: number;
  size: number; // MB
  memoryUsage: number; // MB
  operations: {
    reads: number;
    writes: number;
    deletes: number;
    updates: number;
  };
  performance: {
    averageReadTime: number; // ms
    averageWriteTime: number; // ms
    throughput: number; // operations per second
  };
  errors: {
    total: number;
    rate: number;
    byType: Record<string, number>;
  };
  lastUpdated: Date;
}

export interface CacheKey {
  id: string;
  key: string;
  value: any;
  ttl: number; // seconds
  layer: string;
  tags: string[];
  metadata: Record<string, any>;
  createdAt: Date;
  expiresAt: Date;
  lastAccessed: Date;
  accessCount: number;
}

export interface CacheTag {
  id: string;
  name: string;
  description: string;
  keys: string[];
  invalidationRules: InvalidationRule[];
  createdAt: Date;
  updatedAt: Date;
}

export interface InvalidationRule {
  id: string;
  type: 'time_based' | 'event_based' | 'pattern_based' | 'manual';
  condition: string;
  action: 'invalidate' | 'update' | 'refresh';
  schedule?: string; // cron expression
  events: string[];
  patterns: string[];
  enabled: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CDNEdge {
  id: string;
  name: string;
  location: string;
  region: string;
  country: string;
  coordinates: {
    latitude: number;
    longitude: number;
  };
  status: 'active' | 'inactive' | 'maintenance' | 'error';
  configuration: CDNConfiguration;
  metrics: CDNMetrics;
  createdAt: Date;
  updatedAt: Date;
}

export interface CDNConfiguration {
  ssl: boolean;
  compression: boolean;
  gzip: boolean;
  brotli: boolean;
  http2: boolean;
  http3: boolean;
  caching: {
    enabled: boolean;
    ttl: number;
    maxAge: number;
    staleWhileRevalidate: number;
    staleIfError: number;
  };
  security: {
    waf: boolean;
    ddos: boolean;
    rateLimiting: boolean;
    geoBlocking: boolean;
    ipWhitelist: string[];
    ipBlacklist: string[];
  };
  optimization: {
    imageOptimization: boolean;
    videoOptimization: boolean;
    minification: boolean;
    concatenation: boolean;
    lazyLoading: boolean;
  };
}

export interface CDNMetrics {
  requests: {
    total: number;
    cached: number;
    uncached: number;
    rate: number; // requests per second
  };
  bandwidth: {
    total: number; // GB
    cached: number; // GB
    uncached: number; // GB
    rate: number; // MB/s
  };
  performance: {
    averageResponseTime: number; // ms
    cacheHitRatio: number;
    originResponseTime: number; // ms
    timeToFirstByte: number; // ms
  };
  errors: {
    total: number;
    rate: number;
    byType: Record<string, number>;
    byStatusCode: Record<string, number>;
  };
  lastUpdated: Date;
}

export interface CacheStrategy {
  id: string;
  name: string;
  description: string;
  type: 'write_through' | 'write_behind' | 'write_around' | 'cache_aside' | 'read_through';
  configuration: StrategyConfiguration;
  rules: CacheRule[];
  enabled: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface StrategyConfiguration {
  consistency: 'strong' | 'eventual' | 'weak';
  writePolicy: 'immediate' | 'deferred' | 'batch';
  readPolicy: 'cache_first' | 'origin_first' | 'stale_while_revalidate';
  invalidation: 'immediate' | 'lazy' | 'time_based';
  replication: 'synchronous' | 'asynchronous' | 'none';
  fallback: boolean;
  circuitBreaker: boolean;
}

export interface CacheRule {
  id: string;
  name: string;
  description: string;
  pattern: string;
  action: 'cache' | 'bypass' | 'transform' | 'redirect';
  priority: number;
  conditions: CacheCondition[];
  configuration: Record<string, any>;
  enabled: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CacheCondition {
  id: string;
  field: string;
  operator: 'eq' | 'ne' | 'gt' | 'lt' | 'gte' | 'lte' | 'in' | 'not_in' | 'contains' | 'regex';
  value: any;
  logicalOperator: 'and' | 'or';
}

export interface CacheWarmup {
  id: string;
  name: string;
  description: string;
  strategy: 'preload' | 'predictive' | 'scheduled' | 'event_based';
  configuration: WarmupConfiguration;
  status: 'pending' | 'running' | 'completed' | 'failed';
  progress: number; // percentage
  results: WarmupResult[];
  createdAt: Date;
  startedAt?: Date;
  completedAt?: Date;
  updatedAt: Date;
}

export interface WarmupConfiguration {
  urls: string[];
  patterns: string[];
  schedule: string; // cron expression
  events: string[];
  concurrency: number;
  timeout: number; // seconds
  retries: number;
  validate: boolean;
  metrics: boolean;
}

export interface WarmupResult {
  url: string;
  status: number;
  responseTime: number; // ms
  cached: boolean;
  error?: string;
  timestamp: Date;
}

export interface CacheAnalytics {
  id: string;
  name: string;
  description: string;
  type: 'performance' | 'usage' | 'efficiency' | 'cost';
  metrics: AnalyticsMetrics;
  insights: AnalyticsInsight[];
  recommendations: AnalyticsRecommendation[];
  period: {
    start: Date;
    end: Date;
    duration: number; // days
  };
  createdAt: Date;
  updatedAt: Date;
}

export interface AnalyticsMetrics {
  overall: {
    hitRatio: number;
    averageResponseTime: number;
    throughput: number;
    efficiency: number;
  };
  byLayer: Record<string, {
    hitRatio: number;
    responseTime: number;
    throughput: number;
    size: number;
  }>;
  byContentType: Record<string, {
    requests: number;
    hitRatio: number;
    averageSize: number;
  }>;
  byTime: Record<string, {
    requests: number;
    hitRatio: number;
    responseTime: number;
  }>;
}

export interface AnalyticsInsight {
  id: string;
  type: 'performance' | 'efficiency' | 'cost' | 'usage';
  title: string;
  description: string;
  impact: 'high' | 'medium' | 'low';
  confidence: number; // percentage
  data: Record<string, any>;
  timestamp: Date;
}

export interface AnalyticsRecommendation {
  id: string;
  type: 'optimization' | 'configuration' | 'scaling' | 'maintenance';
  title: string;
  description: string;
  priority: 'high' | 'medium' | 'low';
  effort: 'low' | 'medium' | 'high';
  impact: 'high' | 'medium' | 'low';
  actions: string[];
  estimatedSavings: {
    performance: number; // percentage
    cost: number; // currency
    efficiency: number; // percentage
  };
  timestamp: Date;
}

export interface AdvancedCachingConfig {
  enabled: boolean;
  defaultTTL: number;
  maxMemory: number; // MB
  layers: string[];
  strategies: string[];
  cdn: {
    enabled: boolean;
    provider: string;
    regions: string[];
  };
  analytics: {
    enabled: boolean;
    retention: number; // days
    aggregation: string;
  };
  warmup: {
    enabled: boolean;
    schedule: string;
    concurrency: number;
  };
}

export class AdvancedCachingService extends EventEmitter {
  private readonly CACHE_TTL = 1800; // 30 minutes
  private readonly ADVANCED_CACHING_CACHE_PREFIX = 'advanced_caching:';
  private config: AdvancedCachingConfig;
  private layers: Map<string, CacheLayer>;
  private keys: Map<string, CacheKey>;
  private tags: Map<string, CacheTag>;
  private edges: Map<string, CDNEdge>;
  private strategies: Map<string, CacheStrategy>;
  private warmups: Map<string, CacheWarmup>;
  private analytics: Map<string, CacheAnalytics>;
  private metricsUpdateInterval?: NodeJS.Timeout;

  constructor() {
    super();
    this.config = this.getDefaultConfig();
    this.layers = new Map();
    this.keys = new Map();
    this.tags = new Map();
    this.edges = new Map();
    this.strategies = new Map();
    this.warmups = new Map();
    this.analytics = new Map();
    
    this.initializeDefaultLayers();
    this.initializeDefaultStrategies();
    this.initializeDefaultCDNEdges();
    this.initializeDefaultTags();
    this.startMetricsUpdate();
  }

  private getDefaultConfig(): AdvancedCachingConfig {
    return {
      enabled: true,
      defaultTTL: 300, // 5 minutes
      maxMemory: 1024, // 1 GB
      layers: ['memory', 'redis', 'database', 'cdn'],
      strategies: ['write_through', 'cache_aside', 'read_through'],
      cdn: {
        enabled: true,
        provider: 'cloudflare',
        regions: ['us-east', 'us-west', 'eu-west', 'asia-pacific'],
      },
      analytics: {
        enabled: true,
        retention: 30, // 30 days
        aggregation: 'hourly',
      },
      warmup: {
        enabled: true,
        schedule: '0 */6 * * *', // Every 6 hours
        concurrency: 10,
      },
    };
  }

  private initializeDefaultLayers(): void {
    const defaultLayers: CacheLayer[] = [
      {
        id: 'memory-layer',
        name: 'Memory Cache Layer',
        description: 'In-memory caching for fastest access',
        type: 'memory',
        status: 'active',
        configuration: {
          ttl: 60, // 1 minute
          maxSize: 100, // 100 MB
          evictionPolicy: 'lru',
          compression: false,
          encryption: false,
          persistence: false,
          replication: false,
          sharding: false,
          loadBalancing: false,
          healthChecks: true,
          failover: false,
        },
        metrics: {
          hits: 5000000,
          misses: 500000,
          hitRatio: 90.9,
          size: 75, // 75 MB
          memoryUsage: 80, // 80 MB
          operations: {
            reads: 5500000,
            writes: 1000000,
            deletes: 200000,
            updates: 300000,
          },
          performance: {
            averageReadTime: 0.1,
            averageWriteTime: 0.2,
            throughput: 10000,
          },
          errors: {
            total: 1000,
            rate: 0.02,
            byType: {
              'memory_full': 500,
              'key_not_found': 300,
              'serialization_error': 200,
            },
          },
          lastUpdated: new Date(),
        },
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date(),
      },
      {
        id: 'redis-layer',
        name: 'Redis Cache Layer',
        description: 'Distributed Redis caching for scalability',
        type: 'redis',
        status: 'active',
        configuration: {
          ttl: 300, // 5 minutes
          maxSize: 500, // 500 MB
          evictionPolicy: 'lru',
          compression: true,
          encryption: true,
          persistence: true,
          replication: true,
          sharding: true,
          loadBalancing: true,
          healthChecks: true,
          failover: true,
        },
        metrics: {
          hits: 8000000,
          misses: 1000000,
          hitRatio: 88.9,
          size: 400, // 400 MB
          memoryUsage: 450, // 450 MB
          operations: {
            reads: 9000000,
            writes: 2000000,
            deletes: 500000,
            updates: 800000,
          },
          performance: {
            averageReadTime: 1.5,
            averageWriteTime: 2.0,
            throughput: 8000,
          },
          errors: {
            total: 2000,
            rate: 0.02,
            byType: {
              'connection_error': 800,
              'timeout_error': 600,
              'memory_error': 400,
              'network_error': 200,
            },
          },
          lastUpdated: new Date(),
        },
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date(),
      },
      {
        id: 'database-layer',
        name: 'Database Cache Layer',
        description: 'Database-level caching for persistence',
        type: 'database',
        status: 'active',
        configuration: {
          ttl: 1800, // 30 minutes
          maxSize: 200, // 200 MB
          evictionPolicy: 'ttl',
          compression: true,
          encryption: true,
          persistence: true,
          replication: true,
          sharding: false,
          loadBalancing: false,
          healthChecks: true,
          failover: true,
        },
        metrics: {
          hits: 3000000,
          misses: 2000000,
          hitRatio: 60.0,
          size: 150, // 150 MB
          memoryUsage: 180, // 180 MB
          operations: {
            reads: 5000000,
            writes: 1000000,
            deletes: 300000,
            updates: 500000,
          },
          performance: {
            averageReadTime: 5.0,
            averageWriteTime: 8.0,
            throughput: 3000,
          },
          errors: {
            total: 1500,
            rate: 0.02,
            byType: {
              'query_error': 600,
              'connection_error': 400,
              'timeout_error': 300,
              'constraint_error': 200,
            },
          },
          lastUpdated: new Date(),
        },
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date(),
      },
      {
        id: 'cdn-layer',
        name: 'CDN Cache Layer',
        description: 'Content Delivery Network for global distribution',
        type: 'cdn',
        status: 'active',
        configuration: {
          ttl: 3600, // 1 hour
          maxSize: 1000, // 1 GB
          evictionPolicy: 'ttl',
          compression: true,
          encryption: true,
          persistence: true,
          replication: true,
          sharding: true,
          loadBalancing: true,
          healthChecks: true,
          failover: true,
        },
        metrics: {
          hits: 15000000,
          misses: 2000000,
          hitRatio: 88.2,
          size: 800, // 800 MB
          memoryUsage: 850, // 850 MB
          operations: {
            reads: 17000000,
            writes: 3000000,
            deletes: 800000,
            updates: 1200000,
          },
          performance: {
            averageReadTime: 0.5,
            averageWriteTime: 1.0,
            throughput: 15000,
          },
          errors: {
            total: 3000,
            rate: 0.02,
            byType: {
              'edge_error': 1000,
              'origin_error': 800,
              'network_error': 600,
              'timeout_error': 400,
              'rate_limit_error': 200,
            },
          },
          lastUpdated: new Date(),
        },
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date(),
      },
    ];

    defaultLayers.forEach(layer => {
      this.layers.set(layer.id, layer);
    });
  }

  private initializeDefaultStrategies(): void {
    const defaultStrategies: CacheStrategy[] = [
      {
        id: 'write-through-strategy',
        name: 'Write-Through Strategy',
        description: 'Immediately writes to cache and origin',
        type: 'write_through',
        configuration: {
          consistency: 'strong',
          writePolicy: 'immediate',
          readPolicy: 'cache_first',
          invalidation: 'immediate',
          replication: 'synchronous',
          fallback: true,
          circuitBreaker: true,
        },
        rules: [],
        enabled: true,
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date(),
      },
      {
        id: 'cache-aside-strategy',
        name: 'Cache-Aside Strategy',
        description: 'Application manages cache explicitly',
        type: 'cache_aside',
        configuration: {
          consistency: 'eventual',
          writePolicy: 'deferred',
          readPolicy: 'cache_first',
          invalidation: 'lazy',
          replication: 'asynchronous',
          fallback: true,
          circuitBreaker: true,
        },
        rules: [],
        enabled: true,
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date(),
      },
      {
        id: 'read-through-strategy',
        name: 'Read-Through Strategy',
        description: 'Cache automatically loads from origin',
        type: 'read_through',
        configuration: {
          consistency: 'strong',
          writePolicy: 'immediate',
          readPolicy: 'origin_first',
          invalidation: 'immediate',
          replication: 'synchronous',
          fallback: true,
          circuitBreaker: true,
        },
        rules: [],
        enabled: true,
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date(),
      },
    ];

    defaultStrategies.forEach(strategy => {
      this.strategies.set(strategy.id, strategy);
    });
  }

  private initializeDefaultCDNEdges(): void {
    const defaultEdges: CDNEdge[] = [
      {
        id: 'us-east-edge',
        name: 'US East Edge',
        description: 'CDN edge server in US East region',
        location: 'New York',
        region: 'us-east',
        country: 'US',
        coordinates: {
          latitude: 40.7128,
          longitude: -74.0060,
        },
        status: 'active',
        configuration: {
          ssl: true,
          compression: true,
          gzip: true,
          brotli: true,
          http2: true,
          http3: true,
          caching: {
            enabled: true,
            ttl: 3600,
            maxAge: 3600,
            staleWhileRevalidate: 300,
            staleIfError: 86400,
          },
          security: {
            waf: true,
            ddos: true,
            rateLimiting: true,
            geoBlocking: false,
            ipWhitelist: [],
            ipBlacklist: [],
          },
          optimization: {
            imageOptimization: true,
            videoOptimization: true,
            minification: true,
            concatenation: true,
            lazyLoading: true,
          },
        },
        metrics: {
          requests: {
            total: 5000000,
            cached: 4400000,
            uncached: 600000,
            rate: 2500,
          },
          bandwidth: {
            total: 500, // 500 GB
            cached: 440, // 440 GB
            uncached: 60, // 60 GB
            rate: 25, // 25 MB/s
          },
          performance: {
            averageResponseTime: 15,
            cacheHitRatio: 88.0,
            originResponseTime: 150,
            timeToFirstByte: 8,
          },
          errors: {
            total: 5000,
            rate: 0.1,
            byType: {
              'edge_error': 2000,
              'origin_error': 1500,
              'network_error': 1000,
              'timeout_error': 500,
            },
            byStatusCode: {
              '404': 2000,
              '500': 1500,
              '503': 1000,
              '429': 500,
            },
          },
          lastUpdated: new Date(),
        },
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date(),
      },
      {
        id: 'eu-west-edge',
        name: 'EU West Edge',
        description: 'CDN edge server in EU West region',
        location: 'London',
        region: 'eu-west',
        country: 'UK',
        coordinates: {
          latitude: 51.5074,
          longitude: -0.1278,
        },
        status: 'active',
        configuration: {
          ssl: true,
          compression: true,
          gzip: true,
          brotli: true,
          http2: true,
          http3: true,
          caching: {
            enabled: true,
            ttl: 3600,
            maxAge: 3600,
            staleWhileRevalidate: 300,
            staleIfError: 86400,
          },
          security: {
            waf: true,
            ddos: true,
            rateLimiting: true,
            geoBlocking: false,
            ipWhitelist: [],
            ipBlacklist: [],
          },
          optimization: {
            imageOptimization: true,
            videoOptimization: true,
            minification: true,
            concatenation: true,
            lazyLoading: true,
          },
        },
        metrics: {
          requests: {
            total: 4000000,
            cached: 3500000,
            uncached: 500000,
            rate: 2000,
          },
          bandwidth: {
            total: 400, // 400 GB
            cached: 350, // 350 GB
            uncached: 50, // 50 GB
            rate: 20, // 20 MB/s
          },
          performance: {
            averageResponseTime: 18,
            cacheHitRatio: 87.5,
            originResponseTime: 160,
            timeToFirstByte: 10,
          },
          errors: {
            total: 4000,
            rate: 0.1,
            byType: {
              'edge_error': 1600,
              'origin_error': 1200,
              'network_error': 800,
              'timeout_error': 400,
            },
            byStatusCode: {
              '404': 1600,
              '500': 1200,
              '503': 800,
              '429': 400,
            },
          },
          lastUpdated: new Date(),
        },
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date(),
      },
    ];

    defaultEdges.forEach(edge => {
      this.edges.set(edge.id, edge);
    });
  }

  private initializeDefaultTags(): void {
    const defaultTags: CacheTag[] = [
      {
        id: 'user-data-tag',
        name: 'User Data Tag',
        description: 'Tag for user-related cache keys',
        keys: ['user:profile', 'user:preferences', 'user:settings'],
        invalidationRules: [
          {
            id: 'user-update-rule',
            type: 'event_based',
            condition: 'user_updated',
            action: 'invalidate',
            schedule: undefined,
            events: ['user:updated', 'user:deleted'],
            patterns: ['user:*'],
            enabled: true,
            createdAt: new Date('2024-01-01'),
            updatedAt: new Date(),
          },
        ],
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date(),
      },
      {
        id: 'book-data-tag',
        name: 'Book Data Tag',
        description: 'Tag for book-related cache keys',
        keys: ['book:info', 'book:reviews', 'book:ratings'],
        invalidationRules: [
          {
            id: 'book-update-rule',
            type: 'event_based',
            condition: 'book_updated',
            action: 'invalidate',
            schedule: undefined,
            events: ['book:updated', 'book:deleted'],
            patterns: ['book:*'],
            enabled: true,
            createdAt: new Date('2024-01-01'),
            updatedAt: new Date(),
          },
        ],
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date(),
      },
    ];

    defaultTags.forEach(tag => {
      this.tags.set(tag.id, tag);
    });
  }

  private startMetricsUpdate(): void {
    if (this.metricsUpdateInterval) {
      clearInterval(this.metricsUpdateInterval);
    }

    this.metricsUpdateInterval = setInterval(async () => {
      try {
        await this.updateCacheMetrics();
        await this.updateCDNMetrics();
      } catch (error) {
        logger.error('Error updating cache metrics:', error);
      }
    }, 10000); // Update every 10 seconds
  }

  /**
   * Update cache layer metrics
   */
  private async updateCacheMetrics(): Promise<void> {
    try {
      for (const layer of this.layers.values()) {
        // Simulate cache operations
        const newHits = Math.floor(Math.random() * 1000) + 100;
        const newMisses = Math.floor(Math.random() * 100) + 10;
        const newSize = Math.floor(Math.random() * 10) + 1;
        
        layer.metrics.hits += newHits;
        layer.metrics.misses += newMisses;
        layer.metrics.hitRatio = (layer.metrics.hits / (layer.metrics.hits + layer.metrics.misses)) * 100;
        layer.metrics.size = Math.min(layer.metrics.size + newSize, layer.configuration.maxSize);
        
        layer.metrics.operations.reads += newHits + newMisses;
        layer.metrics.operations.writes += Math.floor(Math.random() * 100) + 10;
        
        layer.metrics.performance.throughput = (layer.metrics.operations.reads + layer.metrics.operations.writes) / 10;
        layer.metrics.lastUpdated = new Date();
        
        this.layers.set(layer.id, layer);
      }
    } catch (error) {
      logger.error('Error updating cache metrics:', error);
    }
  }

  /**
   * Update CDN edge metrics
   */
  private async updateCDNMetrics(): Promise<void> {
    try {
      for (const edge of this.edges.values()) {
        // Simulate CDN requests
        const newRequests = Math.floor(Math.random() * 500) + 100;
        const newCached = Math.floor(newRequests * 0.85);
        const newUncached = newRequests - newCached;
        
        edge.metrics.requests.total += newRequests;
        edge.metrics.requests.cached += newCached;
        edge.metrics.requests.uncached += newUncached;
        edge.metrics.requests.rate = newRequests / 10; // requests per second
        
        edge.metrics.bandwidth.total += newRequests * 0.1; // GB
        edge.metrics.bandwidth.cached += newCached * 0.1;
        edge.metrics.bandwidth.uncached += newUncached * 0.1;
        edge.metrics.bandwidth.rate = newRequests * 0.01; // MB/s
        
        edge.metrics.performance.cacheHitRatio = (edge.metrics.requests.cached / edge.metrics.requests.total) * 100;
        edge.metrics.lastUpdated = new Date();
        
        this.edges.set(edge.id, edge);
      }
    } catch (error) {
      logger.error('Error updating CDN metrics:', error);
    }
  }

  /**
   * Get cache layer by ID
   */
  async getCacheLayer(layerId: string): Promise<CacheLayer | null> {
    try {
      const layer = this.layers.get(layerId);
      return layer || null;
    } catch (error) {
      logger.error('Error getting cache layer:', error);
      return null;
    }
  }

  /**
   * Get all cache layers
   */
  async getAllCacheLayers(): Promise<CacheLayer[]> {
    try {
      return Array.from(this.layers.values());
    } catch (error) {
      logger.error('Error getting all cache layers:', error);
      return [];
    }
  }

  /**
   * Get CDN edge by ID
   */
  async getCDNEdge(edgeId: string): Promise<CDNEdge | null> {
    try {
      const edge = this.edges.get(edgeId);
      return edge || null;
    } catch (error) {
      logger.error('Error getting CDN edge:', error);
      return null;
    }
  }

  /**
   * Get all CDN edges
   */
  async getAllCDNEdges(): Promise<CDNEdge[]> {
    try {
      return Array.from(this.edges.values());
    } catch (error) {
      logger.error('Error getting all CDN edges:', error);
      return [];
    }
  }

  /**
   * Get cache strategy by ID
   */
  async getCacheStrategy(strategyId: string): Promise<CacheStrategy | null> {
    try {
      const strategy = this.strategies.get(strategyId);
      return strategy || null;
    } catch (error) {
      logger.error('Error getting cache strategy:', error);
      return null;
    }
  }

  /**
   * Get all cache strategies
   */
  async getAllCacheStrategies(): Promise<CacheStrategy[]> {
    try {
      return Array.from(this.strategies.values());
    } catch (error) {
      logger.error('Error getting all cache strategies:', error);
      return [];
    }
  }

  /**
   * Get cache tag by ID
   */
  async getCacheTag(tagId: string): Promise<CacheTag | null> {
    try {
      const tag = this.tags.get(tagId);
      return tag || null;
    } catch (error) {
      logger.error('Error getting cache tag:', error);
      return null;
    }
  }

  /**
   * Get all cache tags
   */
  async getAllCacheTags(): Promise<CacheTag[]> {
    try {
      return Array.from(this.tags.values());
    } catch (error) {
      logger.error('Error getting all cache tags:', error);
      return [];
    }
  }

  /**
   * Get cache warmup by ID
   */
  async getCacheWarmup(warmupId: string): Promise<CacheWarmup | null> {
    try {
      const warmup = this.warmups.get(warmupId);
      return warmup || null;
    } catch (error) {
      logger.error('Error getting cache warmup:', error);
      return null;
    }
  }

  /**
   * Get all cache warmups
   */
  async getAllCacheWarmups(): Promise<CacheWarmup[]> {
    try {
      return Array.from(this.warmups.values());
    } catch (error) {
      logger.error('Error getting all cache warmups:', error);
      return [];
    }
  }

  /**
   * Get cache analytics by ID
   */
  async getCacheAnalytics(analyticsId: string): Promise<CacheAnalytics | null> {
    try {
      const analytics = this.analytics.get(analyticsId);
      return analytics || null;
    } catch (error) {
      logger.error('Error getting cache analytics:', error);
      return null;
    }
  }

  /**
   * Get all cache analytics
   */
  async getAllCacheAnalytics(): Promise<CacheAnalytics[]> {
    try {
      return Array.from(this.analytics.values());
    } catch (error) {
      logger.error('Error getting all cache analytics:', error);
      return [];
    }
  }

  /**
   * Clear advanced caching service cache
   */
  async clearCache(): Promise<void> {
    try {
      const keys = await redisManager.keys(`${this.ADVANCED_CACHING_CACHE_PREFIX}*`);
      if (keys.length > 0) {
        await Promise.all(keys.map(key => redisManager.del(key)));
        logger.info(`Cleared ${keys.length} advanced caching service cache keys`);
      }
    } catch (error) {
      logger.error('Error clearing advanced caching service cache:', error);
    }
  }
}

export const advancedCachingService = new AdvancedCachingService();
export default advancedCachingService;
