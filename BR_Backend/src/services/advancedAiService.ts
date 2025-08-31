import { PrismaClient } from '@prisma/client';
import { redisManager } from '../config/redis';
import { logger } from '../config/logger';
import { config } from '../config/environment';
import { EventEmitter } from 'events';
import { v4 as uuidv4 } from 'uuid';

const prisma = new PrismaClient();

export interface AIModel {
  id: string;
  name: string;
  description: string;
  type: 'language_model' | 'vision_model' | 'recommendation_model' | 'sentiment_model' | 'classification_model';
  provider: 'openai' | 'anthropic' | 'google' | 'azure' | 'aws' | 'custom';
  version: string;
  status: 'active' | 'training' | 'evaluating' | 'deprecated' | 'error';
  configuration: ModelConfiguration;
  performance: ModelPerformance;
  metadata: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
  lastUsed: Date;
}

export interface ModelConfiguration {
  parameters: {
    modelSize: string;
    contextLength: number;
    maxTokens: number;
    temperature: number;
    topP: number;
    frequencyPenalty: number;
    presencePenalty: number;
  };
  capabilities: {
    textGeneration: boolean;
    textCompletion: boolean;
    textClassification: boolean;
    sentimentAnalysis: boolean;
    entityExtraction: boolean;
    summarization: boolean;
    translation: boolean;
    questionAnswering: boolean;
    codeGeneration: boolean;
  };
  constraints: {
    maxInputLength: number;
    maxOutputLength: number;
    supportedLanguages: string[];
    rateLimits: {
      requestsPerMinute: number;
      requestsPerHour: number;
      tokensPerMinute: number;
    };
  };
  deployment: {
    region: string;
    instance: string;
    scaling: 'auto' | 'manual';
    replicas: number;
    healthChecks: boolean;
  };
}

export interface ModelPerformance {
  accuracy: {
    overall: number;
    byTask: Record<string, number>;
    byLanguage: Record<string, number>;
    byDomain: Record<string, number>;
  };
  latency: {
    average: number; // ms
    p50: number; // ms
    p90: number; // ms
    p99: number; // ms
  };
  throughput: {
    requestsPerSecond: number;
    tokensPerSecond: number;
    concurrentRequests: number;
  };
  reliability: {
    uptime: number; // percentage
    errorRate: number; // percentage
    availability: number; // percentage
  };
  cost: {
    costPerRequest: number;
    costPerToken: number;
    monthlyCost: number;
    costOptimization: number; // percentage
  };
  lastUpdated: Date;
}

export interface AIRequest {
  id: string;
  userId: string;
  modelId: string;
  type: 'text_generation' | 'text_completion' | 'classification' | 'sentiment' | 'summarization' | 'translation';
  input: any;
  parameters: RequestParameters;
  response: AIResponse;
  metadata: RequestMetadata;
  performance: RequestPerformance;
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled';
  createdAt: Date;
  startedAt?: Date;
  completedAt?: Date;
}

export interface RequestParameters {
  temperature: number;
  maxTokens: number;
  topP: number;
  frequencyPenalty: number;
  presencePenalty: number;
  stopSequences: string[];
  customParameters: Record<string, any>;
}

export interface AIResponse {
  content: any;
  usage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  metadata: {
    finishReason: string;
    modelVersion: string;
    processingTime: number; // ms
  };
  confidence: number; // 0-1
  alternatives: any[];
}

export interface RequestMetadata {
  userAgent: string;
  ipAddress: string;
  sessionId: string;
  requestId: string;
  priority: 'low' | 'normal' | 'high' | 'urgent';
  tags: string[];
  context: Record<string, any>;
}

export interface RequestPerformance {
  totalTime: number; // ms
  queueTime: number; // ms
  processingTime: number; // ms
  responseTime: number; // ms
  tokenGenerationRate: number; // tokens per second
  cacheHit: boolean;
  retries: number;
}

export interface AIModelVersion {
  id: string;
  modelId: string;
  version: string;
  description: string;
  changes: string[];
  performance: ModelPerformance;
  trainingData: {
    size: number;
    sources: string[];
    lastUpdated: Date;
  };
  evaluation: {
    metrics: Record<string, number>;
    testResults: Record<string, any>;
    benchmarkScores: Record<string, number>;
  };
  deployment: {
    status: 'staging' | 'production' | 'deprecated';
    regions: string[];
    instances: number;
    healthStatus: string;
  };
  rollback: {
    enabled: boolean;
    previousVersion: string;
    rollbackThreshold: number;
  };
  createdAt: Date;
  deployedAt?: Date;
  deprecatedAt?: Date;
}

export interface AIModelTraining {
  id: string;
  modelId: string;
  version: string;
  status: 'scheduled' | 'running' | 'completed' | 'failed' | 'cancelled';
  configuration: TrainingConfiguration;
  progress: TrainingProgress;
  results: TrainingResults;
  resources: TrainingResources;
  createdAt: Date;
  startedAt?: Date;
  completedAt?: Date;
}

export interface TrainingConfiguration {
  dataset: {
    training: string;
    validation: string;
    test: string;
    augmentation: boolean;
    preprocessing: string[];
  };
  hyperparameters: {
    learningRate: number;
    batchSize: number;
    epochs: number;
    optimizer: string;
    lossFunction: string;
    regularization: Record<string, any>;
  };
  architecture: {
    modelType: string;
    layers: number[];
    activation: string;
    dropout: number;
    normalization: boolean;
  };
  training: {
    distributed: boolean;
    gpuCount: number;
    memoryLimit: string;
    checkpointing: boolean;
    earlyStopping: boolean;
  };
}

export interface TrainingProgress {
  currentEpoch: number;
  totalEpochs: number;
  currentStep: number;
  totalSteps: number;
  progress: number; // percentage
  estimatedTimeRemaining: number; // seconds
  currentMetrics: Record<string, number>;
  bestMetrics: Record<string, number>;
  lastUpdated: Date;
}

export interface TrainingResults {
  finalMetrics: Record<string, number>;
  trainingHistory: {
    loss: number[];
    accuracy: number[];
    validationLoss: number[];
    validationAccuracy: number[];
  };
  modelArtifacts: {
    weights: string;
    config: string;
    vocabulary: string;
    tokenizer: string;
  };
  evaluation: {
    testAccuracy: number;
    testLoss: number;
    confusionMatrix: number[][];
    classificationReport: Record<string, any>;
  };
  performance: {
    trainingTime: number; // seconds
    gpuUtilization: number; // percentage
    memoryUsage: number; // MB
    throughput: number; // samples per second
  };
}

export interface TrainingResources {
  compute: {
    instance: string;
    gpuType: string;
    gpuCount: number;
    cpuCount: number;
    memory: number; // GB
  };
  storage: {
    datasetSize: number; // GB
    modelSize: number; // GB
    checkpointSize: number; // GB
    logsSize: number; // GB
  };
  network: {
    bandwidth: number; // Mbps
    latency: number; // ms
    throughput: number; // MB/s
  };
  cost: {
    hourlyRate: number;
    totalCost: number;
    costOptimization: number; // percentage
  };
}

export interface AIWorkflow {
  id: string;
  name: string;
  description: string;
  type: 'content_generation' | 'content_analysis' | 'user_engagement' | 'quality_assurance';
  steps: WorkflowStep[];
  configuration: WorkflowConfiguration;
  status: 'active' | 'paused' | 'error' | 'deprecated';
  metrics: WorkflowMetrics;
  createdAt: Date;
  updatedAt: Date;
}

export interface WorkflowStep {
  id: string;
  name: string;
  type: 'ai_model' | 'data_processing' | 'validation' | 'human_review' | 'integration';
  modelId?: string;
  configuration: Record<string, any>;
  dependencies: string[];
  timeout: number; // seconds
  retries: number;
  fallback?: string;
  order: number;
}

export interface WorkflowConfiguration {
  execution: {
    mode: 'sequential' | 'parallel' | 'conditional';
    maxConcurrency: number;
    timeout: number; // seconds
    retryPolicy: Record<string, any>;
  };
  monitoring: {
    enabled: boolean;
    metrics: string[];
    alerting: boolean;
    logging: boolean;
  };
  quality: {
    validation: boolean;
    humanReview: boolean;
    approvalRequired: boolean;
    qualityThresholds: Record<string, number>;
  };
}

export interface WorkflowMetrics {
  execution: {
    totalRuns: number;
    successfulRuns: number;
    failedRuns: number;
    averageExecutionTime: number; // seconds
  };
  performance: {
    averageLatency: number; // ms
    throughput: number; // workflows per hour
    errorRate: number; // percentage
    successRate: number; // percentage
  };
  quality: {
    averageQualityScore: number; // 0-1
    humanApprovalRate: number; // percentage
    validationPassRate: number; // percentage
  };
  lastUpdated: Date;
}

export interface AdvancedAIConfig {
  enabled: boolean;
  models: {
    default: string;
    fallback: string;
    maxConcurrent: number;
  };
  training: {
    enabled: boolean;
    maxConcurrent: number;
    resourceLimits: Record<string, any>;
  };
  workflows: {
    enabled: boolean;
    maxConcurrent: number;
    timeout: number;
  };
  monitoring: {
    enabled: boolean;
    metrics: boolean;
    alerting: boolean;
    logging: boolean;
  };
  cost: {
    enabled: boolean;
    budget: number;
    alerts: number[];
    optimization: boolean;
  };
}

export class AdvancedAIService extends EventEmitter {
  private readonly CACHE_TTL = 1800; // 30 minutes
  private readonly ADVANCED_AI_CACHE_PREFIX = 'advanced_ai:';
  private config: AdvancedAIConfig;
  private models: Map<string, AIModel>;
  private modelVersions: Map<string, AIModelVersion>;
  private modelTraining: Map<string, AIModelTraining>;
  private requests: Map<string, AIRequest>;
  private workflows: Map<string, AIWorkflow>;
  private metricsUpdateInterval?: NodeJS.Timeout;

  constructor() {
    super();
    this.config = this.getDefaultConfig();
    this.models = new Map();
    this.modelVersions = new Map();
    this.modelTraining = new Map();
    this.requests = new Map();
    this.workflows = new Map();
    
    this.initializeDefaultModels();
    this.initializeDefaultModelVersions();
    this.initializeDefaultWorkflows();
    this.startMetricsUpdate();
  }

  private getDefaultConfig(): AdvancedAIConfig {
    return {
      enabled: true,
      models: {
        default: 'gpt-4',
        fallback: 'gpt-3.5-turbo',
        maxConcurrent: 100,
      },
      training: {
        enabled: true,
        maxConcurrent: 5,
        resourceLimits: {
          maxGPUs: 8,
          maxMemory: '64GB',
          maxTrainingTime: 86400, // 24 hours
        },
      },
      workflows: {
        enabled: true,
        maxConcurrent: 50,
        timeout: 3600, // 1 hour
      },
      monitoring: {
        enabled: true,
        metrics: true,
        alerting: true,
        logging: true,
      },
      cost: {
        enabled: true,
        budget: 10000, // $10,000
        alerts: [80, 90, 95], // percentage
        optimization: true,
      },
    };
  }

  private initializeDefaultModels(): void {
    const defaultModels: AIModel[] = [
      {
        id: 'gpt-4',
        name: 'GPT-4',
        description: 'Advanced language model for text generation and analysis',
        type: 'language_model',
        provider: 'openai',
        version: '4.0',
        status: 'active',
        configuration: {
          parameters: {
            modelSize: '175B',
            contextLength: 8192,
            maxTokens: 4096,
            temperature: 0.7,
            topP: 0.9,
            frequencyPenalty: 0.0,
            presencePenalty: 0.0,
          },
          capabilities: {
            textGeneration: true,
            textCompletion: true,
            textClassification: true,
            sentimentAnalysis: true,
            entityExtraction: true,
            summarization: true,
            translation: true,
            questionAnswering: true,
            codeGeneration: true,
          },
          constraints: {
            maxInputLength: 8192,
            maxOutputLength: 4096,
            supportedLanguages: ['en', 'es', 'fr', 'de', 'it', 'pt', 'nl', 'ja', 'ko', 'zh'],
            rateLimits: {
              requestsPerMinute: 60,
              requestsPerHour: 1000,
              tokensPerMinute: 10000,
            },
          },
          deployment: {
            region: 'us-east-1',
            instance: 'g4dn.xlarge',
            scaling: 'auto',
            replicas: 10,
            healthChecks: true,
          },
        },
        performance: {
          accuracy: {
            overall: 0.92,
            byTask: {
              'text_generation': 0.94,
              'sentiment_analysis': 0.89,
              'summarization': 0.91,
              'translation': 0.88,
            },
            byLanguage: {
              'en': 0.94,
              'es': 0.89,
              'fr': 0.90,
              'de': 0.91,
            },
            byDomain: {
              'general': 0.92,
              'technical': 0.90,
              'creative': 0.94,
              'academic': 0.91,
            },
          },
          latency: {
            average: 250,
            p50: 200,
            p90: 400,
            p99: 800,
          },
          throughput: {
            requestsPerSecond: 50,
            tokensPerSecond: 1000,
            concurrentRequests: 100,
          },
          reliability: {
            uptime: 99.9,
            errorRate: 0.1,
            availability: 99.95,
          },
          cost: {
            costPerRequest: 0.03,
            costPerToken: 0.00003,
            monthlyCost: 15000,
            costOptimization: 15,
          },
          lastUpdated: new Date(),
        },
        metadata: {
          architecture: 'transformer',
          trainingData: '2023-04',
          license: 'commercial',
          capabilities: ['reasoning', 'creativity', 'multilingual'],
        },
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date(),
        lastUsed: new Date(),
      },
      {
        id: 'claude-3',
        name: 'Claude 3',
        description: 'Advanced AI assistant with enhanced reasoning capabilities',
        type: 'language_model',
        provider: 'anthropic',
        version: '3.0',
        status: 'active',
        configuration: {
          parameters: {
            modelSize: '200B',
            contextLength: 100000,
            maxTokens: 4096,
            temperature: 0.7,
            topP: 0.9,
            frequencyPenalty: 0.0,
            presencePenalty: 0.0,
          },
          capabilities: {
            textGeneration: true,
            textCompletion: true,
            textClassification: true,
            sentimentAnalysis: true,
            entityExtraction: true,
            summarization: true,
            translation: true,
            questionAnswering: true,
            codeGeneration: true,
          },
          constraints: {
            maxInputLength: 100000,
            maxOutputLength: 4096,
            supportedLanguages: ['en', 'es', 'fr', 'de', 'it', 'pt', 'nl', 'ja', 'ko', 'zh'],
            rateLimits: {
              requestsPerMinute: 50,
              requestsPerHour: 800,
              tokensPerMinute: 8000,
            },
          },
          deployment: {
            region: 'us-west-2',
            instance: 'g4dn.2xlarge',
            scaling: 'auto',
            replicas: 8,
            healthChecks: true,
          },
        },
        performance: {
          accuracy: {
            overall: 0.93,
            byTask: {
              'text_generation': 0.95,
              'sentiment_analysis': 0.91,
              'summarization': 0.93,
              'translation': 0.89,
            },
            byLanguage: {
              'en': 0.95,
              'es': 0.90,
              'fr': 0.91,
              'de': 0.92,
            },
            byDomain: {
              'general': 0.93,
              'technical': 0.91,
              'creative': 0.95,
              'academic': 0.92,
            },
          },
          latency: {
            average: 300,
            p50: 250,
            p90: 500,
            p99: 1000,
          },
          throughput: {
            requestsPerSecond: 40,
            tokensPerSecond: 800,
            concurrentRequests: 80,
          },
          reliability: {
            uptime: 99.95,
            errorRate: 0.05,
            availability: 99.98,
          },
          cost: {
            costPerRequest: 0.035,
            costPerToken: 0.000035,
            monthlyCost: 12000,
            costOptimization: 20,
          },
          lastUpdated: new Date(),
        },
        metadata: {
          architecture: 'transformer',
          trainingData: '2024-01',
          license: 'commercial',
          capabilities: ['reasoning', 'creativity', 'safety', 'multilingual'],
        },
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date(),
        lastUsed: new Date(),
      },
    ];

    defaultModels.forEach(model => {
      this.models.set(model.id, model);
    });
  }

  private initializeDefaultModelVersions(): void {
    const defaultVersions: AIModelVersion[] = [
      {
        id: 'gpt-4-v1',
        modelId: 'gpt-4',
        version: '4.0',
        description: 'Initial GPT-4 release with enhanced reasoning capabilities',
        changes: [
          'Improved reasoning and problem-solving',
          'Enhanced multilingual support',
          'Better code generation',
          'Increased context length to 8K tokens',
        ],
        performance: {
          accuracy: {
            overall: 0.92,
            byTask: {
              'text_generation': 0.94,
              'sentiment_analysis': 0.89,
              'summarization': 0.91,
              'translation': 0.88,
            },
            byLanguage: {
              'en': 0.94,
              'es': 0.89,
              'fr': 0.90,
              'de': 0.91,
            },
            byDomain: {
              'general': 0.92,
              'technical': 0.90,
              'creative': 0.94,
              'academic': 0.91,
            },
          },
          latency: {
            average: 250,
            p50: 200,
            p90: 400,
            p99: 800,
          },
          throughput: {
            requestsPerSecond: 50,
            tokensPerSecond: 1000,
            concurrentRequests: 100,
          },
          reliability: {
            uptime: 99.9,
            errorRate: 0.1,
            availability: 99.95,
          },
          cost: {
            costPerRequest: 0.03,
            costPerToken: 0.00003,
            monthlyCost: 15000,
            costOptimization: 15,
          },
          lastUpdated: new Date(),
        },
        trainingData: {
          size: 45, // TB
          sources: ['web', 'books', 'academic', 'code'],
          lastUpdated: new Date('2023-04-01'),
        },
        evaluation: {
          metrics: {
            'mmlu': 0.86,
            'gsm8k': 0.92,
            'human_eval': 0.67,
            'truthfulqa': 0.59,
          },
          testResults: {
            'general_knowledge': 0.89,
            'reasoning': 0.91,
            'creativity': 0.94,
            'safety': 0.85,
          },
          benchmarkScores: {
            'superglue': 0.89,
            'hellaswag': 0.95,
            'arc': 0.88,
            'winogrande': 0.87,
          },
        },
        deployment: {
          status: 'production',
          regions: ['us-east-1', 'us-west-2', 'eu-west-1'],
          instances: 50,
          healthStatus: 'healthy',
        },
        rollback: {
          enabled: true,
          previousVersion: '3.5',
          rollbackThreshold: 0.05, // 5% error rate
        },
        createdAt: new Date('2023-04-01'),
        deployedAt: new Date('2023-04-15'),
      },
    ];

    defaultVersions.forEach(version => {
      this.modelVersions.set(version.id, version);
    });
  }

  private initializeDefaultWorkflows(): void {
    const defaultWorkflows: AIWorkflow[] = [
      {
        id: 'content-generation-workflow',
        name: 'Content Generation Workflow',
        description: 'Automated content generation for book reviews and recommendations',
        type: 'content_generation',
        steps: [
          {
            id: 'step-1',
            name: 'Content Analysis',
            type: 'ai_model',
            modelId: 'gpt-4',
            configuration: {
              task: 'analyze_book_content',
              maxTokens: 500,
              temperature: 0.3,
            },
            dependencies: [],
            timeout: 30,
            retries: 2,
            order: 1,
          },
          {
            id: 'step-2',
            name: 'Review Generation',
            type: 'ai_model',
            modelId: 'gpt-4',
            configuration: {
              task: 'generate_book_review',
              maxTokens: 1000,
              temperature: 0.7,
            },
            dependencies: ['step-1'],
            timeout: 60,
            retries: 2,
            order: 2,
          },
          {
            id: 'step-3',
            name: 'Quality Validation',
            type: 'validation',
            configuration: {
              criteria: ['readability', 'accuracy', 'helpfulness'],
              threshold: 0.8,
            },
            dependencies: ['step-2'],
            timeout: 15,
            retries: 1,
            order: 3,
          },
        ],
        configuration: {
          execution: {
            mode: 'sequential',
            maxConcurrency: 1,
            timeout: 120,
            retryPolicy: {
              maxRetries: 3,
              backoffMultiplier: 2,
              initialDelay: 1000,
            },
          },
          monitoring: {
            enabled: true,
            metrics: ['execution_time', 'success_rate', 'quality_score'],
            alerting: true,
            logging: true,
          },
          quality: {
            validation: true,
            humanReview: false,
            approvalRequired: false,
            qualityThresholds: {
              'readability': 0.8,
              'accuracy': 0.9,
              'helpfulness': 0.8,
            },
          },
        },
        status: 'active',
        metrics: {
          execution: {
            totalRuns: 1500,
            successfulRuns: 1425,
            failedRuns: 75,
            averageExecutionTime: 45, // seconds
          },
          performance: {
            averageLatency: 45000, // ms
            throughput: 80, // workflows per hour
            errorRate: 5.0, // percentage
            successRate: 95.0, // percentage
          },
          quality: {
            averageQualityScore: 0.87, // 0-1
            humanApprovalRate: 0.0, // percentage
            validationPassRate: 92.0, // percentage
          },
          lastUpdated: new Date(),
        },
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date(),
      },
    ];

    defaultWorkflows.forEach(workflow => {
      this.workflows.set(workflow.id, workflow);
    });
  }

  private startMetricsUpdate(): void {
    if (this.metricsUpdateInterval) {
      clearInterval(this.metricsUpdateInterval);
    }

    this.metricsUpdateInterval = setInterval(async () => {
      try {
        await this.updateModelMetrics();
        await this.updateWorkflowMetrics();
      } catch (error) {
        logger.error('Error updating advanced AI metrics:', error);
      }
    }, 30000); // Update every 30 seconds
  }

  /**
   * Update AI model metrics
   */
  private async updateModelMetrics(): Promise<void> {
    try {
      for (const model of this.models.values()) {
        // Simulate model usage
        const newRequests = Math.floor(Math.random() * 100) + 20;
        const newErrors = Math.floor(Math.random() * 5) + 1;
        
        model.performance.throughput.requestsPerSecond = newRequests / 30; // requests per second
        model.performance.reliability.errorRate = (newErrors / newRequests) * 100;
        model.performance.reliability.uptime = 100 - model.performance.reliability.errorRate;
        
        model.performance.cost.monthlyCost += newRequests * model.performance.cost.costPerRequest * 0.01; // 1% of cost per request
        model.performance.lastUpdated = new Date();
        
        this.models.set(model.id, model);
      }
    } catch (error) {
      logger.error('Error updating model metrics:', error);
    }
  }

  /**
   * Update workflow metrics
   */
  private async updateWorkflowMetrics(): Promise<void> {
    try {
      for (const workflow of this.workflows.values()) {
        // Simulate workflow execution
        const newRuns = Math.floor(Math.random() * 10) + 2;
        const newSuccesses = Math.floor(Math.random() * 8) + 1;
        const newFailures = newRuns - newSuccesses;
        
        workflow.metrics.execution.totalRuns += newRuns;
        workflow.metrics.execution.successfulRuns += newSuccesses;
        workflow.metrics.execution.failedRuns += newFailures;
        
        workflow.metrics.performance.successRate = (workflow.metrics.execution.successfulRuns / workflow.metrics.execution.totalRuns) * 100;
        workflow.metrics.performance.errorRate = 100 - workflow.metrics.performance.successRate;
        
        workflow.metrics.lastUpdated = new Date();
        
        this.workflows.set(workflow.id, workflow);
      }
    } catch (error) {
      logger.error('Error updating workflow metrics:', error);
    }
  }

  /**
   * Get AI model by ID
   */
  async getAIModel(modelId: string): Promise<AIModel | null> {
    try {
      const model = this.models.get(modelId);
      return model || null;
    } catch (error) {
      logger.error('Error getting AI model:', error);
      return null;
    }
  }

  /**
   * Get all AI models
   */
  async getAllAIModels(): Promise<AIModel[]> {
    try {
      return Array.from(this.models.values());
    } catch (error) {
      logger.error('Error getting all AI models:', error);
      return [];
    }
  }

  /**
   * Get model version by ID
   */
  async getModelVersion(versionId: string): Promise<AIModelVersion | null> {
    try {
      const version = this.modelVersions.get(versionId);
      return version || null;
    } catch (error) {
      logger.error('Error getting model version:', error);
      return null;
    }
  }

  /**
   * Get all model versions
   */
  async getAllModelVersions(): Promise<AIModelVersion[]> {
    try {
      return Array.from(this.modelVersions.values());
    } catch (error) {
      logger.error('Error getting all model versions:', error);
      return [];
    }
  }

  /**
   * Get model training by ID
   */
  async getModelTraining(trainingId: string): Promise<AIModelTraining | null> {
    try {
      const training = this.modelTraining.get(trainingId);
      return training || null;
    } catch (error) {
      logger.error('Error getting model training:', error);
      return null;
    }
  }

  /**
   * Get all model training
   */
  async getAllModelTraining(): Promise<AIModelTraining[]> {
    try {
      return Array.from(this.modelTraining.values());
    } catch (error) {
      logger.error('Error getting all model training:', error);
      return [];
    }
  }

  /**
   * Get AI request by ID
   */
  async getAIRequest(requestId: string): Promise<AIRequest | null> {
    try {
      const request = this.requests.get(requestId);
      return request || null;
    } catch (error) {
      logger.error('Error getting AI request:', error);
      return null;
    }
  }

  /**
   * Get all AI requests
   */
  async getAllAIRequests(): Promise<AIRequest[]> {
    try {
      return Array.from(this.requests.values());
    } catch (error) {
      logger.error('Error getting all AI requests:', error);
      return [];
    }
  }

  /**
   * Get AI workflow by ID
   */
  async getAIWorkflow(workflowId: string): Promise<AIWorkflow | null> {
    try {
      const workflow = this.workflows.get(workflowId);
      return workflow || null;
    } catch (error) {
      logger.error('Error getting AI workflow:', error);
      return null;
    }
  }

  /**
   * Get all AI workflows
   */
  async getAllAIWorkflows(): Promise<AIWorkflow[]> {
    try {
      return Array.from(this.workflows.values());
    } catch (error) {
      logger.error('Error getting all AI workflows:', error);
      return [];
    }
  }

  /**
   * Clear advanced AI service cache
   */
  async clearCache(): Promise<void> {
    try {
      const keys = await redisManager.keys(`${this.ADVANCED_AI_CACHE_PREFIX}*`);
      if (keys.length > 0) {
        await Promise.all(keys.map(key => redisManager.del(key)));
        logger.info(`Cleared ${keys.length} advanced AI service cache keys`);
      }
    } catch (error) {
      logger.error('Error clearing advanced AI service cache:', error);
    }
  }
}

export const advancedAiService = new AdvancedAIService();
export default advancedAiService;
