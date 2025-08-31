import { PrismaClient } from '@prisma/client';
import { redisManager } from '../config/redis';
import { logger } from '../config/logger';
import { config } from '../config/environment';
import { EventEmitter } from 'events';
import { v4 as uuidv4 } from 'uuid';

const prisma = new PrismaClient();

export interface ThirdPartyService {
  id: string;
  name: string;
  description: string;
  category: 'book_api' | 'social_media' | 'payment_gateway' | 'analytics' | 'notification' | 'storage';
  provider: string;
  status: 'active' | 'inactive' | 'error' | 'maintenance';
  configuration: ServiceConfiguration;
  credentials: ServiceCredentials;
  metadata: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
  lastSync: Date;
}

export interface ServiceConfiguration {
  baseUrl: string;
  apiVersion: string;
  rateLimit: RateLimitConfig;
  timeout: number;
  retryPolicy: RetryPolicy;
  webhooks: WebhookConfig[];
}

export interface RateLimitConfig {
  requestsPerMinute: number;
  requestsPerHour: number;
  burstLimit: number;
  cooldownPeriod: number;
}

export interface RetryPolicy {
  maxRetries: number;
  backoffMultiplier: number;
  initialDelay: number;
  maxDelay: number;
}

export interface WebhookConfig {
  id: string;
  url: string;
  events: string[];
  secret: string;
  status: 'active' | 'inactive' | 'error';
  lastDelivery: Date;
  deliveryCount: number;
  failureCount: number;
}

export interface ServiceCredentials {
  apiKey: string;
  apiSecret?: string;
  accessToken?: string;
  refreshToken?: string;
  expiresAt?: Date;
  scopes: string[];
}

export interface Integration {
  id: string;
  serviceId: string;
  userId: string;
  status: 'active' | 'inactive' | 'error' | 'pending';
  configuration: IntegrationConfiguration;
  syncSchedule: SyncSchedule;
  lastSync: Date;
  syncStatus: 'success' | 'failed' | 'in_progress';
  metadata: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

export interface IntegrationConfiguration {
  enabled: boolean;
  syncDirection: 'inbound' | 'outbound' | 'bidirectional';
  dataMapping: DataMapping[];
  filters: DataFilter[];
  transformations: DataTransformation[];
}

export interface DataMapping {
  sourceField: string;
  targetField: string;
  transformation?: string;
  required: boolean;
  defaultValue?: any;
}

export interface DataFilter {
  field: string;
  operator: 'equals' | 'not_equals' | 'contains' | 'greater_than' | 'less_than';
  value: any;
  logicalOperator: 'and' | 'or';
}

export interface DataTransformation {
  field: string;
  type: 'format' | 'calculate' | 'validate' | 'enrich';
  configuration: Record<string, any>;
}

export interface SyncSchedule {
  frequency: 'real_time' | 'hourly' | 'daily' | 'weekly' | 'monthly';
  time?: string;
  timezone: string;
  enabled: boolean;
  lastRun: Date;
  nextRun: Date;
}

export interface DataSync {
  id: string;
  integrationId: string;
  type: 'inbound' | 'outbound' | 'bidirectional';
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
  recordsProcessed: number;
  recordsCreated: number;
  recordsUpdated: number;
  recordsFailed: number;
  startedAt: Date;
  completedAt?: Date;
  error?: string;
  metadata: Record<string, any>;
}

export interface WebhookEvent {
  id: string;
  serviceId: string;
  eventType: string;
  payload: any;
  headers: Record<string, string>;
  status: 'pending' | 'processed' | 'failed' | 'retry';
  attempts: number;
  maxAttempts: number;
  nextRetry?: Date;
  processedAt?: Date;
  error?: string;
  createdAt: Date;
}

export interface IntegrationMetrics {
  id: string;
  serviceId: string;
  period: string;
  requests: number;
  successRate: number;
  averageLatency: number;
  errorRate: number;
  dataVolume: number;
  syncCount: number;
  lastUpdated: Date;
}

export interface IntegrationConfig {
  enabled: boolean;
  services: string[];
  webhookSupport: boolean;
  rateLimiting: boolean;
  retryPolicies: boolean;
  monitoring: boolean;
}

export class ThirdPartyIntegrationService extends EventEmitter {
  private readonly CACHE_TTL = 1800;
  private readonly INTEGRATION_CACHE_PREFIX = 'integration:';
  private config: IntegrationConfig;
  private services: Map<string, ThirdPartyService>;
  private integrations: Map<string, Integration>;
  private dataSyncs: Map<string, DataSync>;
  private webhookEvents: Map<string, WebhookEvent>;
  private metrics: Map<string, IntegrationMetrics>;

  constructor() {
    super();
    this.config = this.getDefaultConfig();
    this.services = new Map();
    this.integrations = new Map();
    this.dataSyncs = new Map();
    this.webhookEvents = new Map();
    this.metrics = new Map();
    
    this.initializeDefaultServices();
    this.initializeDefaultIntegrations();
  }

  private getDefaultConfig(): IntegrationConfig {
    return {
      enabled: true,
      services: ['goodreads', 'amazon', 'google_books', 'stripe', 'sendgrid'],
      webhookSupport: true,
      rateLimiting: true,
      retryPolicies: true,
      monitoring: true,
    };
  }

  private initializeDefaultServices(): void {
    const defaultServices: ThirdPartyService[] = [
      {
        id: 'goodreads-api',
        name: 'Goodreads API',
        description: 'Integration with Goodreads book database and reviews',
        category: 'book_api',
        provider: 'Goodreads',
        status: 'active',
        configuration: {
          baseUrl: 'https://www.goodreads.com',
          apiVersion: 'v1',
          rateLimit: {
            requestsPerMinute: 60,
            requestsPerHour: 1000,
            burstLimit: 10,
            cooldownPeriod: 60,
          },
          timeout: 30000,
          retryPolicy: {
            maxRetries: 3,
            backoffMultiplier: 2,
            initialDelay: 1000,
            maxDelay: 10000,
          },
          webhooks: [
            {
              id: 'goodreads-webhook',
              url: '/webhooks/goodreads',
              events: ['book_update', 'review_create'],
              secret: 'goodreads-secret',
              status: 'active',
              lastDelivery: new Date(),
              deliveryCount: 1250,
              failureCount: 12,
            },
          ],
        },
        credentials: {
          apiKey: 'goodreads-api-key',
          apiSecret: 'goodreads-api-secret',
          scopes: ['read', 'write'],
        },
        metadata: { version: '1.0.0', documentation: 'https://www.goodreads.com/api' },
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date(),
        lastSync: new Date(),
      },
      {
        id: 'stripe-payment',
        name: 'Stripe Payment Gateway',
        description: 'Payment processing and subscription management',
        category: 'payment_gateway',
        provider: 'Stripe',
        status: 'active',
        configuration: {
          baseUrl: 'https://api.stripe.com',
          apiVersion: 'v1',
          rateLimit: {
            requestsPerMinute: 100,
            requestsPerHour: 10000,
            burstLimit: 100,
            cooldownPeriod: 0,
          },
          timeout: 30000,
          retryPolicy: {
            maxRetries: 3,
            backoffMultiplier: 2,
            initialDelay: 1000,
            maxDelay: 10000,
          },
          webhooks: [
            {
              id: 'stripe-webhook',
              url: '/webhooks/stripe',
              events: ['payment_succeeded', 'payment_failed', 'subscription_created'],
              secret: 'stripe-webhook-secret',
              status: 'active',
              lastDelivery: new Date(),
              deliveryCount: 850,
              failureCount: 5,
            },
          ],
        },
        credentials: {
          apiKey: 'stripe-publishable-key',
          apiSecret: 'stripe-secret-key',
          scopes: ['read', 'write'],
        },
        metadata: { version: '1.0.0', documentation: 'https://stripe.com/docs' },
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date(),
        lastSync: new Date(),
      },
    ];

    defaultServices.forEach(service => {
      this.services.set(service.id, service);
    });
  }

  private initializeDefaultIntegrations(): void {
    const defaultIntegrations: Integration[] = [
      {
        id: 'goodreads-integration',
        serviceId: 'goodreads-api',
        userId: 'system',
        status: 'active',
        configuration: {
          enabled: true,
          syncDirection: 'bidirectional',
          dataMapping: [
            { sourceField: 'title', targetField: 'bookTitle', required: true },
            { sourceField: 'author', targetField: 'bookAuthor', required: true },
            { sourceField: 'rating', targetField: 'bookRating', transformation: 'scale_5_to_10' },
          ],
          filters: [
            { field: 'rating', operator: 'greater_than', value: 3, logicalOperator: 'and' },
          ],
          transformations: [
            { field: 'rating', type: 'calculate', configuration: { operation: 'scale', from: 5, to: 10 } },
          ],
        },
        syncSchedule: {
          frequency: 'daily',
          time: '02:00',
          timezone: 'UTC',
          enabled: true,
          lastRun: new Date(),
          nextRun: new Date(Date.now() + 24 * 60 * 60 * 1000),
        },
        lastSync: new Date(),
        syncStatus: 'success',
        metadata: { autoSync: true, conflictResolution: 'merge' },
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date(),
      },
    ];

    defaultIntegrations.forEach(integration => {
      this.integrations.set(integration.id, integration);
    });
  }

  async getThirdPartyService(serviceId: string): Promise<ThirdPartyService | null> {
    try {
      const service = this.services.get(serviceId);
      return service || null;
    } catch (error) {
      logger.error('Error getting third-party service:', error);
      return null;
    }
  }

  async getAllThirdPartyServices(): Promise<ThirdPartyService[]> {
    try {
      return Array.from(this.services.values());
    } catch (error) {
      logger.error('Error getting all third-party services:', error);
      return [];
    }
  }

  async getIntegration(integrationId: string): Promise<Integration | null> {
    try {
      const integration = this.integrations.get(integrationId);
      return integration || null;
    } catch (error) {
      logger.error('Error getting integration:', error);
      return null;
    }
  }

  async getAllIntegrations(): Promise<Integration[]> {
    try {
      return Array.from(this.integrations.values());
    } catch (error) {
      logger.error('Error getting all integrations:', error);
      return [];
    }
  }

  async clearCache(): Promise<void> {
    try {
      const keys = await redisManager.keys(`${this.INTEGRATION_CACHE_PREFIX}*`);
      if (keys.length > 0) {
        await Promise.all(keys.map(key => redisManager.del(key)));
        logger.info(`Cleared ${keys.length} third-party integration service cache keys`);
      }
    } catch (error) {
      logger.error('Error clearing third-party integration service cache:', error);
    }
  }
}

export const thirdPartyIntegrationService = new ThirdPartyIntegrationService();
export default thirdPartyIntegrationService;
