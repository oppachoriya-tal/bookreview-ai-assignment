import { PrismaClient } from '@prisma/client';
import { redisManager } from '../config/redis';
import { logger } from '../config/logger';
import { config } from '../config/environment';
import { EventEmitter } from 'events';
import { v4 as uuidv4 } from 'uuid';

const prisma = new PrismaClient();

export interface ApiGateway {
  id: string;
  name: string;
  description: string;
  version: string;
  status: 'active' | 'inactive' | 'maintenance' | 'error';
  configuration: GatewayConfiguration;
  routes: ApiRoute[];
  policies: GatewayPolicy[];
  metrics: GatewayMetrics;
  createdAt: Date;
  updatedAt: Date;
  metadata: Record<string, any>;
}

export interface GatewayConfiguration {
  server: {
    host: string;
    port: number;
    protocol: 'http' | 'https';
    ssl: {
      enabled: boolean;
      certificate: string;
      privateKey: string;
    };
  };
  loadBalancing: {
    enabled: boolean;
    algorithm: 'round_robin' | 'least_connections' | 'ip_hash' | 'weighted';
    healthChecks: boolean;
    failover: boolean;
  };
  caching: {
    enabled: boolean;
    ttl: number; // seconds
    maxSize: number; // MB
    strategy: 'lru' | 'lfu' | 'fifo';
  };
  monitoring: {
    metrics: boolean;
    logging: boolean;
    alerting: boolean;
    tracing: boolean;
  };
}

export interface ApiRoute {
  id: string;
  name: string;
  description: string;
  path: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH' | 'OPTIONS' | 'HEAD';
  service: string;
  endpoint: string;
  version: string;
  status: 'active' | 'inactive' | 'deprecated';
  authentication: boolean;
  authorization: string[];
  rateLimit: RateLimitConfig;
  caching: CacheConfig;
  transformation: TransformationConfig;
  documentation: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface RateLimitConfig {
  enabled: boolean;
  limit: number; // requests per window
  window: number; // seconds
  strategy: 'fixed' | 'sliding' | 'token_bucket';
  scope: 'ip' | 'user' | 'api_key' | 'global';
  headers: boolean;
  retryAfter: boolean;
}

export interface CacheConfig {
  enabled: boolean;
  ttl: number; // seconds
  keyPattern: string;
  invalidation: string[];
  compression: boolean;
  maxSize: number; // MB
}

export interface TransformationConfig {
  request: {
    headers: Record<string, string>;
    query: Record<string, string>;
    body: Record<string, any>;
  };
  response: {
    headers: Record<string, string>;
    status: number;
    body: Record<string, any>;
  };
}

export interface GatewayPolicy {
  id: string;
  name: string;
  description: string;
  type: 'authentication' | 'authorization' | 'rate_limiting' | 'caching' | 'transformation' | 'logging' | 'monitoring';
  priority: number;
  enabled: boolean;
  configuration: Record<string, any>;
  conditions: PolicyCondition[];
  actions: PolicyAction[];
  createdAt: Date;
  updatedAt: Date;
}

export interface PolicyCondition {
  id: string;
  field: string;
  operator: 'eq' | 'ne' | 'gt' | 'lt' | 'gte' | 'lte' | 'in' | 'not_in' | 'contains' | 'regex';
  value: any;
  logicalOperator: 'and' | 'or';
}

export interface PolicyAction {
  id: string;
  type: 'allow' | 'deny' | 'redirect' | 'rewrite' | 'cache' | 'log' | 'notify';
  configuration: Record<string, any>;
  order: number;
}

export interface GatewayMetrics {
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
    byRoute: Record<string, number>;
  };
  throughput: {
    requestsPerSecond: number;
    bytesPerSecond: number;
    concurrentConnections: number;
  };
  cache: {
    hits: number;
    misses: number;
    hitRatio: number;
    size: number;
  };
  lastUpdated: Date;
}

export interface ApiKey {
  id: string;
  name: string;
  description: string;
  key: string;
  hash: string;
  status: 'active' | 'inactive' | 'revoked';
  permissions: string[];
  rateLimit: RateLimitConfig;
  usage: {
    totalRequests: number;
    lastUsed: Date;
    dailyLimit: number;
    monthlyLimit: number;
  };
  expiresAt?: Date;
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;
}

export interface ApiPlan {
  id: string;
  name: string;
  description: string;
  price: number;
  currency: string;
  billingCycle: 'monthly' | 'yearly' | 'pay_per_use';
  features: string[];
  limits: {
    requestsPerDay: number;
    requestsPerMonth: number;
    concurrentConnections: number;
    storage: number; // MB
  };
  status: 'active' | 'inactive' | 'deprecated';
  createdAt: Date;
  updatedAt: Date;
}

export interface ApiSubscription {
  id: string;
  planId: string;
  userId: string;
  apiKeyId: string;
  status: 'active' | 'suspended' | 'cancelled' | 'expired';
  startDate: Date;
  endDate?: Date;
  usage: {
    requestsThisMonth: number;
    requestsThisDay: number;
    storageUsed: number; // MB
    lastRequest: Date;
  };
  billing: {
    nextBillingDate: Date;
    amount: number;
    currency: string;
    status: 'pending' | 'paid' | 'failed';
  };
  createdAt: Date;
  updatedAt: Date;
}

export interface ApiDocumentation {
  id: string;
  title: string;
  description: string;
  version: string;
  format: 'openapi' | 'swagger' | 'raml' | 'markdown' | 'html';
  content: string;
  routes: string[];
  examples: ApiExample[];
  status: 'draft' | 'published' | 'archived';
  createdAt: Date;
  updatedAt: Date;
  publishedAt?: Date;
  publishedBy?: string;
}

export interface ApiExample {
  id: string;
  name: string;
  description: string;
  routeId: string;
  method: string;
  request: {
    headers: Record<string, string>;
    query: Record<string, string>;
    body: any;
  };
  response: {
    status: number;
    headers: Record<string, string>;
    body: any;
  };
  createdAt: Date;
}

export interface GatewayConfig {
  enabled: boolean;
  defaultVersion: string;
  authentication: {
    enabled: boolean;
    methods: string[];
    jwt: boolean;
    oauth: boolean;
    apiKey: boolean;
  };
  rateLimiting: {
    enabled: boolean;
    defaultLimit: number;
    defaultWindow: number;
  };
  caching: {
    enabled: boolean;
    defaultTTL: number;
    maxSize: number;
  };
  monitoring: {
    metrics: boolean;
    logging: boolean;
    alerting: boolean;
    tracing: boolean;
  };
  security: {
    cors: boolean;
    corsOrigins: string[];
    rateLimiting: boolean;
    requestValidation: boolean;
    responseValidation: boolean;
  };
}

export class ApiGatewayService extends EventEmitter {
  private readonly CACHE_TTL = 1800; // 30 minutes
  private readonly API_GATEWAY_CACHE_PREFIX = 'api_gateway:';
  private config: GatewayConfig;
  private gateways: Map<string, ApiGateway>;
  private routes: Map<string, ApiRoute>;
  private policies: Map<string, GatewayPolicy>;
  private apiKeys: Map<string, ApiKey>;
  private plans: Map<string, ApiPlan>;
  private subscriptions: Map<string, ApiSubscription>;
  private documentation: Map<string, ApiDocumentation>;
  private requestProcessingInterval?: NodeJS.Timeout;

  constructor() {
    super();
    this.config = this.getDefaultConfig();
    this.gateways = new Map();
    this.routes = new Map();
    this.policies = new Map();
    this.apiKeys = new Map();
    this.plans = new Map();
    this.subscriptions = new Map();
    this.documentation = new Map();
    
    this.initializeDefaultGateway();
    this.initializeDefaultRoutes();
    this.initializeDefaultPolicies();
    this.initializeDefaultPlans();
    this.initializeDefaultDocumentation();
    this.startRequestProcessing();
  }

  private getDefaultConfig(): GatewayConfig {
    return {
      enabled: true,
      defaultVersion: 'v1',
      authentication: {
        enabled: true,
        methods: ['jwt', 'api_key', 'oauth'],
        jwt: true,
        oauth: true,
        apiKey: true,
      },
      rateLimiting: {
        enabled: true,
        defaultLimit: 1000,
        defaultWindow: 3600, // 1 hour
      },
      caching: {
        enabled: true,
        defaultTTL: 300, // 5 minutes
        maxSize: 100, // 100 MB
      },
      monitoring: {
        metrics: true,
        logging: true,
        alerting: true,
        tracing: true,
      },
      security: {
        cors: true,
        corsOrigins: ['https://bookreview.com', 'https://api.bookreview.com'],
        rateLimiting: true,
        requestValidation: true,
        responseValidation: true,
      },
    };
  }

  private initializeDefaultGateway(): void {
    const defaultGateway: ApiGateway = {
      id: 'bookreview-gateway',
      name: 'BookReview API Gateway',
      description: 'Main API Gateway for BookReview application',
      version: '1.0.0',
      status: 'active',
      configuration: {
        server: {
          host: '0.0.0.0',
          port: 8080,
          protocol: 'https',
          ssl: {
            enabled: true,
            certificate: '/etc/ssl/certs/bookreview.crt',
            privateKey: '/etc/ssl/private/bookreview.key',
          },
        },
        loadBalancing: {
          enabled: true,
          algorithm: 'least_connections',
          healthChecks: true,
          failover: true,
        },
        caching: {
          enabled: true,
          ttl: 300, // 5 minutes
          maxSize: 100, // 100 MB
          strategy: 'lru',
        },
        monitoring: {
          metrics: true,
          logging: true,
          alerting: true,
          tracing: true,
        },
      },
      routes: [],
      policies: [],
      metrics: {
        requests: {
          total: 1000000,
          successful: 985000,
          failed: 15000,
          rate: 500,
        },
        responseTime: {
          average: 45,
          median: 35,
          p90: 80,
          p95: 120,
          p99: 200,
        },
        errors: {
          total: 15000,
          rate: 7.5,
          byType: {
            'authentication_error': 5000,
            'authorization_error': 3000,
            'rate_limit_exceeded': 2000,
            'validation_error': 3000,
            'service_unavailable': 2000,
          },
          byRoute: {
            '/api/users': 3000,
            '/api/books': 5000,
            '/api/reviews': 3000,
            '/api/search': 2000,
            '/api/analytics': 2000,
          },
        },
        throughput: {
          requestsPerSecond: 500,
          bytesPerSecond: 2048, // 2 MB/s
          concurrentConnections: 100,
        },
        cache: {
          hits: 800000,
          misses: 200000,
          hitRatio: 80,
          size: 75, // 75 MB
        },
        lastUpdated: new Date(),
      },
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date(),
      metadata: {
        environment: 'production',
        team: 'platform',
        cluster: 'bookreview-gateway-cluster',
      },
    };

    this.gateways.set('bookreview-gateway', defaultGateway);
  }

  private initializeDefaultRoutes(): void {
    const defaultRoutes: ApiRoute[] = [
      {
        id: 'users-route',
        name: 'Users API Route',
        description: 'Route for user management endpoints',
        path: '/api/users',
        method: 'GET',
        service: 'user-service',
        endpoint: 'http://user-service:3001/api/users',
        version: 'v1',
        status: 'active',
        authentication: true,
        authorization: ['admin', 'user'],
        rateLimit: {
          enabled: true,
          limit: 1000,
          window: 3600,
          strategy: 'fixed',
          scope: 'user',
          headers: true,
          retryAfter: true,
        },
        caching: {
          enabled: true,
          ttl: 300,
          keyPattern: 'users:{userId}',
          invalidation: ['user-updated', 'user-deleted'],
          compression: true,
          maxSize: 10,
        },
        transformation: {
          request: {
            headers: { 'X-Service': 'user-service' },
            query: {},
            body: {},
          },
          response: {
            headers: { 'X-Cache': 'true' },
            status: 200,
            body: {},
          },
        },
        documentation: '/docs/users#get-users',
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date(),
      },
      {
        id: 'books-route',
        name: 'Books API Route',
        description: 'Route for book management endpoints',
        path: '/api/books',
        method: 'GET',
        service: 'book-service',
        endpoint: 'http://book-service:3002/api/books',
        version: 'v1',
        status: 'active',
        authentication: false,
        authorization: [],
        rateLimit: {
          enabled: true,
          limit: 2000,
          window: 3600,
          strategy: 'fixed',
          scope: 'ip',
          headers: true,
          retryAfter: true,
        },
        caching: {
          enabled: true,
          ttl: 600,
          keyPattern: 'books:{bookId}',
          invalidation: ['book-updated', 'book-deleted'],
          compression: true,
          maxSize: 20,
        },
        transformation: {
          request: {
            headers: { 'X-Service': 'book-service' },
            query: {},
            body: {},
          },
          response: {
            headers: { 'X-Cache': 'true' },
            status: 200,
            body: {},
          },
        },
        documentation: '/docs/books#get-books',
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date(),
      },
      {
        id: 'reviews-route',
        name: 'Reviews API Route',
        description: 'Route for review management endpoints',
        path: '/api/reviews',
        method: 'GET',
        service: 'review-service',
        endpoint: 'http://review-service:3003/api/reviews',
        version: 'v1',
        status: 'active',
        authentication: false,
        authorization: [],
        rateLimit: {
          enabled: true,
          limit: 1500,
          window: 3600,
          strategy: 'fixed',
          scope: 'ip',
          headers: true,
          retryAfter: true,
        },
        caching: {
          enabled: true,
          ttl: 300,
          keyPattern: 'reviews:{bookId}',
          invalidation: ['review-created', 'review-updated', 'review-deleted'],
          compression: true,
          maxSize: 15,
        },
        transformation: {
          request: {
            headers: { 'X-Service': 'review-service' },
            query: {},
            body: {},
          },
          response: {
            headers: { 'X-Cache': 'true' },
            status: 200,
            body: {},
          },
        },
        documentation: '/docs/reviews#get-reviews',
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date(),
      },
      {
        id: 'search-route',
        name: 'Search API Route',
        description: 'Route for search endpoints',
        path: '/api/search',
        method: 'GET',
        service: 'search-service',
        endpoint: 'http://search-service:3004/api/search',
        version: 'v1',
        status: 'active',
        authentication: false,
        authorization: [],
        rateLimit: {
          enabled: true,
          limit: 3000,
          window: 3600,
          strategy: 'fixed',
          scope: 'ip',
          headers: true,
          retryAfter: true,
        },
        caching: {
          enabled: true,
          ttl: 180,
          keyPattern: 'search:{query}',
          invalidation: ['content-updated'],
          compression: true,
          maxSize: 25,
        },
        transformation: {
          request: {
            headers: { 'X-Service': 'search-service' },
            query: {},
            body: {},
          },
          response: {
            headers: { 'X-Cache': 'true' },
            status: 200,
            body: {},
          },
        },
        documentation: '/docs/search#search',
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date(),
      },
    ];

    defaultRoutes.forEach(route => {
      this.routes.set(route.id, route);
      
      // Add route to gateway
      const gateway = this.gateways.get('bookreview-gateway');
      if (gateway) {
        gateway.routes.push(route.id);
        this.gateways.set(gateway.id, gateway);
      }
    });
  }

  private initializeDefaultPolicies(): void {
    const defaultPolicies: GatewayPolicy[] = [
      {
        id: 'authentication-policy',
        name: 'Authentication Policy',
        description: 'Enforces authentication for protected routes',
        type: 'authentication',
        priority: 1,
        enabled: true,
        configuration: {
          methods: ['jwt', 'api_key'],
          excludePaths: ['/health', '/metrics', '/docs'],
        },
        conditions: [
          {
            id: 'auth-required',
            field: 'route.authentication',
            operator: 'eq',
            value: true,
            logicalOperator: 'and',
          },
        ],
        actions: [
          {
            id: 'check-auth',
            type: 'allow',
            configuration: {
              validateToken: true,
              checkPermissions: true,
            },
            order: 1,
          },
        ],
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date(),
      },
      {
        id: 'rate-limiting-policy',
        name: 'Rate Limiting Policy',
        description: 'Enforces rate limiting for all routes',
        type: 'rate_limiting',
        priority: 2,
        enabled: true,
        configuration: {
          defaultLimit: 1000,
          defaultWindow: 3600,
        },
        conditions: [
          {
            id: 'rate-limit-enabled',
            field: 'route.rateLimit.enabled',
            operator: 'eq',
            value: true,
            logicalOperator: 'and',
          },
        ],
        actions: [
          {
            id: 'check-rate-limit',
            type: 'allow',
            configuration: {
              checkLimit: true,
              incrementCounter: true,
            },
            order: 1,
          },
        ],
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date(),
      },
      {
        id: 'caching-policy',
        name: 'Caching Policy',
        description: 'Enables caching for eligible responses',
        type: 'caching',
        priority: 3,
        enabled: true,
        configuration: {
          defaultTTL: 300,
          compression: true,
        },
        conditions: [
          {
            id: 'cache-enabled',
            field: 'route.caching.enabled',
            operator: 'eq',
            value: true,
            logicalOperator: 'and',
          },
          {
            id: 'method-get',
            field: 'request.method',
            operator: 'eq',
            value: 'GET',
            logicalOperator: 'and',
          },
        ],
        actions: [
          {
            id: 'check-cache',
            type: 'cache',
            configuration: {
              checkCache: true,
              storeResponse: true,
            },
            order: 1,
          },
        ],
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date(),
      },
    ];

    defaultPolicies.forEach(policy => {
      this.policies.set(policy.id, policy);
      
      // Add policy to gateway
      const gateway = this.gateways.get('bookreview-gateway');
      if (gateway) {
        gateway.policies.push(policy.id);
        this.gateways.set(gateway.id, gateway);
      }
    });
  }

  private initializeDefaultPlans(): void {
    const defaultPlans: ApiPlan[] = [
      {
        id: 'free-plan',
        name: 'Free Plan',
        description: 'Free tier for basic API usage',
        price: 0,
        currency: 'USD',
        billingCycle: 'monthly',
        features: ['Basic API access', 'Standard rate limits', 'Community support'],
        limits: {
          requestsPerDay: 1000,
          requestsPerMonth: 30000,
          concurrentConnections: 10,
          storage: 100, // 100 MB
        },
        status: 'active',
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date(),
      },
      {
        id: 'pro-plan',
        name: 'Pro Plan',
        description: 'Professional plan for developers and small businesses',
        price: 29.99,
        currency: 'USD',
        billingCycle: 'monthly',
        features: ['Advanced API access', 'Higher rate limits', 'Priority support', 'Analytics dashboard'],
        limits: {
          requestsPerDay: 10000,
          requestsPerMonth: 300000,
          concurrentConnections: 100,
          storage: 1000, // 1 GB
        },
        status: 'active',
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date(),
      },
      {
        id: 'enterprise-plan',
        name: 'Enterprise Plan',
        description: 'Enterprise plan for large organizations',
        price: 199.99,
        currency: 'USD',
        billingCycle: 'monthly',
        features: ['Unlimited API access', 'Custom rate limits', '24/7 support', 'Advanced analytics', 'Custom integrations'],
        limits: {
          requestsPerDay: 100000,
          requestsPerMonth: 3000000,
          concurrentConnections: 1000,
          storage: 10000, // 10 GB
        },
        status: 'active',
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date(),
      },
    ];

    defaultPlans.forEach(plan => {
      this.plans.set(plan.id, plan);
    });
  }

  private initializeDefaultDocumentation(): void {
    const defaultDoc: ApiDocumentation = {
      id: 'bookreview-api-docs',
      title: 'BookReview API Documentation',
      description: 'Comprehensive API documentation for BookReview application',
      version: '1.0.0',
      format: 'openapi',
      content: `
openapi: 3.0.0
info:
  title: BookReview API
  description: API for BookReview application
  version: 1.0.0
  contact:
    name: BookReview Team
    email: api@bookreview.com
servers:
  - url: https://api.bookreview.com/v1
    description: Production server
  - url: https://staging-api.bookreview.com/v1
    description: Staging server
paths:
  /users:
    get:
      summary: Get all users
      description: Retrieve a list of all users
      security:
        - BearerAuth: []
      parameters:
        - name: page
          in: query
          description: Page number
          schema:
            type: integer
            default: 1
        - name: limit
          in: query
          description: Number of items per page
          schema:
            type: integer
            default: 20
      responses:
        '200':
          description: Successful response
          content:
            application/json:
              schema:
                type: object
                properties:
                  data:
                    type: array
                    items:
                      $ref: '#/components/schemas/User'
                  pagination:
                    $ref: '#/components/schemas/Pagination'
        '401':
          description: Unauthorized
        '403':
          description: Forbidden
        '429':
          description: Rate limit exceeded
  /books:
    get:
      summary: Get all books
      description: Retrieve a list of all books
      parameters:
        - name: page
          in: query
          description: Page number
          schema:
            type: integer
            default: 1
        - name: limit
          in: query
          description: Number of items per page
          schema:
            type: integer
            default: 20
        - name: genre
          in: query
          description: Filter by genre
          schema:
            type: string
        - name: author
          in: query
          description: Filter by author
          schema:
            type: string
      responses:
        '200':
          description: Successful response
          content:
            application/json:
              schema:
                type: object
                properties:
                  data:
                    type: array
                    items:
                      $ref: '#/components/schemas/Book'
                  pagination:
                    $ref: '#/components/schemas/Pagination'
        '429':
          description: Rate limit exceeded
components:
  schemas:
    User:
      type: object
      properties:
        id:
          type: string
          format: uuid
        username:
          type: string
        email:
          type: string
          format: email
        profile:
          $ref: '#/components/schemas/UserProfile'
        createdAt:
          type: string
          format: date-time
        updatedAt:
          type: string
          format: date-time
    UserProfile:
      type: object
      properties:
        firstName:
          type: string
        lastName:
          type: string
        bio:
          type: string
        avatar:
          type: string
          format: uri
    Book:
      type: object
      properties:
        id:
          type: string
          format: uuid
        title:
          type: string
        author:
          type: string
        isbn:
          type: string
        genre:
          type: string
        description:
          type: string
        coverImage:
          type: string
          format: uri
        publishedAt:
          type: string
          format: date
        createdAt:
          type: string
          format: date-time
        updatedAt:
          type: string
          format: date-time
    Pagination:
      type: object
      properties:
        page:
          type: integer
        limit:
          type: integer
        total:
          type: integer
        pages:
          type: integer
  securitySchemes:
    BearerAuth:
      type: http
      scheme: bearer
      bearerFormat: JWT
      `,
      routes: ['users-route', 'books-route', 'reviews-route', 'search-route'],
      examples: [
        {
          id: 'get-users-example',
          name: 'Get Users Example',
          description: 'Example request and response for getting users',
          routeId: 'users-route',
          method: 'GET',
          request: {
            headers: {
              'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
              'Content-Type': 'application/json',
            },
            query: {
              page: '1',
              limit: '20',
            },
            body: null,
          },
          response: {
            status: 200,
            headers: {
              'Content-Type': 'application/json',
              'X-RateLimit-Remaining': '999',
            },
            body: {
              data: [
                {
                  id: '123e4567-e89b-12d3-a456-426614174000',
                  username: 'john_doe',
                  email: 'john@example.com',
                  profile: {
                    firstName: 'John',
                    lastName: 'Doe',
                    bio: 'Book lover and reviewer',
                  },
                  createdAt: '2024-01-01T00:00:00Z',
                  updatedAt: '2024-01-01T00:00:00Z',
                },
              ],
              pagination: {
                page: 1,
                limit: 20,
                total: 1,
                pages: 1,
              },
            },
          },
          createdAt: new Date('2024-01-01'),
        },
      ],
      status: 'published',
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date(),
      publishedAt: new Date('2024-01-01'),
      publishedBy: 'system',
    };

    this.documentation.set('bookreview-api-docs', defaultDoc);
  }

  private startRequestProcessing(): void {
    if (this.requestProcessingInterval) {
      clearInterval(this.requestProcessingInterval);
    }

    this.requestProcessingInterval = setInterval(async () => {
      try {
        await this.updateGatewayMetrics();
      } catch (error) {
        logger.error('Error updating gateway metrics:', error);
      }
    }, 5000); // Update every 5 seconds
  }

  /**
   * Update gateway metrics
   */
  private async updateGatewayMetrics(): Promise<void> {
    try {
      for (const gateway of this.gateways.values()) {
        // Simulate request processing
        const newRequests = Math.floor(Math.random() * 100) + 50;
        const newErrors = Math.floor(Math.random() * 10) + 1;
        
        gateway.metrics.requests.total += newRequests;
        gateway.metrics.requests.failed += newErrors;
        gateway.metrics.requests.successful += (newRequests - newErrors);
        gateway.metrics.requests.rate = newRequests / 5; // requests per second
        
        gateway.metrics.errors.total += newErrors;
        gateway.metrics.errors.rate = (gateway.metrics.errors.total / gateway.metrics.requests.total) * 100;
        
        gateway.metrics.lastUpdated = new Date();
        
        this.gateways.set(gateway.id, gateway);
      }
    } catch (error) {
      logger.error('Error updating gateway metrics:', error);
    }
  }

  /**
   * Get API gateway by ID
   */
  async getApiGateway(gatewayId: string): Promise<ApiGateway | null> {
    try {
      const gateway = this.gateways.get(gatewayId);
      return gateway || null;
    } catch (error) {
      logger.error('Error getting API gateway:', error);
      return null;
    }
  }

  /**
   * Get all API gateways
   */
  async getAllApiGateways(): Promise<ApiGateway[]> {
    try {
      return Array.from(this.gateways.values());
    } catch (error) {
      logger.error('Error getting all API gateways:', error);
      return [];
    }
  }

  /**
   * Get route by ID
   */
  async getRoute(routeId: string): Promise<ApiRoute | null> {
    try {
      const route = this.routes.get(routeId);
      return route || null;
    } catch (error) {
      logger.error('Error getting route:', error);
      return null;
    }
  }

  /**
   * Get all routes
   */
  async getAllRoutes(): Promise<ApiRoute[]> {
    try {
      return Array.from(this.routes.values());
    } catch (error) {
      logger.error('Error getting all routes:', error);
      return [];
    }
  }

  /**
   * Get policy by ID
   */
  async getPolicy(policyId: string): Promise<GatewayPolicy | null> {
    try {
      const policy = this.policies.get(policyId);
      return policy || null;
    } catch (error) {
      logger.error('Error getting policy:', error);
      return null;
    }
  }

  /**
   * Get all policies
   */
  async getAllPolicies(): Promise<GatewayPolicy[]> {
    try {
      return Array.from(this.policies.values());
    } catch (error) {
      logger.error('Error getting all policies:', error);
      return [];
    }
  }

  /**
   * Get API plan by ID
   */
  async getApiPlan(planId: string): Promise<ApiPlan | null> {
    try {
      const plan = this.plans.get(planId);
      return plan || null;
    } catch (error) {
      logger.error('Error getting API plan:', error);
      return null;
    }
  }

  /**
   * Get all API plans
   */
  async getAllApiPlans(): Promise<ApiPlan[]> {
    try {
      return Array.from(this.plans.values());
    } catch (error) {
      logger.error('Error getting all API plans:', error);
      return [];
    }
  }

  /**
   * Get API documentation by ID
   */
  async getApiDocumentation(docId: string): Promise<ApiDocumentation | null> {
    try {
      const doc = this.documentation.get(docId);
      return doc || null;
    } catch (error) {
      logger.error('Error getting API documentation:', error);
      return null;
    }
  }

  /**
   * Get all API documentation
   */
  async getAllApiDocumentation(): Promise<ApiDocumentation[]> {
    try {
      return Array.from(this.documentation.values());
    } catch (error) {
      logger.error('Error getting all API documentation:', error);
      return [];
    }
  }

  /**
   * Get gateway metrics
   */
  async getGatewayMetrics(gatewayId: string): Promise<GatewayMetrics | null> {
    try {
      const gateway = this.gateways.get(gatewayId);
      return gateway?.metrics || null;
    } catch (error) {
      logger.error('Error getting gateway metrics:', error);
      return null;
    }
  }

  /**
   * Clear API gateway service cache
   */
  async clearCache(): Promise<void> {
    try {
      const keys = await redisManager.keys(`${this.API_GATEWAY_CACHE_PREFIX}*`);
      if (keys.length > 0) {
        await Promise.all(keys.map(key => redisManager.del(key)));
        logger.info(`Cleared ${keys.length} API gateway service cache keys`);
      }
    } catch (error) {
      logger.error('Error clearing API gateway service cache:', error);
    }
  }
}

export const apiGatewayService = new ApiGatewayService();
export default apiGatewayService;
