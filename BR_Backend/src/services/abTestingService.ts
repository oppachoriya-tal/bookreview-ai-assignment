import { PrismaClient, Prisma } from '@prisma/client';
import { redisManager } from '../config/redis';
import { logger } from '../config/logger';
import { config } from '../config/environment';
import { v4 as uuidv4 } from 'uuid';

const prisma = new PrismaClient();

export interface Experiment {
  id: string;
  name: string;
  description: string;
  status: 'draft' | 'running' | 'paused' | 'completed' | 'stopped';
  startDate: Date;
  endDate?: Date;
  trafficAllocation: number; // Percentage of traffic to include
  variants: ExperimentVariant[];
  metrics: ExperimentMetric[];
  targetAudience: TargetAudience;
  hypothesis: string;
  successCriteria: string[];
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;
}

export interface ExperimentVariant {
  id: string;
  name: string;
  description: string;
  trafficPercentage: number;
  configuration: Record<string, any>;
  isControl: boolean;
  status: 'active' | 'inactive';
}

export interface ExperimentMetric {
  id: string;
  name: string;
  description: string;
  type: 'conversion' | 'engagement' | 'revenue' | 'custom';
  target: number;
  unit: string;
  primary: boolean;
  calculation: string;
}

export interface TargetAudience {
  segments: string[];
  filters: Record<string, any>;
  userCount: number;
  criteria: string[];
}

export interface ExperimentResult {
  experimentId: string;
  variantId: string;
  variantName: string;
  isControl: boolean;
  metrics: {
    [metricName: string]: {
      value: number;
      count: number;
      conversionRate: number;
      confidence: number;
      improvement: number;
      statisticalSignificance: boolean;
    };
  };
  sampleSize: number;
  duration: number; // in days
  status: 'winning' | 'losing' | 'inconclusive' | 'not_started';
}

export interface ABTestResult {
  experimentId: string;
  experimentName: string;
  startDate: Date;
  endDate?: Date;
  status: 'running' | 'completed' | 'stopped';
  totalParticipants: number;
  variants: ExperimentResult[];
  winner?: string;
  confidence: number;
  recommendations: string[];
  insights: string[];
  nextSteps: string[];
}

export interface ExperimentParticipant {
  userId: string;
  experimentId: string;
  variantId: string;
  assignedAt: Date;
  lastSeen: Date;
  events: ExperimentEvent[];
}

export interface ExperimentEvent {
  id: string;
  userId: string;
  experimentId: string;
  variantId: string;
  eventType: string;
  eventData: Record<string, any>;
  timestamp: Date;
  sessionId: string;
}

export interface ExperimentConfig {
  enableABTesting: boolean;
  defaultTrafficAllocation: number;
  minimumSampleSize: number;
  confidenceLevel: number;
  maxExperimentDuration: number; // in days
  autoStopEnabled: boolean;
  statisticalTest: 't_test' | 'chi_square' | 'bayesian';
  multipleTestingCorrection: 'bonferroni' | 'holm' | 'fdr' | 'none';
}

export class ABTestingService {
  private readonly CACHE_TTL = 1800; // 30 minutes
  private readonly AB_TEST_CACHE_PREFIX = 'ab_test:';
  private config: ExperimentConfig;

  constructor() {
    this.config = this.getDefaultConfig();
  }

  private getDefaultConfig(): ExperimentConfig {
    return {
      enableABTesting: true,
      defaultTrafficAllocation: 0.1, // 10% of traffic
      minimumSampleSize: 1000,
      confidenceLevel: 0.95, // 95% confidence
      maxExperimentDuration: 30, // 30 days
      autoStopEnabled: true,
      statisticalTest: 't_test',
      multipleTestingCorrection: 'bonferroni'
    };
  }

  /**
   * Create a new A/B test experiment
   */
  async createExperiment(experimentData: {
    name: string;
    description: string;
    variants: Omit<ExperimentVariant, 'id'>[];
    metrics: Omit<ExperimentMetric, 'id'>[];
    targetAudience: TargetAudience;
    hypothesis: string;
    successCriteria: string[];
    trafficAllocation: number;
    startDate: Date;
    createdBy: string;
  }): Promise<Experiment> {
    try {
      // Validate experiment data
      this.validateExperimentData(experimentData);

      // Generate unique IDs for variants and metrics
      const variants = experimentData.variants.map(variant => ({
        ...variant,
        id: uuidv4()
      }));

      const metrics = experimentData.metrics.map(metric => ({
        ...metric,
        id: uuidv4()
      }));

      const experiment: Experiment = {
        id: uuidv4(),
        name: experimentData.name,
        description: experimentData.description,
        status: 'draft',
        startDate: experimentData.startDate,
        trafficAllocation: experimentData.trafficAllocation,
        variants,
        metrics,
        targetAudience: experimentData.targetAudience,
        hypothesis: experimentData.hypothesis,
        successCriteria: experimentData.successCriteria,
        createdAt: new Date(),
        updatedAt: new Date(),
        createdBy: experimentData.createdBy
      };

      // Store experiment in database
      await this.storeExperiment(experiment);

      logger.info(`Created A/B test experiment: ${experiment.name} (ID: ${experiment.id})`);
      return experiment;
    } catch (error) {
      logger.error('Error creating experiment:', error);
      throw error;
    }
  }

  /**
   * Start an experiment
   */
  async startExperiment(experimentId: string): Promise<Experiment> {
    try {
      const experiment = await this.getExperimentById(experimentId);
      if (!experiment) {
        throw new Error(`Experiment not found: ${experimentId}`);
      }

      if (experiment.status !== 'draft') {
        throw new Error(`Cannot start experiment in ${experiment.status} status`);
      }

      // Update experiment status
      experiment.status = 'running';
      experiment.updatedAt = new Date();

      // Store updated experiment
      await this.storeExperiment(experiment);

      // Clear cache
      await this.clearExperimentCache(experimentId);

      logger.info(`Started A/B test experiment: ${experiment.name} (ID: ${experimentId})`);
      return experiment;
    } catch (error) {
      logger.error('Error starting experiment:', error);
      throw error;
    }
  }

  /**
   * Stop an experiment
   */
  async stopExperiment(experimentId: string, reason?: string): Promise<Experiment> {
    try {
      const experiment = await this.getExperimentById(experimentId);
      if (!experiment) {
        throw new Error(`Experiment not found: ${experimentId}`);
      }

      if (experiment.status !== 'running') {
        throw new Error(`Cannot stop experiment in ${experiment.status} status`);
      }

      // Update experiment status
      experiment.status = 'stopped';
      experiment.endDate = new Date();
      experiment.updatedAt = new Date();

      // Store updated experiment
      await this.storeExperiment(experiment);

      // Clear cache
      await this.clearExperimentCache(experimentId);

      logger.info(`Stopped A/B test experiment: ${experiment.name} (ID: ${experimentId}) - Reason: ${reason || 'Manual stop'}`);
      return experiment;
    } catch (error) {
      logger.error('Error stopping experiment:', error);
      throw error;
    }
  }

  /**
   * Assign a user to an experiment variant
   */
  async assignUserToVariant(
    userId: string,
    experimentId: string,
    sessionId: string
  ): Promise<{ variantId: string; variantName: string }> {
    try {
      const experiment = await this.getExperimentById(experimentId);
      if (!experiment || experiment.status !== 'running') {
        throw new Error(`Experiment not available: ${experimentId}`);
      }

      // Check if user is already assigned
      const existingAssignment = await this.getUserAssignment(userId, experimentId);
      if (existingAssignment) {
        return {
          variantId: existingAssignment.variantId,
          variantName: experiment.variants.find(v => v.id === existingAssignment.variantId)?.name || 'Unknown'
        };
      }

      // Check if user meets target audience criteria
      if (!this.userMeetsTargetAudience(userId, experiment.targetAudience)) {
        throw new Error(`User does not meet target audience criteria for experiment: ${experimentId}`);
      }

      // Assign user to variant based on traffic allocation
      const variant = this.selectVariant(experiment.variants, userId);
      
      // Record assignment
      await this.recordUserAssignment(userId, experimentId, variant.id, sessionId);

      logger.debug(`Assigned user ${userId} to variant ${variant.name} for experiment ${experimentId}`);
      return {
        variantId: variant.id,
        variantName: variant.name
      };
    } catch (error) {
      logger.error('Error assigning user to variant:', error);
      throw error;
    }
  }

  /**
   * Track an experiment event
   */
  async trackEvent(
    userId: string,
    experimentId: string,
    variantId: string,
    eventType: string,
    eventData: Record<string, any>,
    sessionId: string
  ): Promise<void> {
    try {
      // Validate event
      if (!userId || !experimentId || !variantId || !eventType) {
        throw new Error('Missing required event parameters');
      }

      const event: ExperimentEvent = {
        id: uuidv4(),
        userId,
        experimentId,
        variantId,
        eventType,
        eventData,
        timestamp: new Date(),
        sessionId
      };

      // Store event
      await this.storeExperimentEvent(event);

      // Update participant last seen
      await this.updateParticipantLastSeen(userId, experimentId, variantId);

      logger.debug(`Tracked event ${eventType} for user ${userId} in experiment ${experimentId}`);
    } catch (error) {
      logger.error('Error tracking experiment event:', error);
      throw error;
    }
  }

  /**
   * Get experiment results
   */
  async getExperimentResults(experimentId: string): Promise<ABTestResult> {
    try {
      const cacheKey = `${this.AB_TEST_CACHE_PREFIX}results:${experimentId}`;
      
      // Check cache first
      const cached = await redisManager.get(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }

      const experiment = await this.getExperimentById(experimentId);
      if (!experiment) {
        throw new Error(`Experiment not found: ${experimentId}`);
      }

      // Calculate results for each variant
      const variantResults = await Promise.all(
        experiment.variants.map(variant => this.calculateVariantResults(experimentId, variant.id))
      );

      // Determine winner
      const winner = this.determineWinner(variantResults, experiment.metrics);

      // Calculate overall confidence
      const confidence = this.calculateOverallConfidence(variantResults);

      // Generate insights and recommendations
      const insights = this.generateInsights(variantResults, experiment);
      const recommendations = this.generateRecommendations(variantResults, experiment, winner);
      const nextSteps = this.generateNextSteps(experiment, winner, variantResults);

      const results: ABTestResult = {
        experimentId,
        experimentName: experiment.name,
        startDate: experiment.startDate,
        endDate: experiment.endDate,
        status: experiment.status,
        totalParticipants: variantResults.reduce((sum, r) => sum + r.sampleSize, 0),
        variants: variantResults,
        winner,
        confidence,
        insights,
        recommendations,
        nextSteps
      };

      // Cache results
      await redisManager.set(cacheKey, JSON.stringify(results), this.CACHE_TTL);

      return results;
    } catch (error) {
      logger.error('Error getting experiment results:', error);
      throw error;
    }
  }

  /**
   * Get all experiments
   */
  async getAllExperiments(filters?: {
    status?: Experiment['status'];
    createdBy?: string;
    startDate?: Date;
    endDate?: Date;
  }): Promise<Experiment[]> {
    try {
      const cacheKey = `${this.AB_TEST_CACHE_PREFIX}all:${JSON.stringify(filters || {})}`;
      
      // Check cache first
      const cached = await redisManager.get(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }

      // This would query the database for experiments
      // For now, return mock data
      const experiments = await this.getMockExperiments(filters);

      // Cache results
      await redisManager.set(cacheKey, JSON.stringify(experiments), this.CACHE_TTL);

      return experiments;
    } catch (error) {
      logger.error('Error getting all experiments:', error);
      throw error;
    }
  }

  /**
   * Get experiment by ID
   */
  async getExperimentById(experimentId: string): Promise<Experiment | null> {
    try {
      const cacheKey = `${this.AB_TEST_CACHE_PREFIX}experiment:${experimentId}`;
      
      // Check cache first
      const cached = await redisManager.get(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }

      // This would query the database for the experiment
      // For now, return mock data
      const experiment = await this.getMockExperiment(experimentId);

      if (experiment) {
        // Cache result
        await redisManager.set(cacheKey, JSON.stringify(experiment), this.CACHE_TTL);
      }

      return experiment;
    } catch (error) {
      logger.error('Error getting experiment by ID:', error);
      throw error;
    }
  }

  /**
   * Update experiment configuration
   */
  async updateExperiment(
    experimentId: string,
    updates: Partial<Pick<Experiment, 'name' | 'description' | 'trafficAllocation' | 'targetAudience' | 'hypothesis' | 'successCriteria'>>
  ): Promise<Experiment> {
    try {
      const experiment = await this.getExperimentById(experimentId);
      if (!experiment) {
        throw new Error(`Experiment not found: ${experimentId}`);
      }

      if (experiment.status !== 'draft') {
        throw new Error(`Cannot update experiment in ${experiment.status} status`);
      }

      // Apply updates
      const updatedExperiment = {
        ...experiment,
        ...updates,
        updatedAt: new Date()
      };

      // Store updated experiment
      await this.storeExperiment(updatedExperiment);

      // Clear cache
      await this.clearExperimentCache(experimentId);

      logger.info(`Updated A/B test experiment: ${experiment.name} (ID: ${experimentId})`);
      return updatedExperiment;
    } catch (error) {
      logger.error('Error updating experiment:', error);
      throw error;
    }
  }

  /**
   * Delete experiment
   */
  async deleteExperiment(experimentId: string): Promise<void> {
    try {
      const experiment = await this.getExperimentById(experimentId);
      if (!experiment) {
        throw new Error(`Experiment not found: ${experimentId}`);
      }

      if (experiment.status === 'running') {
        throw new Error('Cannot delete running experiment');
      }

      // Delete experiment data
      await this.deleteExperimentData(experimentId);

      // Clear cache
      await this.clearExperimentCache(experimentId);

      logger.info(`Deleted A/B test experiment: ${experiment.name} (ID: ${experimentId})`);
    } catch (error) {
      logger.error('Error deleting experiment:', error);
      throw error;
    }
  }

  /**
   * Get experiment statistics
   */
  async getExperimentStatistics(): Promise<{
    totalExperiments: number;
    runningExperiments: number;
    completedExperiments: number;
    averageDuration: number;
    successRate: number;
    topPerformingExperiments: Array<{ name: string; improvement: number }>;
  }> {
    try {
      const cacheKey = `${this.AB_TEST_CACHE_PREFIX}statistics`;
      
      // Check cache first
      const cached = await redisManager.get(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }

      // This would calculate actual statistics
      // For now, return mock data
      const statistics = {
        totalExperiments: 25,
        runningExperiments: 8,
        completedExperiments: 15,
        averageDuration: 21, // days
        successRate: 0.67, // 67%
        topPerformingExperiments: [
          { name: 'Homepage Redesign', improvement: 0.23 },
          { name: 'Checkout Flow', improvement: 0.18 },
          { name: 'Email Subject Lines', improvement: 0.15 }
        ]
      };

      // Cache results
      await redisManager.set(cacheKey, JSON.stringify(statistics), this.CACHE_TTL);

      return statistics;
    } catch (error) {
      logger.error('Error getting experiment statistics:', error);
      throw error;
    }
  }

  // Private helper methods
  private validateExperimentData(data: any): void {
    if (!data.name || !data.description || !data.variants || !data.metrics) {
      throw new Error('Missing required experiment data');
    }

    if (data.variants.length < 2) {
      throw new Error('Experiment must have at least 2 variants');
    }

    if (data.metrics.length === 0) {
      throw new Error('Experiment must have at least 1 metric');
    }

    const totalTrafficPercentage = data.variants.reduce((sum: number, v: any) => sum + v.trafficPercentage, 0);
    if (Math.abs(totalTrafficPercentage - 100) > 0.01) {
      throw new Error('Variant traffic percentages must sum to 100%');
    }

    if (data.trafficAllocation <= 0 || data.trafficAllocation > 1) {
      throw new Error('Traffic allocation must be between 0 and 1');
    }
  }

  private selectVariant(variants: ExperimentVariant[], userId: string): ExperimentVariant {
    // Simple hash-based assignment for consistency
    const hash = this.hashString(userId);
    const normalizedHash = hash / Math.pow(2, 32); // Normalize to 0-1

    let cumulativePercentage = 0;
    for (const variant of variants) {
      cumulativePercentage += variant.trafficPercentage / 100;
      if (normalizedHash <= cumulativePercentage) {
        return variant;
      }
    }

    // Fallback to first variant
    return variants[0];
  }

  private hashString(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash);
  }

  private userMeetsTargetAudience(userId: string, targetAudience: TargetAudience): boolean {
    // This would check actual user attributes against target audience criteria
    // For now, return true (all users qualify)
    return true;
  }

  private async calculateVariantResults(experimentId: string, variantId: string): Promise<ExperimentResult> {
    // This would calculate actual results from stored events
    // For now, return mock data with realistic calculations
    
    const mockMetrics = {
      'conversion_rate': {
        value: 0.15 + Math.random() * 0.1, // 15-25%
        count: Math.floor(Math.random() * 1000) + 500,
        conversionRate: 0.15 + Math.random() * 0.1,
        confidence: 0.85 + Math.random() * 0.1,
        improvement: (Math.random() - 0.5) * 0.2, // -10% to +10%
        statisticalSignificance: Math.random() > 0.3
      },
      'revenue_per_user': {
        value: 25 + Math.random() * 15, // $25-40
        count: Math.floor(Math.random() * 1000) + 500,
        conversionRate: 0.15 + Math.random() * 0.1,
        confidence: 0.85 + Math.random() * 0.1,
        improvement: (Math.random() - 0.5) * 0.2,
        statisticalSignificance: Math.random() > 0.3
      }
    };

    return {
      experimentId,
      variantId,
      variantName: `Variant ${variantId.slice(0, 8)}`,
      isControl: variantId.includes('control'),
      metrics: mockMetrics,
      sampleSize: Math.floor(Math.random() * 2000) + 1000,
      duration: Math.floor(Math.random() * 30) + 7,
      status: 'inconclusive'
    };
  }

  private determineWinner(variantResults: ExperimentResult[], metrics: ExperimentMetric[]): string | undefined {
    if (variantResults.length < 2) return undefined;

    // Find primary metric
    const primaryMetric = metrics.find(m => m.primary);
    if (!primaryMetric) return undefined;

    // Sort by primary metric improvement
    const sortedResults = variantResults
      .filter(r => r.metrics[primaryMetric.name]?.statisticalSignificance)
      .sort((a, b) => {
        const aImprovement = a.metrics[primaryMetric.name]?.improvement || 0;
        const bImprovement = b.metrics[primaryMetric.name]?.improvement || 0;
        return bImprovement - aImprovement;
      });

    if (sortedResults.length === 0) return undefined;

    const winner = sortedResults[0];
    if (winner.metrics[primaryMetric.name]?.improvement > 0.05) { // 5% improvement threshold
      return winner.variantId;
    }

    return undefined;
  }

  private calculateOverallConfidence(variantResults: ExperimentResult[]): number {
    if (variantResults.length === 0) return 0;

    const confidences = variantResults.flatMap(r => 
      Object.values(r.metrics).map(m => m.confidence)
    );

    return confidences.reduce((sum, c) => sum + c, 0) / confidences.length;
  }

  private generateInsights(variantResults: ExperimentResult[], experiment: Experiment): string[] {
    const insights: string[] = [];

    // Analyze performance differences
    const controlVariant = variantResults.find(r => r.isControl);
    const testVariants = variantResults.filter(r => !r.isControl);

    if (controlVariant && testVariants.length > 0) {
      testVariants.forEach(variant => {
        const primaryMetric = experiment.metrics.find(m => m.primary);
        if (primaryMetric && variant.metrics[primaryMetric.name]) {
          const improvement = variant.metrics[primaryMetric.name].improvement;
          if (improvement > 0.1) {
            insights.push(`${variant.variantName} shows strong improvement (${(improvement * 100).toFixed(1)}%) in ${primaryMetric.name}`);
          } else if (improvement < -0.05) {
            insights.push(`${variant.variantName} shows concerning decline (${(improvement * 100).toFixed(1)}%) in ${primaryMetric.name}`);
          }
        }
      });
    }

    // Sample size insights
    variantResults.forEach(variant => {
      if (variant.sampleSize < this.config.minimumSampleSize) {
        insights.push(`${variant.variantName} has insufficient sample size (${variant.sampleSize} < ${this.config.minimumSampleSize})`);
      }
    });

    return insights;
  }

  private generateRecommendations(variantResults: ExperimentResult[], experiment: Experiment, winner?: string): string[] {
    const recommendations: string[] = [];

    if (winner) {
      const winningVariant = variantResults.find(r => r.variantId === winner);
      if (winningVariant) {
        recommendations.push(`Implement ${winningVariant.variantName} as the winning variant`);
        recommendations.push('Monitor post-launch performance to ensure sustained improvement');
      }
    } else {
      recommendations.push('Continue running the experiment to gather more data');
      recommendations.push('Consider adjusting variant configurations based on early results');
    }

    // Statistical significance recommendations
    const insignificantVariants = variantResults.filter(r => 
      Object.values(r.metrics).some(m => !m.statisticalSignificance)
    );

    if (insignificantVariants.length > 0) {
      recommendations.push('Increase sample size for variants with low statistical significance');
    }

    return recommendations;
  }

  private generateNextSteps(experiment: Experiment, winner?: string, variantResults?: ExperimentResult[]): string[] {
    const nextSteps: string[] = [];

    if (winner) {
      nextSteps.push('Plan rollout strategy for winning variant');
      nextSteps.push('Set up monitoring for post-launch performance');
      nextSteps.push('Document learnings for future experiments');
    } else if (experiment.status === 'running') {
      nextSteps.push('Continue monitoring experiment progress');
      nextSteps.push('Review interim results for early insights');
      nextSteps.push('Prepare for experiment completion');
    } else {
      nextSteps.push('Analyze experiment results in detail');
      nextSteps.push('Plan follow-up experiments based on learnings');
      nextSteps.push('Update product roadmap based on findings');
    }

    return nextSteps;
  }

  // Mock data methods (replace with actual database queries)
  private async getMockExperiments(filters?: any): Promise<Experiment[]> {
    return [
      {
        id: 'exp-1',
        name: 'Homepage Redesign',
        description: 'Testing new homepage layout and content',
        status: 'running',
        startDate: new Date('2024-01-01'),
        trafficAllocation: 0.15,
        variants: [
          { id: 'var-1', name: 'Control', description: 'Current homepage', trafficPercentage: 50, configuration: {}, isControl: true, status: 'active' },
          { id: 'var-2', name: 'Variant A', description: 'New layout', trafficPercentage: 50, configuration: { layout: 'new' }, isControl: false, status: 'active' }
        ],
        metrics: [
          { id: 'met-1', name: 'conversion_rate', description: 'User conversion rate', type: 'conversion', target: 0.20, unit: '%', primary: true, calculation: 'conversions / visitors' }
        ],
        targetAudience: { segments: ['all_users'], filters: {}, userCount: 50000, criteria: ['All registered users'] },
        hypothesis: 'New homepage layout will increase conversion rate by 15%',
        successCriteria: ['15% increase in conversion rate', 'No decrease in engagement metrics'],
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date('2024-01-01'),
        createdBy: 'product_team'
      }
    ];
  }

  private async getMockExperiment(experimentId: string): Promise<Experiment | null> {
    const experiments = await this.getMockExperiments();
    return experiments.find(e => e.id === experimentId) || null;
  }

  // Database operation methods (replace with actual implementations)
  private async storeExperiment(experiment: Experiment): Promise<void> {
    // This would store the experiment in the database
    logger.debug(`Storing experiment: ${experiment.id}`);
  }

  private async storeExperimentEvent(event: ExperimentEvent): Promise<void> {
    // This would store the event in the database
    logger.debug(`Storing event: ${event.id}`);
  }

  private async getUserAssignment(userId: string, experimentId: string): Promise<{ variantId: string } | null> {
    // This would query the database for existing assignment
    // For now, return null (no existing assignment)
    return null;
  }

  private async recordUserAssignment(userId: string, experimentId: string, variantId: string, sessionId: string): Promise<void> {
    // This would record the assignment in the database
    logger.debug(`Recording assignment: ${userId} -> ${variantId} in ${experimentId}`);
  }

  private async updateParticipantLastSeen(userId: string, experimentId: string, variantId: string): Promise<void> {
    // This would update the participant's last seen timestamp
    logger.debug(`Updating last seen for participant: ${userId} in ${experimentId}`);
  }

  private async deleteExperimentData(experimentId: string): Promise<void> {
    // This would delete all experiment data from the database
    logger.debug(`Deleting experiment data: ${experimentId}`);
  }

  private async clearExperimentCache(experimentId: string): Promise<void> {
    try {
      const keys = await redisManager.keys(`${this.AB_TEST_CACHE_PREFIX}*${experimentId}*`);
      if (keys.length > 0) {
        await Promise.all(keys.map(key => redisManager.del(key)));
        logger.debug(`Cleared ${keys.length} cache keys for experiment: ${experimentId}`);
      }
    } catch (error) {
      logger.error('Error clearing experiment cache:', error);
    }
  }

  /**
   * Clear A/B testing service cache
   */
  async clearCache(): Promise<void> {
    try {
      const keys = await redisManager.keys(`${this.AB_TEST_CACHE_PREFIX}*`);
      if (keys.length > 0) {
        await Promise.all(keys.map(key => redisManager.del(key)));
        logger.info(`Cleared ${keys.length} A/B testing service cache keys`);
      }
    } catch (error) {
      logger.error('Error clearing A/B testing service cache:', error);
    }
  }
}

export const abTestingService = new ABTestingService();
export default abTestingService;
