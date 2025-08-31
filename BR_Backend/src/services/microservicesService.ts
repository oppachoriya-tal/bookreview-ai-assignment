import { PrismaClient } from '@prisma/client';
import { redisManager } from '../config/redis';
import { logger } from '../config/logger';
import { config } from '../config/environment';
import { EventEmitter } from 'events';
import { v4 as uuidv4 } from 'uuid';

const prisma = new PrismaClient();

export interface Microservice {
  id: string;
  name: string;
  description: string;
  version: string;
  status: 'running' | 'stopped' | 'starting' | 'stopping' | 'failed' | 'maintenance';
  type: 'user' | 'book' | 'review' | 'search' | 'notification' | 'analytics' | 'payment' | 'auth';
  port: number;
  healthEndpoint: string;
  dependencies: string[];
  endpoints: ServiceEndpoint[];
  configuration: ServiceConfiguration;
  metrics: ServiceMetrics;
  createdAt: Date;
  updatedAt: Date;
  lastHeartbeat: Date;
  metadata: Record<string, any>;
}

export interface ServiceEndpoint {
  id: string;
  path: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  description: string;
  authentication: boolean;
  rateLimit: number;
  timeout: number;
  version: string;
  deprecated: boolean;
  documentation: string;
}

export interface ServiceConfiguration {
  environment: string;
  database: {
    url: string;
    poolSize: number;
    timeout: number;
  };
  redis: {
    url: string;
    ttl: number;
    maxMemory: string;
  };
  logging: {
    level: string;
    format: string;
    destination: string;
  };
  monitoring: {
    enabled: boolean;
    metrics: boolean;
    tracing: boolean;
    healthChecks: boolean;
  };
  security: {
    jwtSecret: string;
    cors: string[];
    rateLimiting: boolean;
    encryption: boolean;
  };
}

export interface ServiceMetrics {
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
  };
  errors: {
    total: number;
    rate: number;
    byType: Record<string, number>;
    byEndpoint: Record<string, number>;
  };
  resources: {
    cpu: number;
    memory: number;
    disk: number;
    network: number;
  };
  uptime: {
    total: number;
    percentage: number;
    lastRestart: Date;
  };
}

export interface ServiceDiscovery {
  id: string;
  serviceId: string;
  host: string;
  port: number;
  protocol: 'http' | 'https' | 'grpc';
  healthStatus: 'healthy' | 'unhealthy' | 'unknown';
  loadBalancer: string;
  region: string;
  availabilityZone: string;
  tags: Record<string, string>;
  lastUpdated: Date;
}

export interface InterServiceCommunication {
  id: string;
  sourceService: string;
  targetService: string;
  method: 'http' | 'grpc' | 'message_queue' | 'event_stream';
  endpoint: string;
  authentication: boolean;
  timeout: number;
  retries: number;
  circuitBreaker: CircuitBreakerConfig;
  metrics: CommunicationMetrics;
  createdAt: Date;
  lastUsed: Date;
}

export interface CircuitBreakerConfig {
  enabled: boolean;
  failureThreshold: number;
  recoveryTimeout: number;
  halfOpenState: boolean;
  currentFailures: number;
  lastFailureTime?: Date;
  status: 'closed' | 'open' | 'half-open';
}

export interface CommunicationMetrics {
  requests: number;
  failures: number;
  timeouts: number;
  averageResponseTime: number;
  successRate: number;
  lastRequestTime: Date;
}

export interface ServiceMesh {
  id: string;
  name: string;
  type: 'istio' | 'linkerd' | 'consul' | 'custom';
  version: string;
  status: 'active' | 'inactive' | 'maintenance';
  features: {
    trafficManagement: boolean;
    security: boolean;
    observability: boolean;
    policy: boolean;
  };
  configuration: MeshConfiguration;
  services: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface MeshConfiguration {
  routing: {
    loadBalancing: string;
    retryPolicy: RetryPolicy;
    timeoutPolicy: TimeoutPolicy;
    circuitBreaker: CircuitBreakerConfig;
  };
  security: {
    mTLS: boolean;
    authorization: boolean;
    rateLimiting: boolean;
  };
  observability: {
    metrics: boolean;
    tracing: boolean;
    logging: boolean;
  };
}

export interface RetryPolicy {
  attempts: number;
  initialDelay: number;
  maxDelay: number;
  backoffMultiplier: number;
}

export interface TimeoutPolicy {
  requestTimeout: number;
  idleTimeout: number;
  maxLifetime: number;
}

export interface ServiceRegistry {
  id: string;
  name: string;
  type: 'consul' | 'etcd' | 'eureka' | 'kubernetes' | 'custom';
  endpoint: string;
  status: 'active' | 'inactive' | 'maintenance';
  services: string[];
  healthChecks: HealthCheck[];
  lastSync: Date;
  metadata: Record<string, any>;
}

export interface HealthCheck {
  id: string;
  serviceId: string;
  type: 'http' | 'tcp' | 'grpc' | 'command';
  endpoint: string;
  interval: number;
  timeout: number;
  healthyThreshold: number;
  unhealthyThreshold: number;
  lastCheck: Date;
  status: 'healthy' | 'unhealthy' | 'unknown';
}

export interface MicroservicesConfig {
  enabled: boolean;
  architecture: 'monolithic' | 'microservices' | 'hybrid';
  serviceDiscovery: boolean;
  loadBalancing: boolean;
  circuitBreaker: boolean;
  distributedTracing: boolean;
  monitoring: {
    metrics: boolean;
    logging: boolean;
    alerting: boolean;
  };
  security: {
    serviceToService: boolean;
    encryption: boolean;
    authentication: boolean;
  };
}

export class MicroservicesService extends EventEmitter {
  private readonly CACHE_TTL = 1800; // 30 minutes
  private readonly MICROSERVICES_CACHE_PREFIX = 'microservices:';
  private config: MicroservicesConfig;
  private services: Map<string, Microservice>;
  private serviceDiscovery: Map<string, ServiceDiscovery>;
  private communications: Map<string, InterServiceCommunication>;
  private serviceMesh: Map<string, ServiceMesh>;
  private serviceRegistry: Map<string, ServiceRegistry>;
  private healthCheckInterval?: NodeJS.Timeout;

  constructor() {
    super();
    this.config = this.getDefaultConfig();
    this.services = new Map();
    this.serviceDiscovery = new Map();
    this.communications = new Map();
    this.serviceMesh = new Map();
    this.serviceRegistry = new Map();
    
    this.initializeDefaultServices();
    this.initializeServiceMesh();
    this.initializeServiceRegistry();
    this.startHealthChecks();
  }

  private getDefaultConfig(): MicroservicesConfig {
    return {
      enabled: true,
      architecture: 'microservices',
      serviceDiscovery: true,
      loadBalancing: true,
      circuitBreaker: true,
      distributedTracing: true,
      monitoring: {
        metrics: true,
        logging: true,
        alerting: true,
      },
      security: {
        serviceToService: true,
        encryption: true,
        authentication: true,
      },
    };
  }

  private initializeDefaultServices(): void {
    const defaultServices: Microservice[] = [
      {
        id: 'user-service',
        name: 'User Service',
        description: 'Manages user accounts, authentication, and profiles',
        version: '1.0.0',
        status: 'running',
        type: 'user',
        port: 3001,
        healthEndpoint: '/health',
        dependencies: ['auth-service', 'notification-service'],
        endpoints: [
          {
            id: 'get-users',
            path: '/api/users',
            method: 'GET',
            description: 'Get all users',
            authentication: true,
            rateLimit: 100,
            timeout: 5000,
            version: 'v1',
            deprecated: false,
            documentation: '/docs/users#get-users',
          },
          {
            id: 'create-user',
            path: '/api/users',
            method: 'POST',
            description: 'Create new user',
            authentication: false,
            rateLimit: 10,
            timeout: 10000,
            version: 'v1',
            deprecated: false,
            documentation: '/docs/users#create-user',
          },
          {
            id: 'get-user-profile',
            path: '/api/users/:id/profile',
            method: 'GET',
            description: 'Get user profile',
            authentication: true,
            rateLimit: 1000,
            timeout: 3000,
            version: 'v1',
            deprecated: false,
            documentation: '/docs/users#get-user-profile',
          },
        ],
        configuration: {
          environment: 'production',
          database: {
            url: 'postgresql://user:password@user-db:5432/userdb',
            poolSize: 20,
            timeout: 5000,
          },
          redis: {
            url: 'redis://user-cache:6379',
            ttl: 3600,
            maxMemory: '512mb',
          },
          logging: {
            level: 'info',
            format: 'json',
            destination: 'stdout',
          },
          monitoring: {
            enabled: true,
            metrics: true,
            tracing: true,
            healthChecks: true,
          },
          security: {
            jwtSecret: 'user-service-secret',
            cors: ['https://bookreview.com'],
            rateLimiting: true,
            encryption: true,
          },
        },
        metrics: {
          requests: {
            total: 10000,
            successful: 9850,
            failed: 150,
            rate: 50,
          },
          responseTime: {
            average: 120,
            median: 100,
            p90: 200,
            p95: 300,
            p99: 500,
          },
          errors: {
            total: 150,
            rate: 0.75,
            byType: {
              'validation_error': 50,
              'database_error': 30,
              'authentication_error': 20,
              'other': 50,
            },
            byEndpoint: {
              '/api/users': 30,
              '/api/users/:id/profile': 20,
              '/api/users/:id': 100,
            },
          },
          resources: {
            cpu: 45,
            memory: 60,
            disk: 30,
            network: 25,
          },
          uptime: {
            total: 86400000, // 24 hours in milliseconds
            percentage: 99.8,
            lastRestart: new Date(Date.now() - 86400000),
          },
        },
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date(),
        lastHeartbeat: new Date(),
        metadata: {
          team: 'user-platform',
          repository: 'https://github.com/bookreview/user-service',
          deployment: 'kubernetes',
        },
      },
      {
        id: 'book-service',
        name: 'Book Service',
        description: 'Manages book catalog, metadata, and content',
        version: '1.0.0',
        status: 'running',
        type: 'book',
        port: 3002,
        healthEndpoint: '/health',
        dependencies: ['search-service', 'file-service'],
        endpoints: [
          {
            id: 'get-books',
            path: '/api/books',
            method: 'GET',
            description: 'Get all books',
            authentication: false,
            rateLimit: 1000,
            timeout: 3000,
            version: 'v1',
            deprecated: false,
            documentation: '/docs/books#get-books',
          },
          {
            id: 'create-book',
            path: '/api/books',
            method: 'POST',
            description: 'Create new book',
            authentication: true,
            rateLimit: 10,
            timeout: 15000,
            version: 'v1',
            deprecated: false,
            documentation: '/docs/books#create-book',
          },
          {
            id: 'get-book-details',
            path: '/api/books/:id',
            method: 'GET',
            description: 'Get book details',
            authentication: false,
            rateLimit: 2000,
            timeout: 2000,
            version: 'v1',
            deprecated: false,
            documentation: '/docs/books#get-book-details',
          },
        ],
        configuration: {
          environment: 'production',
          database: {
            url: 'postgresql://user:password@book-db:5432/bookdb',
            poolSize: 25,
            timeout: 5000,
          },
          redis: {
            url: 'redis://book-cache:6379',
            ttl: 7200,
            maxMemory: '1gb',
          },
          logging: {
            level: 'info',
            format: 'json',
            destination: 'stdout',
          },
          monitoring: {
            enabled: true,
            metrics: true,
            tracing: true,
            healthChecks: true,
          },
          security: {
            jwtSecret: 'book-service-secret',
            cors: ['https://bookreview.com'],
            rateLimiting: true,
            encryption: true,
          },
        },
        metrics: {
          requests: {
            total: 25000,
            successful: 24750,
            failed: 250,
            rate: 125,
          },
          responseTime: {
            average: 80,
            median: 60,
            p90: 150,
            p95: 250,
            p99: 400,
          },
          errors: {
            total: 250,
            rate: 1.0,
            byType: {
              'validation_error': 100,
              'database_error': 50,
              'file_error': 50,
              'other': 50,
            },
            byEndpoint: {
              '/api/books': 50,
              '/api/books/:id': 150,
              '/api/books/search': 50,
            },
          },
          resources: {
            cpu: 55,
            memory: 70,
            disk: 45,
            network: 35,
          },
          uptime: {
            total: 86400000,
            percentage: 99.9,
            lastRestart: new Date(Date.now() - 86400000),
          },
        },
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date(),
        lastHeartbeat: new Date(),
        metadata: {
          team: 'content-platform',
          repository: 'https://github.com/bookreview/book-service',
          deployment: 'kubernetes',
        },
      },
      {
        id: 'review-service',
        name: 'Review Service',
        description: 'Manages book reviews, ratings, and comments',
        version: '1.0.0',
        status: 'running',
        type: 'review',
        port: 3003,
        healthEndpoint: '/health',
        dependencies: ['user-service', 'book-service', 'notification-service'],
        endpoints: [
          {
            id: 'get-reviews',
            path: '/api/reviews',
            method: 'GET',
            description: 'Get all reviews',
            authentication: false,
            rateLimit: 1000,
            timeout: 3000,
            version: 'v1',
            deprecated: false,
            documentation: '/docs/reviews#get-reviews',
          },
          {
            id: 'create-review',
            path: '/api/reviews',
            method: 'POST',
            description: 'Create new review',
            authentication: true,
            rateLimit: 5,
            timeout: 10000,
            version: 'v1',
            deprecated: false,
            documentation: '/docs/reviews#create-review',
          },
          {
            id: 'get-book-reviews',
            path: '/api/books/:bookId/reviews',
            method: 'GET',
            description: 'Get reviews for specific book',
            authentication: false,
            rateLimit: 2000,
            timeout: 2000,
            version: 'v1',
            deprecated: false,
            documentation: '/docs/reviews#get-book-reviews',
          },
        ],
        configuration: {
          environment: 'production',
          database: {
            url: 'postgresql://user:password@review-db:5432/reviewdb',
            poolSize: 20,
            timeout: 5000,
          },
          redis: {
            url: 'redis://review-cache:6379',
            ttl: 1800,
            maxMemory: '512mb',
          },
          logging: {
            level: 'info',
            format: 'json',
            destination: 'stdout',
          },
          monitoring: {
            enabled: true,
            metrics: true,
            tracing: true,
            healthChecks: true,
          },
          security: {
            jwtSecret: 'review-service-secret',
            cors: ['https://bookreview.com'],
            rateLimiting: true,
            encryption: true,
          },
        },
        metrics: {
          requests: {
            total: 15000,
            successful: 14850,
            failed: 150,
            rate: 75,
          },
          responseTime: {
            average: 100,
            median: 80,
            p90: 180,
            p95: 280,
            p99: 450,
          },
          errors: {
            total: 150,
            rate: 0.75,
            byType: {
              'validation_error': 60,
              'database_error': 30,
              'authorization_error': 30,
              'other': 30,
            },
            byEndpoint: {
              '/api/reviews': 30,
              '/api/books/:bookId/reviews': 80,
              '/api/reviews/:id': 40,
            },
          },
          resources: {
            cpu: 40,
            memory: 55,
            disk: 25,
            network: 20,
          },
          uptime: {
            total: 86400000,
            percentage: 99.7,
            lastRestart: new Date(Date.now() - 86400000),
          },
        },
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date(),
        lastHeartbeat: new Date(),
        metadata: {
          team: 'content-platform',
          repository: 'https://github.com/bookreview/review-service',
          deployment: 'kubernetes',
        },
      },
    ];

    defaultServices.forEach(service => {
      this.services.set(service.id, service);
      
      // Create service discovery entry
      const discovery: ServiceDiscovery = {
        id: `${service.id}-discovery`,
        serviceId: service.id,
        host: `${service.name.toLowerCase().replace(' ', '-')}.bookreview.svc.cluster.local`,
        port: service.port,
        protocol: 'http',
        healthStatus: 'healthy',
        loadBalancer: 'kubernetes',
        region: 'us-west-2',
        availabilityZone: 'us-west-2a',
        tags: {
          environment: 'production',
          service: service.type,
          version: service.version,
        },
        lastUpdated: new Date(),
      };
      
      this.serviceDiscovery.set(discovery.id, discovery);
    });
  }

  private initializeServiceMesh(): void {
    const defaultMesh: ServiceMesh = {
      id: 'bookreview-mesh',
      name: 'BookReview Service Mesh',
      description: 'Istio-based service mesh for microservices',
      type: 'istio',
      version: '1.18.0',
      status: 'active',
      features: {
        trafficManagement: true,
        security: true,
        observability: true,
        policy: true,
      },
      configuration: {
        routing: {
          loadBalancing: 'round_robin',
          retryPolicy: {
            attempts: 3,
            initialDelay: 1000,
            maxDelay: 10000,
            backoffMultiplier: 2,
          },
          timeoutPolicy: {
            requestTimeout: 30000,
            idleTimeout: 60000,
            maxLifetime: 300000,
          },
          circuitBreaker: {
            enabled: true,
            failureThreshold: 5,
            recoveryTimeout: 30000,
            halfOpenState: false,
            currentFailures: 0,
            status: 'closed',
          },
        },
        security: {
          mTLS: true,
          authorization: true,
          rateLimiting: true,
        },
        observability: {
          metrics: true,
          tracing: true,
          logging: true,
        },
      },
      services: Array.from(this.services.keys()),
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date(),
    };

    this.serviceMesh.set('bookreview-mesh', defaultMesh);
  }

  private initializeServiceRegistry(): void {
    const defaultRegistry: ServiceRegistry = {
      id: 'bookreview-registry',
      name: 'BookReview Service Registry',
      description: 'Kubernetes-based service registry',
      type: 'kubernetes',
      endpoint: 'https://kubernetes.default.svc',
      status: 'active',
      services: Array.from(this.services.keys()),
      healthChecks: Array.from(this.services.values()).map(service => ({
        id: `${service.id}-health`,
        serviceId: service.id,
        type: 'http',
        endpoint: `${service.healthEndpoint}`,
        interval: 30000,
        timeout: 5000,
        healthyThreshold: 2,
        unhealthyThreshold: 3,
        lastCheck: new Date(),
        status: 'healthy',
      })),
      lastSync: new Date(),
      metadata: {
        provider: 'kubernetes',
        namespace: 'bookreview',
        cluster: 'bookreview-cluster',
      },
    };

    this.serviceRegistry.set('bookreview-registry', defaultRegistry);
  }

  private startHealthChecks(): void {
    if (this.healthCheckInterval) {
      clearInterval(this.healthCheckInterval);
    }

    this.healthCheckInterval = setInterval(async () => {
      try {
        await this.performHealthChecks();
      } catch (error) {
        logger.error('Error during health checks:', error);
      }
    }, 30000); // Check every 30 seconds
  }

  /**
   * Perform health checks on all services
   */
  private async performHealthChecks(): Promise<void> {
    try {
      for (const service of this.services.values()) {
        // Simulate health check
        const isHealthy = Math.random() > 0.05; // 95% health rate
        
        if (isHealthy) {
          service.status = 'running';
          service.lastHeartbeat = new Date();
          
          // Update service discovery
          const discovery = Array.from(this.serviceDiscovery.values())
            .find(d => d.serviceId === service.id);
          if (discovery) {
            discovery.healthStatus = 'healthy';
            discovery.lastUpdated = new Date();
          }
        } else {
          service.status = 'failed';
          service.lastHeartbeat = new Date();
          
          // Update service discovery
          const discovery = Array.from(this.serviceDiscovery.values())
            .find(d => d.serviceId === service.id);
          if (discovery) {
            discovery.healthStatus = 'unhealthy';
            discovery.lastUpdated = new Date();
          }
          
          // Emit service failure event
          this.emit('serviceFailed', {
            serviceId: service.id,
            name: service.name,
            timestamp: new Date(),
          });
        }
        
        this.services.set(service.id, service);
      }
      
      logger.debug('Health checks completed');
    } catch (error) {
      logger.error('Error performing health checks:', error);
    }
  }

  /**
   * Get service by ID
   */
  async getService(serviceId: string): Promise<Microservice | null> {
    try {
      // Check cache first
      const cached = await redisManager.get(`${this.MICROSERVICES_CACHE_PREFIX}service:${serviceId}`);
      if (cached) {
        return JSON.parse(cached);
      }

      const service = this.services.get(serviceId);
      if (service) {
        await this.cacheService(service);
      }

      return service || null;
    } catch (error) {
      logger.error('Error getting service:', error);
      return null;
    }
  }

  /**
   * Get all services
   */
  async getAllServices(): Promise<Microservice[]> {
    try {
      const cacheKey = `${this.MICROSERVICES_CACHE_PREFIX}all_services`;
      
      // Check cache first
      const cached = await redisManager.get(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }

      const services = Array.from(this.services.values());
      
      // Cache result
      await redisManager.set(cacheKey, JSON.stringify(services), this.CACHE_TTL);

      return services;
    } catch (error) {
      logger.error('Error getting all services:', error);
      return [];
    }
  }

  /**
   * Get service discovery information
   */
  async getServiceDiscovery(serviceId: string): Promise<ServiceDiscovery | null> {
    try {
      const discovery = Array.from(this.serviceDiscovery.values())
        .find(d => d.serviceId === serviceId);
      return discovery || null;
    } catch (error) {
      logger.error('Error getting service discovery:', error);
      return null;
    }
  }

  /**
   * Get all service discovery entries
   */
  async getAllServiceDiscovery(): Promise<ServiceDiscovery[]> {
    try {
      return Array.from(this.serviceDiscovery.values());
    } catch (error) {
      logger.error('Error getting all service discovery:', error);
      return [];
    }
  }

  /**
   * Get service mesh configuration
   */
  async getServiceMesh(meshId: string): Promise<ServiceMesh | null> {
    try {
      const mesh = this.serviceMesh.get(meshId);
      return mesh || null;
    } catch (error) {
      logger.error('Error getting service mesh:', error);
      return null;
    }
  }

  /**
   * Get service registry
   */
  async getServiceRegistry(registryId: string): Promise<ServiceRegistry | null> {
    try {
      const registry = this.serviceRegistry.get(registryId);
      return registry || null;
    } catch (error) {
      logger.error('Error getting service registry:', error);
      return null;
    }
  }

  /**
   * Get service health status
   */
  async getServiceHealth(serviceId: string): Promise<{
    service: Microservice;
    discovery: ServiceDiscovery;
    health: HealthCheck;
  } | null> {
    try {
      const service = this.services.get(serviceId);
      if (!service) return null;

      const discovery = Array.from(this.serviceDiscovery.values())
        .find(d => d.serviceId === serviceId);
      if (!discovery) return null;

      const registry = Array.from(this.serviceRegistry.values())[0];
      const health = registry.healthChecks.find(h => h.serviceId === serviceId);
      if (!health) return null;

      return { service, discovery, health };
    } catch (error) {
      logger.error('Error getting service health:', error);
      return null;
    }
  }

  /**
   * Get service metrics
   */
  async getServiceMetrics(serviceId: string): Promise<ServiceMetrics | null> {
    try {
      const service = this.services.get(serviceId);
      return service?.metrics || null;
    } catch (error) {
      logger.error('Error getting service metrics:', error);
      return null;
    }
  }

  /**
   * Get all service metrics
   */
  async getAllServiceMetrics(): Promise<Record<string, ServiceMetrics>> {
    try {
      const metrics: Record<string, ServiceMetrics> = {};
      
      for (const service of this.services.values()) {
        metrics[service.id] = service.metrics;
      }
      
      return metrics;
    } catch (error) {
      logger.error('Error getting all service metrics:', error);
      return {};
    }
  }

  /**
   * Create inter-service communication
   */
  async createCommunication(data: Omit<InterServiceCommunication, 'id' | 'createdAt' | 'lastUsed'>): Promise<InterServiceCommunication> {
    try {
      const communication: InterServiceCommunication = {
        id: uuidv4(),
        ...data,
        createdAt: new Date(),
        lastUsed: new Date(),
      };

      this.communications.set(communication.id, communication);

      // Emit communication created event
      this.emit('communicationCreated', {
        communicationId: communication.id,
        sourceService: communication.sourceService,
        targetService: communication.targetService,
        method: communication.method,
        timestamp: new Date(),
      });

      logger.info(`Created inter-service communication: ${communication.sourceService} -> ${communication.targetService}`);
      return communication;
    } catch (error) {
      logger.error('Error creating inter-service communication:', error);
      throw error;
    }
  }

  /**
   * Get inter-service communications
   */
  async getCommunications(serviceId?: string): Promise<InterServiceCommunication[]> {
    try {
      let communications = Array.from(this.communications.values());
      
      if (serviceId) {
        communications = communications.filter(c => 
          c.sourceService === serviceId || c.targetService === serviceId
        );
      }
      
      return communications;
    } catch (error) {
      logger.error('Error getting inter-service communications:', error);
      return [];
    }
  }

  // Private helper methods
  private async cacheService(service: Microservice): Promise<void> {
    try {
      await redisManager.set(
        `${this.MICROSERVICES_CACHE_PREFIX}service:${service.id}`,
        JSON.stringify(service),
        this.CACHE_TTL
      );
    } catch (error) {
      logger.error('Error caching service:', error);
    }
  }

  /**
   * Clear microservices service cache
   */
  async clearCache(): Promise<void> {
    try {
      const keys = await redisManager.keys(`${this.MICROSERVICES_CACHE_PREFIX}*`);
      if (keys.length > 0) {
        await Promise.all(keys.map(key => redisManager.del(key)));
        logger.info(`Cleared ${keys.length} microservices service cache keys`);
      }
    } catch (error) {
      logger.error('Error clearing microservices service cache:', error);
    }
  }
}

export const microservicesService = new MicroservicesService();
export default microservicesService;
