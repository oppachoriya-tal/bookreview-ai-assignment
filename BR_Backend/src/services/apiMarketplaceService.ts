import { PrismaClient } from '@prisma/client';
import { redisManager } from '../config/redis';
import { logger } from '../config/logger';
import { config } from '../config/environment';
import { EventEmitter } from 'events';
import { v4 as uuidv4 } from 'uuid';

const prisma = new PrismaClient();

export interface APIProduct {
  id: string;
  name: string;
  description: string;
  category: 'core' | 'premium' | 'enterprise' | 'custom';
  version: string;
  status: 'active' | 'beta' | 'deprecated' | 'maintenance';
  pricing: PricingModel;
  features: ProductFeature[];
  documentation: Documentation;
  metadata: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
  publishedAt?: Date;
}

export interface PricingModel {
  type: 'free' | 'usage_based' | 'subscription' | 'tiered' | 'custom';
  basePrice: number;
  currency: string;
  billingCycle: 'monthly' | 'quarterly' | 'yearly' | 'usage';
  tiers: PricingTier[];
  overageRate?: number;
  freeTier?: FreeTier;
}

export interface PricingTier {
  id: string;
  name: string;
  price: number;
  requestsPerMonth: number;
  features: string[];
  limits: TierLimits;
}

export interface TierLimits {
  rateLimit: number;
  concurrentRequests: number;
  dataTransfer: number;
  storage: number;
  customFields: Record<string, number>;
}

export interface FreeTier {
  requestsPerMonth: number;
  features: string[];
  limitations: string[];
}

export interface ProductFeature {
  id: string;
  name: string;
  description: string;
  category: 'core' | 'advanced' | 'premium' | 'enterprise';
  enabled: boolean;
  configuration: Record<string, any>;
}

export interface Documentation {
  overview: string;
  quickStart: string;
  apiReference: string;
  examples: CodeExample[];
  tutorials: Tutorial[];
  changelog: ChangelogEntry[];
}

export interface CodeExample {
  id: string;
  title: string;
  description: string;
  language: 'javascript' | 'python' | 'java' | 'curl' | 'php';
  code: string;
  output?: string;
  tags: string[];
}

export interface Tutorial {
  id: string;
  title: string;
  description: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  estimatedTime: number; // minutes
  steps: TutorialStep[];
  prerequisites: string[];
}

export interface TutorialStep {
  id: string;
  title: string;
  description: string;
  code?: string;
  explanation: string;
  order: number;
}

export interface ChangelogEntry {
  version: string;
  date: Date;
  changes: string[];
  breakingChanges: string[];
  deprecations: string[];
}

export interface APISubscription {
  id: string;
  userId: string;
  productId: string;
  planId: string;
  status: 'active' | 'cancelled' | 'suspended' | 'expired';
  currentPeriod: SubscriptionPeriod;
  usage: UsageMetrics;
  billing: BillingInfo;
  metadata: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
  expiresAt?: Date;
}

export interface SubscriptionPeriod {
  start: Date;
  end: Date;
  billingCycle: 'monthly' | 'quarterly' | 'yearly';
  nextBilling: Date;
}

export interface UsageMetrics {
  requestsThisMonth: number;
  requestsLimit: number;
  dataTransfer: number;
  dataTransferLimit: number;
  storage: number;
  storageLimit: number;
  lastReset: Date;
}

export interface BillingInfo {
  amount: number;
  currency: string;
  nextBilling: Date;
  paymentMethod: string;
  autoRenew: boolean;
  lastPayment: Date;
  nextPayment: Date;
}

export interface DeveloperPortal {
  id: string;
  name: string;
  description: string;
  configuration: PortalConfiguration;
  analytics: PortalAnalytics;
  status: 'active' | 'maintenance' | 'disabled';
  metadata: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

export interface PortalConfiguration {
  theme: PortalTheme;
  features: PortalFeature[];
  customizations: Record<string, any>;
  integrations: PortalIntegration[];
}

export interface PortalTheme {
  primaryColor: string;
  secondaryColor: string;
  logo: string;
  favicon: string;
  customCSS?: string;
}

export interface PortalFeature {
  id: string;
  name: string;
  enabled: boolean;
  configuration: Record<string, any>;
}

export interface PortalIntegration {
  id: string;
  type: 'analytics' | 'support' | 'documentation' | 'community';
  provider: string;
  configuration: Record<string, any>;
  status: 'active' | 'inactive' | 'error';
}

export interface PortalAnalytics {
  totalDevelopers: number;
  activeDevelopers: number;
  totalSubscriptions: number;
  revenue: number;
  popularProducts: string[];
  topDevelopers: string[];
  lastUpdated: Date;
}

export interface MarketplaceMetrics {
  id: string;
  period: string;
  totalProducts: number;
  totalSubscriptions: number;
  totalRevenue: number;
  activeDevelopers: number;
  apiRequests: number;
  conversionRate: number;
  churnRate: number;
  lastUpdated: Date;
}

export interface MarketplaceConfig {
  enabled: boolean;
  monetization: boolean;
  developerPortal: boolean;
  analytics: boolean;
  billing: boolean;
  support: boolean;
}

export class APIMarketplaceService extends EventEmitter {
  private readonly CACHE_TTL = 1800;
  private readonly MARKETPLACE_CACHE_PREFIX = 'marketplace:';
  private config: MarketplaceConfig;
  private products: Map<string, APIProduct>;
  private subscriptions: Map<string, APISubscription>;
  private developerPortals: Map<string, DeveloperPortal>;
  private metrics: Map<string, MarketplaceMetrics>;

  constructor() {
    super();
    this.config = this.getDefaultConfig();
    this.products = new Map();
    this.subscriptions = new Map();
    this.developerPortals = new Map();
    this.metrics = new Map();
    
    this.initializeDefaultProducts();
    this.initializeDefaultSubscriptions();
    this.initializeDeveloperPortal();
  }

  private getDefaultConfig(): MarketplaceConfig {
    return {
      enabled: true,
      monetization: true,
      developerPortal: true,
      analytics: true,
      billing: true,
      support: true,
    };
  }

  private initializeDefaultProducts(): void {
    const defaultProducts: APIProduct[] = [
      {
        id: 'book-review-api',
        name: 'Book Review API',
        description: 'Comprehensive API for book reviews, ratings, and recommendations',
        category: 'core',
        version: '1.0.0',
        status: 'active',
        pricing: {
          type: 'tiered',
          basePrice: 0,
          currency: 'USD',
          billingCycle: 'monthly',
          tiers: [
            {
              id: 'free-tier',
              name: 'Free',
              price: 0,
              requestsPerMonth: 1000,
              features: ['Basic book search', 'Review retrieval', 'Rating access'],
              limits: {
                rateLimit: 10,
                concurrentRequests: 5,
                dataTransfer: 100,
                storage: 0,
                customFields: {},
              },
            },
            {
              id: 'pro-tier',
              name: 'Pro',
              price: 29,
              requestsPerMonth: 10000,
              features: ['Advanced search', 'Analytics', 'Webhooks', 'Priority support'],
              limits: {
                rateLimit: 100,
                concurrentRequests: 50,
                dataTransfer: 1000,
                storage: 10,
                customFields: {},
              },
            },
            {
              id: 'enterprise-tier',
              name: 'Enterprise',
              price: 199,
              requestsPerMonth: 100000,
              features: ['Custom integrations', 'Dedicated support', 'SLA guarantee', 'Custom features'],
              limits: {
                rateLimit: 1000,
                concurrentRequests: 500,
                dataTransfer: 10000,
                storage: 100,
                customFields: {},
              },
            },
          ],
          freeTier: {
            requestsPerMonth: 1000,
            features: ['Basic book search', 'Review retrieval'],
            limitations: ['Rate limited', 'No analytics', 'Basic support'],
          },
        },
        features: [
          {
            id: 'book-search',
            name: 'Book Search',
            description: 'Advanced book search with filters and sorting',
            category: 'core',
            enabled: true,
            configuration: { maxResults: 100, filters: ['genre', 'author', 'rating'] },
          },
          {
            id: 'review-analysis',
            name: 'Review Analysis',
            description: 'AI-powered review sentiment analysis',
            category: 'premium',
            enabled: true,
            configuration: { models: ['sentiment', 'entity', 'summary'] },
          },
        ],
        documentation: {
          overview: 'The Book Review API provides comprehensive access to book reviews, ratings, and recommendations.',
          quickStart: 'Get started with our API in 5 minutes',
          apiReference: 'Complete API reference with examples',
          examples: [
            {
              id: 'search-books',
              title: 'Search Books',
              description: 'Search for books by title, author, or genre',
              language: 'javascript',
              code: 'const response = await fetch("/api/books/search?q=fantasy");',
              tags: ['search', 'books', 'javascript'],
            },
          ],
          tutorials: [
            {
              id: 'getting-started',
              title: 'Getting Started',
              description: 'Learn the basics of the Book Review API',
              difficulty: 'beginner',
              estimatedTime: 10,
              steps: [
                {
                  id: 'step-1',
                  title: 'Get API Key',
                  description: 'Sign up and get your API key',
                  explanation: 'First, you need to create an account and get your API key.',
                  order: 1,
                },
              ],
              prerequisites: ['Basic programming knowledge'],
            },
          ],
          changelog: [
            {
              version: '1.0.0',
              date: new Date('2024-01-01'),
              changes: ['Initial release', 'Basic book search', 'Review retrieval'],
              breakingChanges: [],
              deprecations: [],
            },
          ],
        },
        metadata: { tags: ['books', 'reviews', 'recommendations'], category: 'content' },
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date(),
        publishedAt: new Date('2024-01-01'),
      },
    ];

    defaultProducts.forEach(product => {
      this.products.set(product.id, product);
    });
  }

  private initializeDefaultSubscriptions(): void {
    const defaultSubscriptions: APISubscription[] = [
      {
        id: 'subscription-1',
        userId: 'user-1',
        productId: 'book-review-api',
        planId: 'pro-tier',
        status: 'active',
        currentPeriod: {
          start: new Date('2024-01-01'),
          end: new Date('2024-02-01'),
          billingCycle: 'monthly',
          nextBilling: new Date('2024-02-01'),
        },
        usage: {
          requestsThisMonth: 2500,
          requestsLimit: 10000,
          dataTransfer: 250,
          dataTransferLimit: 1000,
          storage: 2,
          storageLimit: 10,
          lastReset: new Date('2024-01-01'),
        },
        billing: {
          amount: 29,
          currency: 'USD',
          nextBilling: new Date('2024-02-01'),
          paymentMethod: 'credit_card',
          autoRenew: true,
          lastPayment: new Date('2024-01-01'),
          nextPayment: new Date('2024-02-01'),
        },
        metadata: { source: 'web', campaign: 'free_trial' },
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date(),
      },
    ];

    defaultSubscriptions.forEach(subscription => {
      this.subscriptions.set(subscription.id, subscription);
    });
  }

  private initializeDeveloperPortal(): void {
    const defaultPortal: DeveloperPortal = {
      id: 'main-portal',
      name: 'Book Review Developer Portal',
      description: 'Comprehensive developer portal for API access and documentation',
      configuration: {
        theme: {
          primaryColor: '#2563eb',
          secondaryColor: '#1e40af',
          logo: '/logo.png',
          favicon: '/favicon.ico',
        },
        features: [
          {
            id: 'api-explorer',
            name: 'API Explorer',
            enabled: true,
            configuration: { interactive: true, examples: true },
          },
          {
            id: 'documentation',
            name: 'Documentation',
            enabled: true,
            configuration: { search: true, versioning: true },
          },
        ],
        integrations: [
          {
            id: 'analytics',
            type: 'analytics',
            provider: 'google_analytics',
            configuration: { trackingId: 'GA-123456' },
            status: 'active',
          },
        ],
      },
      analytics: {
        totalDevelopers: 1250,
        activeDevelopers: 890,
        totalSubscriptions: 450,
        revenue: 12500,
        popularProducts: ['book-review-api', 'recommendation-api'],
        topDevelopers: ['dev-1', 'dev-2', 'dev-3'],
        lastUpdated: new Date(),
      },
      status: 'active',
      metadata: { version: '1.0.0', features: ['api_explorer', 'documentation', 'analytics'] },
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date(),
    };

    this.developerPortals.set(defaultPortal.id, defaultPortal);
  }

  async getAPIProduct(productId: string): Promise<APIProduct | null> {
    try {
      const product = this.products.get(productId);
      return product || null;
    } catch (error) {
      logger.error('Error getting API product:', error);
      return null;
    }
  }

  async getAllAPIProducts(): Promise<APIProduct[]> {
    try {
      return Array.from(this.products.values());
    } catch (error) {
      logger.error('Error getting all API products:', error);
      return [];
    }
  }

  async getAPISubscription(subscriptionId: string): Promise<APISubscription | null> {
    try {
      const subscription = this.subscriptions.get(subscriptionId);
      return subscription || null;
    } catch (error) {
      logger.error('Error getting API subscription:', error);
      return null;
    }
  }

  async getAllAPISubscriptions(): Promise<APISubscription[]> {
    try {
      return Array.from(this.subscriptions.values());
    } catch (error) {
      logger.error('Error getting all API subscriptions:', error);
      return [];
    }
  }

  async clearCache(): Promise<void> {
    try {
      const keys = await redisManager.keys(`${this.MARKETPLACE_CACHE_PREFIX}*`);
      if (keys.length > 0) {
        await Promise.all(keys.map(key => redisManager.del(key)));
        logger.info(`Cleared ${keys.length} API marketplace service cache keys`);
      }
    } catch (error) {
      logger.error('Error clearing API marketplace service cache:', error);
    }
  }
}

export const apiMarketplaceService = new APIMarketplaceService();
export default apiMarketplaceService;
