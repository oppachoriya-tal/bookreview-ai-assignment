import { PrismaClient } from '@prisma/client';
import { redisManager } from '../config/redis';
import { logger } from '../config/logger';
import { config } from '../config/environment';
import { EventEmitter } from 'events';
import { v4 as uuidv4 } from 'uuid';

const prisma = new PrismaClient();

export interface NLPModel {
  id: string;
  name: string;
  description: string;
  type: 'sentiment_analysis' | 'text_classification' | 'named_entity_recognition' | 'text_summarization' | 'language_detection' | 'text_generation';
  language: string;
  status: 'active' | 'training' | 'evaluating' | 'deprecated' | 'error';
  configuration: NLPModelConfiguration;
  performance: NLPModelPerformance;
  metadata: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
  lastUsed: Date;
}

export interface NLPModelConfiguration {
  architecture: string;
  parameters: Record<string, any>;
  preprocessing: string[];
  postprocessing: string[];
  supportedLanguages: string[];
  maxInputLength: number;
  maxOutputLength: number;
}

export interface NLPModelPerformance {
  accuracy: number;
  precision: number;
  recall: number;
  f1Score: number;
  latency: number; // ms
  throughput: number; // requests per second
  lastUpdated: Date;
}

export interface TextAnalysis {
  id: string;
  userId: string;
  modelId: string;
  text: string;
  language: string;
  analysis: {
    sentiment: SentimentAnalysis;
    entities: NamedEntity[];
    keywords: Keyword[];
    summary: string;
    classification: TextClassification;
  };
  metadata: Record<string, any>;
  createdAt: Date;
  processedAt: Date;
}

export interface SentimentAnalysis {
  overall: 'positive' | 'negative' | 'neutral';
  score: number; // -1 to 1
  confidence: number; // 0-1
  aspects: AspectSentiment[];
  emotions: EmotionAnalysis;
}

export interface AspectSentiment {
  aspect: string;
  sentiment: 'positive' | 'negative' | 'neutral';
  score: number;
  confidence: number;
}

export interface EmotionAnalysis {
  joy: number;
  sadness: number;
  anger: number;
  fear: number;
  surprise: number;
  disgust: number;
  trust: number;
}

export interface NamedEntity {
  text: string;
  type: 'person' | 'organization' | 'location' | 'date' | 'book' | 'author' | 'genre';
  confidence: number;
  metadata: Record<string, any>;
}

export interface Keyword {
  text: string;
  score: number;
  frequency: number;
  importance: number;
}

export interface TextClassification {
  category: string;
  confidence: number;
  subcategories: string[];
}

export interface NLPTask {
  id: string;
  type: 'sentiment_analysis' | 'entity_extraction' | 'text_summarization' | 'language_detection';
  status: 'pending' | 'processing' | 'completed' | 'failed';
  input: any;
  output: any;
  metadata: Record<string, any>;
  createdAt: Date;
  startedAt?: Date;
  completedAt?: Date;
}

export interface NLPService {
  id: string;
  name: string;
  description: string;
  type: string;
  endpoint: string;
  status: 'active' | 'inactive' | 'error';
  configuration: Record<string, any>;
  metrics: ServiceMetrics;
  createdAt: Date;
  updatedAt: Date;
}

export interface ServiceMetrics {
  requests: number;
  successRate: number;
  averageLatency: number;
  errorRate: number;
  lastUpdated: Date;
}

export interface NLPConfig {
  enabled: boolean;
  models: string[];
  languages: string[];
  maxTextLength: number;
  batchProcessing: boolean;
  caching: boolean;
}

export class NLPService extends EventEmitter {
  private readonly CACHE_TTL = 1800;
  private readonly NLP_CACHE_PREFIX = 'nlp:';
  private config: NLPConfig;
  private models: Map<string, NLPModel>;
  private analyses: Map<string, TextAnalysis>;
  private tasks: Map<string, NLPTask>;
  private services: Map<string, NLPService>;

  constructor() {
    super();
    this.config = this.getDefaultConfig();
    this.models = new Map();
    this.analyses = new Map();
    this.tasks = new Map();
    this.services = new Map();
    
    this.initializeDefaultModels();
    this.initializeDefaultServices();
  }

  private getDefaultConfig(): NLPConfig {
    return {
      enabled: true,
      models: ['sentiment', 'entity', 'summary', 'language'],
      languages: ['en', 'es', 'fr', 'de', 'it', 'pt'],
      maxTextLength: 10000,
      batchProcessing: true,
      caching: true,
    };
  }

  private initializeDefaultModels(): void {
    const defaultModels: NLPModel[] = [
      {
        id: 'sentiment-analysis-en',
        name: 'English Sentiment Analysis',
        description: 'Sentiment analysis model for English text',
        type: 'sentiment_analysis',
        language: 'en',
        status: 'active',
        configuration: {
          architecture: 'transformer',
          parameters: { modelSize: 'base', maxLength: 512 },
          preprocessing: ['tokenization', 'normalization'],
          postprocessing: ['sentiment_mapping'],
          supportedLanguages: ['en'],
          maxInputLength: 512,
          maxOutputLength: 10,
        },
        performance: {
          accuracy: 0.89,
          precision: 0.87,
          recall: 0.88,
          f1Score: 0.87,
          latency: 150,
          throughput: 100,
          lastUpdated: new Date(),
        },
        metadata: { version: '1.0.0', trainingData: '2023' },
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date(),
        lastUsed: new Date(),
      },
    ];

    defaultModels.forEach(model => {
      this.models.set(model.id, model);
    });
  }

  private initializeDefaultServices(): void {
    const defaultServices: NLPService[] = [
      {
        id: 'sentiment-service',
        name: 'Sentiment Analysis Service',
        description: 'Service for analyzing text sentiment',
        type: 'sentiment_analysis',
        endpoint: '/api/nlp/sentiment',
        status: 'active',
        configuration: { batchSize: 100, timeout: 30 },
        metrics: {
          requests: 15000,
          successRate: 98.5,
          averageLatency: 150,
          errorRate: 1.5,
          lastUpdated: new Date(),
        },
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date(),
      },
    ];

    defaultServices.forEach(service => {
      this.services.set(service.id, service);
    });
  }

  async getNLPModel(modelId: string): Promise<NLPModel | null> {
    try {
      const model = this.models.get(modelId);
      return model || null;
    } catch (error) {
      logger.error('Error getting NLP model:', error);
      return null;
    }
  }

  async getAllNLPModels(): Promise<NLPModel[]> {
    try {
      return Array.from(this.models.values());
    } catch (error) {
      logger.error('Error getting all NLP models:', error);
      return [];
    }
  }

  async getTextAnalysis(analysisId: string): Promise<TextAnalysis | null> {
    try {
      const analysis = this.analyses.get(analysisId);
      return analysis || null;
    } catch (error) {
      logger.error('Error getting text analysis:', error);
      return null;
    }
  }

  async getAllTextAnalyses(): Promise<TextAnalysis[]> {
    try {
      return Array.from(this.analyses.values());
    } catch (error) {
      logger.error('Error getting all text analyses:', error);
      return [];
    }
  }

  async clearCache(): Promise<void> {
    try {
      const keys = await redisManager.keys(`${this.NLP_CACHE_PREFIX}*`);
      if (keys.length > 0) {
        await Promise.all(keys.map(key => redisManager.del(key)));
        logger.info(`Cleared ${keys.length} NLP service cache keys`);
      }
    } catch (error) {
      logger.error('Error clearing NLP service cache:', error);
    }
  }
}

export const nlpService = new NLPService();
export default nlpService;
