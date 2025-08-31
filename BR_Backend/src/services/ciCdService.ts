import { PrismaClient } from '@prisma/client';
import { redisManager } from '../config/redis';
import { logger } from '../config/logger';
import { config } from '../config/environment';
import { EventEmitter } from 'events';
import { v4 as uuidv4 } from 'uuid';

const prisma = new PrismaClient();

export interface BuildPipeline {
  id: string;
  name: string;
  description: string;
  repository: string;
  branch: string;
  triggers: BuildTrigger[];
  stages: BuildStage[];
  environment: BuildEnvironment;
  status: 'pending' | 'running' | 'success' | 'failed' | 'cancelled';
  currentStage: number;
  startedAt: Date;
  completedAt?: Date;
  duration?: number; // milliseconds
  metadata: Record<string, any>;
}

export interface BuildTrigger {
  id: string;
  type: 'push' | 'pull_request' | 'tag' | 'manual' | 'schedule';
  condition: string;
  enabled: boolean;
  parameters?: Record<string, any>;
}

export interface BuildStage {
  id: string;
  name: string;
  type: 'build' | 'test' | 'deploy' | 'quality' | 'security' | 'custom';
  order: number;
  commands: string[];
  timeout: number; // milliseconds
  retries: number;
  status: 'pending' | 'running' | 'success' | 'failed' | 'skipped';
  startedAt?: Date;
  completedAt?: Date;
  duration?: number;
  logs: string[];
  artifacts?: string[];
  dependencies?: string[];
}

export interface BuildEnvironment {
  id: string;
  name: string;
  type: 'development' | 'staging' | 'production' | 'testing';
  variables: Record<string, string>;
  secrets: string[];
  resources: {
    cpu: string;
    memory: string;
    storage: string;
  };
  network: {
    ingress: string[];
    egress: string[];
  };
}

export interface Deployment {
  id: string;
  name: string;
  version: string;
  environment: string;
  status: 'pending' | 'in_progress' | 'success' | 'failed' | 'rolled_back';
  strategy: 'rolling' | 'blue_green' | 'canary' | 'recreate';
  replicas: number;
  healthCheck: {
    endpoint: string;
    interval: number;
    timeout: number;
    retries: number;
  };
  rollback: {
    enabled: boolean;
    automatic: boolean;
    threshold: number;
  };
  startedAt: Date;
  completedAt?: Date;
  duration?: number;
  metadata: Record<string, any>;
}

export interface QualityGate {
  id: string;
  name: string;
  type: 'code_coverage' | 'security_scan' | 'performance_test' | 'custom';
  threshold: number;
  operator: 'gte' | 'lte' | 'eq' | 'gt' | 'lt';
  enabled: boolean;
  blocking: boolean;
  metadata: Record<string, any>;
}

export interface PipelineMetrics {
  totalPipelines: number;
  successfulPipelines: number;
  failedPipelines: number;
  averageBuildTime: number;
  averageDeploymentTime: number;
  successRate: number;
  byEnvironment: Record<string, number>;
  byTrigger: Record<string, number>;
  recentActivity: Array<{
    timestamp: Date;
    pipeline: string;
    status: string;
    duration: number;
  }>;
}

export interface CiCdConfig {
  enabled: boolean;
  repositories: string[];
  environments: string[];
  qualityGates: QualityGate[];
  deployment: {
    autoDeploy: boolean;
    approvalRequired: boolean;
    rollbackEnabled: boolean;
    healthCheckEnabled: boolean;
  };
  monitoring: {
    metrics: boolean;
    logging: boolean;
    alerting: boolean;
    dashboards: boolean;
  };
}

export class CiCdService extends EventEmitter {
  private readonly CACHE_TTL = 1800; // 30 minutes
  private readonly CICD_CACHE_PREFIX = 'cicd:';
  private config: CiCdConfig;
  private pipelines: Map<string, BuildPipeline>;
  private deployments: Map<string, Deployment>;
  private qualityGates: Map<string, QualityGate>;

  constructor() {
    super();
    this.config = this.getDefaultConfig();
    this.pipelines = new Map();
    this.deployments = new Map();
    this.qualityGates = new Map();
    
    this.initializeQualityGates();
    this.initializeDefaultPipelines();
  }

  private getDefaultConfig(): CiCdConfig {
    return {
      enabled: true,
      repositories: [
        'https://github.com/bookreview/backend',
        'https://github.com/bookreview/frontend',
        'https://github.com/bookreview/infrastructure'
      ],
      environments: ['development', 'staging', 'production'],
      qualityGates: [],
      deployment: {
        autoDeploy: false,
        approvalRequired: true,
        rollbackEnabled: true,
        healthCheckEnabled: true,
      },
      monitoring: {
        metrics: true,
        logging: true,
        alerting: true,
        dashboards: true,
      },
    };
  }

  private initializeQualityGates(): void {
    const defaultGates: QualityGate[] = [
      {
        id: 'code-coverage-80',
        name: 'Code Coverage 80%',
        type: 'code_coverage',
        threshold: 80,
        operator: 'gte',
        enabled: true,
        blocking: true,
        metadata: { tool: 'jest', format: 'lcov' },
      },
      {
        id: 'security-scan-clean',
        name: 'Security Scan Clean',
        type: 'security_scan',
        threshold: 0,
        operator: 'eq',
        enabled: true,
        blocking: true,
        metadata: { tool: 'snyk', severity: 'high' },
      },
      {
        id: 'performance-test-2s',
        name: 'Performance Test <2s',
        type: 'performance_test',
        threshold: 2000,
        operator: 'lte',
        enabled: true,
        blocking: false,
        metadata: { tool: 'artillery', endpoint: '/api/health' },
      },
    ];

    defaultGates.forEach(gate => {
      this.qualityGates.set(gate.id, gate);
    });
  }

  private initializeDefaultPipelines(): void {
    const defaultPipeline: BuildPipeline = {
      id: 'default-backend-pipeline',
      name: 'Backend CI/CD Pipeline',
      description: 'Default CI/CD pipeline for backend services',
      repository: 'https://github.com/bookreview/backend',
      branch: 'main',
      triggers: [
        {
          id: 'push-trigger',
          type: 'push',
          condition: 'branch == main',
          enabled: true,
        },
        {
          id: 'pr-trigger',
          type: 'pull_request',
          condition: 'target_branch == main',
          enabled: true,
        },
      ],
      stages: [
        {
          id: 'code-checkout',
          name: 'Code Checkout',
          type: 'build',
          order: 1,
          commands: ['git clone $REPOSITORY', 'git checkout $BRANCH'],
          timeout: 300000, // 5 minutes
          retries: 2,
          status: 'pending',
          logs: [],
        },
        {
          id: 'dependency-install',
          name: 'Install Dependencies',
          type: 'build',
          order: 2,
          commands: ['npm ci', 'npm audit'],
          timeout: 600000, // 10 minutes
          retries: 2,
          status: 'pending',
          logs: [],
        },
        {
          id: 'code-quality',
          name: 'Code Quality',
          type: 'quality',
          order: 3,
          commands: ['npm run lint', 'npm run format:check'],
          timeout: 300000, // 5 minutes
          retries: 1,
          status: 'pending',
          logs: [],
        },
        {
          id: 'unit-tests',
          name: 'Unit Tests',
          type: 'test',
          order: 4,
          commands: ['npm run test:unit', 'npm run test:coverage'],
          timeout: 900000, // 15 minutes
          retries: 2,
          status: 'pending',
          logs: [],
        },
        {
          id: 'integration-tests',
          name: 'Integration Tests',
          type: 'test',
          order: 5,
          commands: ['npm run test:integration'],
          timeout: 1200000, // 20 minutes
          retries: 2,
          status: 'pending',
          logs: [],
        },
        {
          id: 'security-scan',
          name: 'Security Scan',
          type: 'security',
          order: 6,
          commands: ['npm audit', 'snyk test'],
          timeout: 600000, // 10 minutes
          retries: 1,
          status: 'pending',
          logs: [],
        },
        {
          id: 'build',
          name: 'Build Application',
          type: 'build',
          order: 7,
          commands: ['npm run build', 'npm run build:docker'],
          timeout: 900000, // 15 minutes
          retries: 2,
          status: 'pending',
          logs: [],
        },
        {
          id: 'deploy-staging',
          name: 'Deploy to Staging',
          type: 'deploy',
          order: 8,
          commands: ['kubectl apply -f k8s/staging/', 'kubectl rollout status deployment/bookreview-backend'],
          timeout: 1800000, // 30 minutes
          retries: 2,
          status: 'pending',
          logs: [],
        },
      ],
      environment: {
        id: 'staging-env',
        name: 'Staging',
        type: 'staging',
        variables: {
          NODE_ENV: 'staging',
          DATABASE_URL: '${STAGING_DB_URL}',
          REDIS_URL: '${STAGING_REDIS_URL}',
        },
        secrets: ['STAGING_DB_URL', 'STAGING_REDIS_URL', 'JWT_SECRET'],
        resources: {
          cpu: '1000m',
          memory: '2Gi',
          storage: '10Gi',
        },
        network: {
          ingress: ['80', '443'],
          egress: ['*'],
        },
      },
      status: 'pending',
      currentStage: 0,
      startedAt: new Date(),
      metadata: {
        createdBy: 'system',
        version: '1.0',
      },
    };

    this.pipelines.set('default', defaultPipeline);
  }

  /**
   * Create new build pipeline
   */
  async createPipeline(data: Omit<BuildPipeline, 'id' | 'status' | 'currentStage' | 'startedAt'>): Promise<BuildPipeline> {
    try {
      const pipeline: BuildPipeline = {
        id: uuidv4(),
        ...data,
        status: 'pending',
        currentStage: 0,
        startedAt: new Date(),
      };

      this.pipelines.set(pipeline.id, pipeline);
      await this.cachePipeline(pipeline);

      // Emit pipeline creation event
      this.emit('pipelineCreated', {
        pipelineId: pipeline.id,
        name: pipeline.name,
        repository: pipeline.repository,
        timestamp: new Date(),
      });

      logger.info(`Created new CI/CD pipeline: ${pipeline.name} (${pipeline.id})`);
      return pipeline;
    } catch (error) {
      logger.error('Error creating build pipeline:', error);
      throw error;
    }
  }

  /**
   * Start pipeline execution
   */
  async startPipeline(pipelineId: string): Promise<BuildPipeline> {
    try {
      const pipeline = this.pipelines.get(pipelineId);
      if (!pipeline) {
        throw new Error(`Pipeline not found: ${pipelineId}`);
      }

      if (pipeline.status === 'running') {
        throw new Error(`Pipeline ${pipelineId} is already running`);
      }

      // Reset pipeline state
      pipeline.status = 'running';
      pipeline.currentStage = 0;
      pipeline.startedAt = new Date();
      pipeline.stages.forEach(stage => {
        stage.status = 'pending';
        stage.logs = [];
        stage.startedAt = undefined;
        stage.completedAt = undefined;
        stage.duration = undefined;
      });

      // Start first stage
      await this.executeStage(pipeline, 0);

      this.pipelines.set(pipelineId, pipeline);
      await this.cachePipeline(pipeline);

      // Emit pipeline start event
      this.emit('pipelineStarted', {
        pipelineId: pipeline.id,
        name: pipeline.name,
        timestamp: new Date(),
      });

      logger.info(`Started pipeline execution: ${pipeline.name} (${pipeline.id})`);
      return pipeline;
    } catch (error) {
      logger.error('Error starting pipeline:', error);
      throw error;
    }
  }

  /**
   * Execute pipeline stage
   */
  private async executeStage(pipeline: BuildPipeline, stageIndex: number): Promise<void> {
    try {
      if (stageIndex >= pipeline.stages.length) {
        // Pipeline completed successfully
        pipeline.status = 'success';
        pipeline.completedAt = new Date();
        pipeline.duration = pipeline.completedAt.getTime() - pipeline.startedAt.getTime();
        
        this.emit('pipelineCompleted', {
          pipelineId: pipeline.id,
          name: pipeline.name,
          status: 'success',
          duration: pipeline.duration,
          timestamp: new Date(),
        });
        
        return;
      }

      const stage = pipeline.stages[stageIndex];
      stage.status = 'running';
      stage.startedAt = new Date();
      stage.logs = [];

      // Update pipeline state
      pipeline.currentStage = stageIndex;
      this.pipelines.set(pipeline.id, pipeline);
      await this.cachePipeline(pipeline);

      // Emit stage start event
      this.emit('stageStarted', {
        pipelineId: pipeline.id,
        stageId: stage.id,
        stageName: stage.name,
        timestamp: new Date(),
      });

      // Execute stage commands
      const stageResult = await this.executeStageCommands(stage, pipeline.environment);

      if (stageResult.success) {
        stage.status = 'success';
        stage.completedAt = new Date();
        stage.duration = stage.completedAt.getTime() - stage.startedAt.getTime();
        stage.logs.push(...stageResult.logs);

        // Emit stage success event
        this.emit('stageCompleted', {
          pipelineId: pipeline.id,
          stageId: stage.id,
          stageName: stage.name,
          status: 'success',
          duration: stage.duration,
          timestamp: new Date(),
        });

        // Execute next stage
        await this.executeStage(pipeline, stageIndex + 1);
      } else {
        stage.status = 'failed';
        stage.completedAt = new Date();
        stage.duration = stage.completedAt.getTime() - stage.startedAt.getTime();
        stage.logs.push(...stageResult.logs);

        // Pipeline failed
        pipeline.status = 'failed';
        pipeline.completedAt = new Date();
        pipeline.duration = pipeline.completedAt.getTime() - pipeline.startedAt.getTime();

        this.pipelines.set(pipeline.id, pipeline);
        await this.cachePipeline(pipeline);

        // Emit stage failure event
        this.emit('stageFailed', {
          pipelineId: pipeline.id,
          stageId: stage.id,
          stageName: stage.name,
          error: stageResult.error,
          logs: stage.logs,
          timestamp: new Date(),
        });

        // Emit pipeline failure event
        this.emit('pipelineFailed', {
          pipelineId: pipeline.id,
          name: pipeline.name,
          failedStage: stage.name,
          error: stageResult.error,
          duration: pipeline.duration,
          timestamp: new Date(),
        });
      }
    } catch (error) {
      logger.error(`Error executing pipeline stage ${stageIndex}:`, error);
      
      // Mark stage as failed
      const stage = pipeline.stages[stageIndex];
      stage.status = 'failed';
      stage.completedAt = new Date();
      stage.duration = stage.completedAt.getTime() - (stage.startedAt?.getTime() || Date.now());
      stage.logs.push(`Error: ${error.message}`);

      // Mark pipeline as failed
      pipeline.status = 'failed';
      pipeline.completedAt = new Date();
      pipeline.duration = pipeline.completedAt.getTime() - pipeline.startedAt.getTime();

      this.pipelines.set(pipeline.id, pipeline);
      await this.cachePipeline(pipeline);
    }
  }

  /**
   * Execute stage commands
   */
  private async executeStageCommands(stage: BuildStage, environment: BuildEnvironment): Promise<{
    success: boolean;
    logs: string[];
    error?: string;
  }> {
    const logs: string[] = [];
    
    try {
      for (const command of stage.commands) {
        logs.push(`Executing: ${command}`);
        
        // Simulate command execution
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        // Simulate command success/failure based on command type
        if (command.includes('test') && Math.random() < 0.1) {
          // 10% chance of test failure
          const error = `Test failure in ${stage.name}`;
          logs.push(`Error: ${error}`);
          return { success: false, logs, error };
        }
        
        logs.push(`Success: ${command}`);
      }
      
      return { success: true, logs };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      logs.push(`Error: ${errorMessage}`);
      return { success: false, logs, error: errorMessage };
    }
  }

  /**
   * Create deployment
   */
  async createDeployment(data: Omit<Deployment, 'id' | 'status' | 'startedAt'>): Promise<Deployment> {
    try {
      const deployment: Deployment = {
        id: uuidv4(),
        ...data,
        status: 'pending',
        startedAt: new Date(),
      };

      this.deployments.set(deployment.id, deployment);
      await this.cacheDeployment(deployment);

      // Emit deployment creation event
      this.emit('deploymentCreated', {
        deploymentId: deployment.id,
        name: deployment.name,
        version: deployment.version,
        environment: deployment.environment,
        timestamp: new Date(),
      });

      logger.info(`Created new deployment: ${deployment.name} (${deployment.id})`);
      return deployment;
    } catch (error) {
      logger.error('Error creating deployment:', error);
      throw error;
    }
  }

  /**
   * Start deployment
   */
  async startDeployment(deploymentId: string): Promise<Deployment> {
    try {
      const deployment = this.deployments.get(deploymentId);
      if (!deployment) {
        throw new Error(`Deployment not found: ${deploymentId}`);
      }

      if (deployment.status === 'in_progress') {
        throw new Error(`Deployment ${deploymentId} is already in progress`);
      }

      deployment.status = 'in_progress';

      // Simulate deployment process
      setTimeout(async () => {
        try {
          // Simulate deployment success/failure
          const success = Math.random() > 0.1; // 90% success rate
          
          if (success) {
            deployment.status = 'success';
            deployment.completedAt = new Date();
            deployment.duration = deployment.completedAt.getTime() - deployment.startedAt.getTime();
            
            this.emit('deploymentCompleted', {
              deploymentId: deployment.id,
              name: deployment.name,
              status: 'success',
              duration: deployment.duration,
              timestamp: new Date(),
            });
          } else {
            deployment.status = 'failed';
            deployment.completedAt = new Date();
            deployment.duration = deployment.completedAt.getTime() - deployment.startedAt.getTime();
            
            this.emit('deploymentFailed', {
              deploymentId: deployment.id,
              name: deployment.name,
              error: 'Deployment failed during execution',
              duration: deployment.duration,
              timestamp: new Date(),
            });
          }

          this.deployments.set(deployment.id, deployment);
          await this.cacheDeployment(deployment);
        } catch (error) {
          logger.error(`Error completing deployment ${deploymentId}:`, error);
        }
      }, 5000); // Simulate 5-second deployment

      this.deployments.set(deployment.id, deployment);
      await this.cacheDeployment(deployment);

      // Emit deployment start event
      this.emit('deploymentStarted', {
        deploymentId: deployment.id,
        name: deployment.name,
        timestamp: new Date(),
      });

      logger.info(`Started deployment: ${deployment.name} (${deployment.id})`);
      return deployment;
    } catch (error) {
      logger.error('Error starting deployment:', error);
      throw error;
    }
  }

  /**
   * Get pipeline metrics
   */
  async getPipelineMetrics(): Promise<PipelineMetrics> {
    try {
      const cacheKey = `${this.CICD_CACHE_PREFIX}metrics`;
      
      // Check cache first
      const cached = await redisManager.get(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }

      // Calculate metrics from stored data
      const totalPipelines = this.pipelines.size;
      const successfulPipelines = Array.from(this.pipelines.values()).filter(p => p.status === 'success').length;
      const failedPipelines = Array.from(this.pipelines.values()).filter(p => p.status === 'failed').length;
      
      const successfulPipelinesList = Array.from(this.pipelines.values()).filter(p => p.status === 'success');
      const averageBuildTime = successfulPipelinesList.length > 0 
        ? successfulPipelinesList.reduce((sum, p) => sum + (p.duration || 0), 0) / successfulPipelinesList.length
        : 0;

      const metrics: PipelineMetrics = {
        totalPipelines,
        successfulPipelines,
        failedPipelines,
        averageBuildTime,
        averageDeploymentTime: 300000, // Mock data
        successRate: totalPipelines > 0 ? (successfulPipelines / totalPipelines) * 100 : 0,
        byEnvironment: {
          'development': 5,
          'staging': 8,
          'production': 3,
        },
        byTrigger: {
          'push': 10,
          'pull_request': 4,
          'manual': 2,
        },
        recentActivity: [
          {
            timestamp: new Date(Date.now() - 3600000),
            pipeline: 'Backend CI/CD Pipeline',
            status: 'success',
            duration: 180000,
          },
          {
            timestamp: new Date(Date.now() - 7200000),
            pipeline: 'Frontend CI/CD Pipeline',
            status: 'success',
            duration: 120000,
          },
        ],
      };

      // Cache result
      await redisManager.set(cacheKey, JSON.stringify(metrics), this.CACHE_TTL);

      return metrics;
    } catch (error) {
      logger.error('Error getting pipeline metrics:', error);
      throw error;
    }
  }

  /**
   * Get pipeline by ID
   */
  async getPipeline(pipelineId: string): Promise<BuildPipeline | null> {
    try {
      // Check cache first
      const cached = await redisManager.get(`${this.CICD_CACHE_PREFIX}pipeline:${pipelineId}`);
      if (cached) {
        return JSON.parse(cached);
      }

      const pipeline = this.pipelines.get(pipelineId);
      if (pipeline) {
        await this.cachePipeline(pipeline);
      }

      return pipeline || null;
    } catch (error) {
      logger.error('Error getting pipeline:', error);
      return null;
    }
  }

  /**
   * Get all pipelines
   */
  async getAllPipelines(): Promise<BuildPipeline[]> {
    try {
      const cacheKey = `${this.CICD_CACHE_PREFIX}all_pipelines`;
      
      // Check cache first
      const cached = await redisManager.get(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }

      const pipelines = Array.from(this.pipelines.values());
      
      // Cache result
      await redisManager.set(cacheKey, JSON.stringify(pipelines), this.CACHE_TTL);

      return pipelines;
    } catch (error) {
      logger.error('Error getting all pipelines:', error);
      return [];
    }
  }

  /**
   * Get deployment by ID
   */
  async getDeployment(deploymentId: string): Promise<Deployment | null> {
    try {
      // Check cache first
      const cached = await redisManager.get(`${this.CICD_CACHE_PREFIX}deployment:${deploymentId}`);
      if (cached) {
        return JSON.parse(cached);
      }

      const deployment = this.deployments.get(deploymentId);
      if (deployment) {
        await this.cacheDeployment(deployment);
      }

      return deployment || null;
    } catch (error) {
      logger.error('Error getting deployment:', error);
      return null;
    }
  }

  /**
   * Get all deployments
   */
  async getAllDeployments(): Promise<Deployment[]> {
    try {
      const cacheKey = `${this.CICD_CACHE_PREFIX}all_deployments`;
      
      // Check cache first
      const cached = await redisManager.get(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }

      const deployments = Array.from(this.deployments.values());
      
      // Cache result
      await redisManager.set(cacheKey, JSON.stringify(deployments), this.CACHE_TTL);

      return deployments;
    } catch (error) {
      logger.error('Error getting all deployments:', error);
      return [];
    }
  }

  // Private helper methods
  private async cachePipeline(pipeline: BuildPipeline): Promise<void> {
    try {
      await redisManager.set(
        `${this.CICD_CACHE_PREFIX}pipeline:${pipeline.id}`,
        JSON.stringify(pipeline),
        this.CACHE_TTL
      );
    } catch (error) {
      logger.error('Error caching pipeline:', error);
    }
  }

  private async cacheDeployment(deployment: Deployment): Promise<void> {
    try {
      await redisManager.set(
        `${this.CICD_CACHE_PREFIX}deployment:${deployment.id}`,
        JSON.stringify(deployment),
        this.CACHE_TTL
      );
    } catch (error) {
      logger.error('Error caching deployment:', error);
    }
  }

  /**
   * Clear CI/CD service cache
   */
  async clearCache(): Promise<void> {
    try {
      const keys = await redisManager.keys(`${this.CICD_CACHE_PREFIX}*`);
      if (keys.length > 0) {
        await Promise.all(keys.map(key => redisManager.del(key)));
        logger.info(`Cleared ${keys.length} CI/CD service cache keys`);
      }
    } catch (error) {
      logger.error('Error clearing CI/CD service cache:', error);
    }
  }
}

export const ciCdService = new CiCdService();
export default ciCdService;
