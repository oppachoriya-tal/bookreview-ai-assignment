import { PrismaClient, Prisma } from '@prisma/client';
import { redisManager } from '../config/redis';
import { logger } from '../config/logger';
import { config } from '../config/environment';

const prisma = new PrismaClient();

export interface AnalyticsTimeRange {
  startDate: Date;
  endDate: Date;
  granularity: 'hour' | 'day' | 'week' | 'month' | 'quarter' | 'year';
}

export interface UserBehaviorMetrics {
  userId: string;
  totalBooksRead: number;
  averageRating: number;
  favoriteGenres: Array<{ genre: string; count: number; percentage: number }>;
  readingSpeed: number; // pages per day
  activeDays: number;
  engagementScore: number;
  retentionRate: number;
  churnRisk: 'low' | 'medium' | 'high';
  lifetimeValue: number;
  lastActivity: Date;
  readingStreak: number;
  completionRate: number;
}

export interface BusinessMetrics {
  totalUsers: number;
  activeUsers: number;
  newUsers: number;
  churnedUsers: number;
  userGrowthRate: number;
  revenueMetrics: {
    totalRevenue: number;
    averageRevenuePerUser: number;
    monthlyRecurringRevenue: number;
    customerLifetimeValue: number;
  };
  engagementMetrics: {
    dailyActiveUsers: number;
    weeklyActiveUsers: number;
    monthlyActiveUsers: number;
    averageSessionDuration: number;
    pagesPerSession: number;
  };
  contentMetrics: {
    totalBooks: number;
    totalReviews: number;
    totalComments: number;
    averageRating: number;
    contentQuality: number;
  };
}

export interface ConversionFunnel {
  stage: string;
  users: number;
  conversionRate: number;
  dropOffRate: number;
  nextStage: string;
}

export interface RetentionMetrics {
  cohort: string;
  size: number;
  retentionRates: Array<{ period: number; rate: number }>;
  churnRate: number;
  averageLifetime: number;
}

export interface PredictiveAnalytics {
  userChurnPrediction: Array<{ userId: string; churnProbability: number; riskFactors: string[] }>;
  contentRecommendationScore: Array<{ contentId: string; score: number; factors: string[] }>;
  revenueForecast: Array<{ period: string; predictedRevenue: number; confidence: number }>;
  userGrowthPrediction: Array<{ period: string; predictedUsers: number; confidence: number }>;
}

export interface A/BTestResult {
  testId: string;
  variant: string;
  users: number;
  conversionRate: number;
  statisticalSignificance: number;
  confidence: number;
  winner: boolean;
}

export interface PerformanceMetrics {
  apiResponseTime: number;
  databaseQueryTime: number;
  cacheHitRate: number;
  errorRate: number;
  throughput: number;
  resourceUtilization: {
    cpu: number;
    memory: number;
    disk: number;
    network: number;
  };
}

export class AdvancedAnalyticsService {
  private readonly CACHE_TTL = 1800; // 30 minutes
  private readonly ANALYTICS_CACHE_PREFIX = 'analytics:';

  /**
   * Get comprehensive user behavior analytics
   */
  async getUserBehaviorAnalytics(userId: string, timeRange?: AnalyticsTimeRange): Promise<UserBehaviorMetrics> {
    try {
      const cacheKey = `${this.ANALYTICS_CACHE_PREFIX}user_behavior:${userId}:${timeRange ? JSON.stringify(timeRange) : 'all'}`;
      
      // Check cache first
      const cached = await redisManager.get(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }

      const where = timeRange ? {
        userId,
        createdAt: {
          gte: timeRange.startDate,
          lte: timeRange.endDate
        }
      } : { userId };

      // Get user data
      const [user, reviews, favorites, readingGoals, bookProgress] = await Promise.all([
        prisma.user.findUnique({ where: { id: userId } }),
        prisma.review.findMany({ where, include: { book: true } }),
        prisma.favorite.findMany({ where, include: { book: true } }),
        prisma.readingGoal.findMany({ where: { userId } }),
        prisma.bookProgress.findMany({ where: { userId } })
      ]);

      if (!user) {
        throw new Error('User not found');
      }

      // Calculate metrics
      const metrics = await this.calculateUserBehaviorMetrics(
        user, reviews, favorites, readingGoals, bookProgress, timeRange
      );

      // Cache results
      await redisManager.set(cacheKey, JSON.stringify(metrics), this.CACHE_TTL);

      return metrics;
    } catch (error) {
      logger.error('Error getting user behavior analytics:', error);
      throw error;
    }
  }

  /**
   * Get comprehensive business metrics
   */
  async getBusinessMetrics(timeRange?: AnalyticsTimeRange): Promise<BusinessMetrics> {
    try {
      const cacheKey = `${this.ANALYTICS_CACHE_PREFIX}business_metrics:${timeRange ? JSON.stringify(timeRange) : 'all'}`;
      
      // Check cache first
      const cached = await redisManager.get(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }

      const where = timeRange ? {
        createdAt: {
          gte: timeRange.startDate,
          lte: timeRange.endDate
        }
      } : {};

      // Get comprehensive metrics
      const [
        userMetrics,
        engagementMetrics,
        contentMetrics,
        revenueMetrics
      ] = await Promise.all([
        this.getUserMetrics(where),
        this.getEngagementMetrics(where),
        this.getContentMetrics(where),
        this.getRevenueMetrics(where)
      ]);

      const businessMetrics: BusinessMetrics = {
        ...userMetrics,
        engagementMetrics,
        contentMetrics,
        revenueMetrics
      };

      // Cache results
      await redisManager.set(cacheKey, JSON.stringify(businessMetrics), this.CACHE_TTL);

      return businessMetrics;
    } catch (error) {
      logger.error('Error getting business metrics:', error);
      throw error;
    }
  }

  /**
   * Get conversion funnel analysis
   */
  async getConversionFunnel(funnelType: 'user_registration' | 'book_purchase' | 'review_creation', timeRange?: AnalyticsTimeRange): Promise<ConversionFunnel[]> {
    try {
      const cacheKey = `${this.ANALYTICS_CACHE_PREFIX}conversion_funnel:${funnelType}:${timeRange ? JSON.stringify(timeRange) : 'all'}`;
      
      // Check cache first
      const cached = await redisManager.get(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }

      let funnel: ConversionFunnel[] = [];

      switch (funnelType) {
        case 'user_registration':
          funnel = await this.getUserRegistrationFunnel(timeRange);
          break;
        case 'book_purchase':
          funnel = await this.getBookPurchaseFunnel(timeRange);
          break;
        case 'review_creation':
          funnel = await this.getReviewCreationFunnel(timeRange);
          break;
      }

      // Cache results
      await redisManager.set(cacheKey, JSON.stringify(funnel), this.CACHE_TTL);

      return funnel;
    } catch (error) {
      logger.error('Error getting conversion funnel:', error);
      throw error;
    }
  }

  /**
   * Get retention and cohort analysis
   */
  async getRetentionMetrics(timeRange?: AnalyticsTimeRange): Promise<RetentionMetrics[]> {
    try {
      const cacheKey = `${this.ANALYTICS_CACHE_PREFIX}retention_metrics:${timeRange ? JSON.stringify(timeRange) : 'all'}`;
      
      // Check cache first
      const cached = await redisManager.get(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }

      const retentionMetrics = await this.calculateRetentionMetrics(timeRange);

      // Cache results
      await redisManager.set(cacheKey, JSON.stringify(retentionMetrics), this.CACHE_TTL);

      return retentionMetrics;
    } catch (error) {
      logger.error('Error getting retention metrics:', error);
      throw error;
    }
  }

  /**
   * Get predictive analytics
   */
  async getPredictiveAnalytics(timeRange?: AnalyticsTimeRange): Promise<PredictiveAnalytics> {
    try {
      const cacheKey = `${this.ANALYTICS_CACHE_PREFIX}predictive_analytics:${timeRange ? JSON.stringify(timeRange) : 'all'}`;
      
      // Check cache first
      const cached = await redisManager.get(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }

      const predictiveAnalytics = await this.calculatePredictiveAnalytics(timeRange);

      // Cache results
      await redisManager.set(cacheKey, JSON.stringify(predictiveAnalytics), this.CACHE_TTL);

      return predictiveAnalytics;
    } catch (error) {
      logger.error('Error getting predictive analytics:', error);
      throw error;
    }
  }

  /**
   * Get A/B test results
   */
  async getABTestResults(testId: string): Promise<A/BTestResult[]> {
    try {
      const cacheKey = `${this.ANALYTICS_CACHE_PREFIX}ab_test:${testId}`;
      
      // Check cache first
      const cached = await redisManager.get(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }

      const abTestResults = await this.calculateABTestResults(testId);

      // Cache results
      await redisManager.set(cacheKey, JSON.stringify(abTestResults), this.CACHE_TTL);

      return abTestResults;
    } catch (error) {
      logger.error('Error getting A/B test results:', error);
      throw error;
    }
  }

  /**
   * Get performance metrics
   */
  async getPerformanceMetrics(): Promise<PerformanceMetrics> {
    try {
      const cacheKey = `${this.ANALYTICS_CACHE_PREFIX}performance_metrics`;
      
      // Check cache first
      const cached = await redisManager.get(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }

      const performanceMetrics = await this.calculatePerformanceMetrics();

      // Cache results (shorter TTL for performance metrics)
      await redisManager.set(cacheKey, JSON.stringify(performanceMetrics), 300); // 5 minutes

      return performanceMetrics;
    } catch (error) {
      logger.error('Error getting performance metrics:', error);
      throw error;
    }
  }

  /**
   * Generate comprehensive analytics report
   */
  async generateAnalyticsReport(
    reportType: 'user_behavior' | 'business_metrics' | 'conversion_funnel' | 'retention' | 'predictive' | 'comprehensive',
    timeRange?: AnalyticsTimeRange,
    userId?: string
  ): Promise<any> {
    try {
      const report: any = {
        reportType,
        generatedAt: new Date(),
        timeRange,
        data: {}
      };

      switch (reportType) {
        case 'user_behavior':
          if (!userId) throw new Error('User ID required for user behavior report');
          report.data = await this.getUserBehaviorAnalytics(userId, timeRange);
          break;
        
        case 'business_metrics':
          report.data = await this.getBusinessMetrics(timeRange);
          break;
        
        case 'conversion_funnel':
          report.data = await this.getConversionFunnel('user_registration', timeRange);
          break;
        
        case 'retention':
          report.data = await this.getRetentionMetrics(timeRange);
          break;
        
        case 'predictive':
          report.data = await this.getPredictiveAnalytics(timeRange);
          break;
        
        case 'comprehensive':
          report.data = {
            businessMetrics: await this.getBusinessMetrics(timeRange),
            userBehavior: userId ? await this.getUserBehaviorAnalytics(userId, timeRange) : null,
            conversionFunnel: await this.getConversionFunnel('user_registration', timeRange),
            retentionMetrics: await this.getRetentionMetrics(timeRange),
            predictiveAnalytics: await this.getPredictiveAnalytics(timeRange),
            performanceMetrics: await this.getPerformanceMetrics()
          };
          break;
      }

      // Generate insights
      report.insights = this.generateInsights(report.data, reportType);
      report.recommendations = this.generateRecommendations(report.data, reportType);

      return report;
    } catch (error) {
      logger.error('Error generating analytics report:', error);
      throw error;
    }
  }

  /**
   * Export analytics data
   */
  async exportAnalyticsData(
    dataType: string,
    format: 'csv' | 'json' | 'excel',
    timeRange?: AnalyticsTimeRange,
    filters?: Record<string, any>
  ): Promise<string> {
    try {
      let data: any;

      switch (dataType) {
        case 'user_behavior':
          data = await this.exportUserBehaviorData(timeRange, filters);
          break;
        case 'business_metrics':
          data = await this.exportBusinessMetricsData(timeRange, filters);
          break;
        case 'conversion_funnel':
          data = await this.exportConversionFunnelData(timeRange, filters);
          break;
        default:
          throw new Error(`Unsupported data type: ${dataType}`);
      }

      // Convert to requested format
      switch (format) {
        case 'csv':
          return this.convertToCSV(data);
        case 'json':
          return JSON.stringify(data, null, 2);
        case 'excel':
          return this.convertToExcel(data);
        default:
          throw new Error(`Unsupported format: ${format}`);
      }
    } catch (error) {
      logger.error('Error exporting analytics data:', error);
      throw error;
    }
  }

  // Private helper methods
  private async calculateUserBehaviorMetrics(
    user: any,
    reviews: any[],
    favorites: any[],
    readingGoals: any[],
    bookProgress: any[],
    timeRange?: AnalyticsTimeRange
  ): Promise<UserBehaviorMetrics> {
    const totalBooksRead = reviews.length;
    const averageRating = reviews.length > 0 
      ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length 
      : 0;

    // Calculate favorite genres
    const genreCounts: Record<string, number> = {};
    favorites.forEach(fav => {
      if (fav.book.genre) {
        genreCounts[fav.book.genre] = (genreCounts[fav.book.genre] || 0) + 1;
      }
    });

    const favoriteGenres = Object.entries(genreCounts)
      .map(([genre, count]) => ({
        genre,
        count,
        percentage: (count / favorites.length) * 100
      }))
      .sort((a, b) => b.count - a.count);

    // Calculate reading speed
    const totalPages = bookProgress.reduce((sum, p) => sum + (p.pagesRead || 0), 0);
    const daysActive = timeRange 
      ? Math.ceil((timeRange.endDate.getTime() - timeRange.startDate.getTime()) / (1000 * 60 * 60 * 24))
      : 30;
    const readingSpeed = daysActive > 0 ? totalPages / daysActive : 0;

    // Calculate engagement score
    const engagementScore = this.calculateEngagementScore(reviews, favorites, bookProgress);

    // Calculate churn risk
    const churnRisk = this.calculateChurnRisk(user, reviews, favorites, bookProgress);

    // Calculate reading streak
    const readingStreak = this.calculateReadingStreak(bookProgress);

    // Calculate completion rate
    const completionRate = this.calculateCompletionRate(readingGoals, bookProgress);

    return {
      userId: user.id,
      totalBooksRead,
      averageRating,
      favoriteGenres,
      readingSpeed,
      activeDays: daysActive,
      engagementScore,
      retentionRate: this.calculateRetentionRate(user, reviews),
      churnRisk,
      lifetimeValue: this.calculateLifetimeValue(user, reviews, favorites),
      lastActivity: this.getLastActivity(reviews, favorites, bookProgress),
      readingStreak,
      completionRate
    };
  }

  private async getUserMetrics(where: any) {
    const [totalUsers, activeUsers, newUsers, churnedUsers] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { lastLoginAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } } }),
      prisma.user.count({ where: { createdAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } } }),
      prisma.user.count({ where: { lastLoginAt: { lt: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000) } } })
    ]);

    const userGrowthRate = totalUsers > 0 ? (newUsers / totalUsers) * 100 : 0;

    return {
      totalUsers,
      activeUsers,
      newUsers,
      churnedUsers,
      userGrowthRate
    };
  }

  private async getEngagementMetrics(where: any) {
    const now = new Date();
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const oneMonthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const [dailyActiveUsers, weeklyActiveUsers, monthlyActiveUsers] = await Promise.all([
      prisma.user.count({ where: { lastLoginAt: { gte: oneDayAgo } } }),
      prisma.user.count({ where: { lastLoginAt: { gte: oneWeekAgo } } }),
      prisma.user.count({ where: { lastLoginAt: { gte: oneMonthAgo } } })
    ]);

    return {
      dailyActiveUsers,
      weeklyActiveUsers,
      monthlyActiveUsers,
      averageSessionDuration: 1800, // 30 minutes - would come from session tracking
      pagesPerSession: 15 // Would come from session tracking
    };
  }

  private async getContentMetrics(where: any) {
    const [totalBooks, totalReviews, totalComments] = await Promise.all([
      prisma.book.count(),
      prisma.review.count(),
      prisma.comment.count()
    ]);

    const averageRating = await prisma.review.aggregate({
      _avg: { rating: true }
    });

    return {
      totalBooks,
      totalReviews,
      totalComments,
      averageRating: averageRating._avg.rating || 0,
      contentQuality: this.calculateContentQuality(totalReviews, totalComments)
    };
  }

  private async getRevenueMetrics(where: any) {
    // This would integrate with actual payment systems
    // For now, return mock data
    return {
      totalRevenue: 0,
      averageRevenuePerUser: 0,
      monthlyRecurringRevenue: 0,
      customerLifetimeValue: 0
    };
  }

  private async getUserRegistrationFunnel(timeRange?: AnalyticsTimeRange): Promise<ConversionFunnel[]> {
    const where = timeRange ? {
      createdAt: {
        gte: timeRange.startDate,
        lte: timeRange.endDate
      }
    } : {};

    const [visitors, registrations, profileCompletions, firstActions] = await Promise.all([
      this.getUniqueVisitors(where), // Would come from analytics tracking
      prisma.user.count({ where }),
      prisma.user.count({ where: { ...where, profileCompleted: true } }),
      prisma.user.count({ where: { ...where, firstActionCompleted: true } })
    ]);

    return [
      { stage: 'Visitors', users: visitors, conversionRate: 100, dropOffRate: 0, nextStage: 'Registrations' },
      { stage: 'Registrations', users: registrations, conversionRate: (registrations / visitors) * 100, dropOffRate: ((visitors - registrations) / visitors) * 100, nextStage: 'Profile Completion' },
      { stage: 'Profile Completion', users: profileCompletions, conversionRate: (profileCompletions / registrations) * 100, dropOffRate: ((registrations - profileCompletions) / registrations) * 100, nextStage: 'First Action' },
      { stage: 'First Action', users: firstActions, conversionRate: (firstActions / profileCompletions) * 100, dropOffRate: ((profileCompletions - firstActions) / profileCompletions) * 100, nextStage: 'Active User' }
    ];
  }

  private async getBookPurchaseFunnel(timeRange?: AnalyticsTimeRange): Promise<ConversionFunnel[]> {
    // This would integrate with actual purchase tracking
    // For now, return mock data
    return [
      { stage: 'Book View', users: 1000, conversionRate: 100, dropOffRate: 0, nextStage: 'Add to Cart' },
      { stage: 'Add to Cart', users: 200, conversionRate: 20, dropOffRate: 80, nextStage: 'Purchase' },
      { stage: 'Purchase', users: 150, conversionRate: 75, dropOffRate: 25, nextStage: 'Review' },
      { stage: 'Review', users: 100, conversionRate: 67, dropOffRate: 33, nextStage: 'Recommend' }
    ];
  }

  private async getReviewCreationFunnel(timeRange?: AnalyticsTimeRange): Promise<ConversionFunnel[]> {
    const where = timeRange ? {
      createdAt: {
        gte: timeRange.startDate,
        lte: timeRange.endDate
      }
    } : {};

    const [bookReaders, reviewWriters, commentWriters] = await Promise.all([
      prisma.bookProgress.count({ where, distinct: ['userId'] }),
      prisma.review.count({ where, distinct: ['userId'] }),
      prisma.comment.count({ where, distinct: ['userId'] })
    ]);

    return [
      { stage: 'Book Reader', users: bookReaders, conversionRate: 100, dropOffRate: 0, nextStage: 'Review Writer' },
      { stage: 'Review Writer', users: reviewWriters, conversionRate: (reviewWriters / bookReaders) * 100, dropOffRate: ((bookReaders - reviewWriters) / bookReaders) * 100, nextStage: 'Comment Writer' },
      { stage: 'Comment Writer', users: commentWriters, conversionRate: (commentWriters / reviewWriters) * 100, dropOffRate: ((reviewWriters - commentWriters) / reviewWriters) * 100, nextStage: 'Active Community Member' }
    ];
  }

  private async calculateRetentionMetrics(timeRange?: AnalyticsTimeRange): Promise<RetentionMetrics[]> {
    // This would calculate actual cohort retention
    // For now, return mock data
    return [
      {
        cohort: 'January 2024',
        size: 1000,
        retentionRates: [
          { period: 1, rate: 100 },
          { period: 7, rate: 65 },
          { period: 30, rate: 45 },
          { period: 90, rate: 30 }
        ],
        churnRate: 70,
        averageLifetime: 45
      }
    ];
  }

  private async calculatePredictiveAnalytics(timeRange?: AnalyticsTimeRange): Promise<PredictiveAnalytics> {
    // This would use machine learning models
    // For now, return mock data
    return {
      userChurnPrediction: [
        { userId: 'user1', churnProbability: 0.8, riskFactors: ['Inactive for 30+ days', 'Low engagement'] }
      ],
      contentRecommendationScore: [
        { contentId: 'book1', score: 0.95, factors: ['High rating', 'Popular genre', 'User preference match'] }
      ],
      revenueForecast: [
        { period: 'Q1 2024', predictedRevenue: 50000, confidence: 0.85 }
      ],
      userGrowthPrediction: [
        { period: 'Q1 2024', predictedUsers: 15000, confidence: 0.90 }
      ]
    };
  }

  private async calculateABTestResults(testId: string): Promise<A/BTestResult[]> {
    // This would calculate actual A/B test results
    // For now, return mock data
    return [
      {
        testId,
        variant: 'A',
        users: 1000,
        conversionRate: 15.2,
        statisticalSignificance: 0.95,
        confidence: 0.90,
        winner: false
      },
      {
        testId,
        variant: 'B',
        users: 1000,
        conversionRate: 18.7,
        statisticalSignificance: 0.95,
        confidence: 0.90,
        winner: true
      }
    ];
  }

  private async calculatePerformanceMetrics(): Promise<PerformanceMetrics> {
    // This would get actual performance metrics
    // For now, return mock data
    return {
      apiResponseTime: 150,
      databaseQueryTime: 45,
      cacheHitRate: 0.85,
      errorRate: 0.02,
      throughput: 1000,
      resourceUtilization: {
        cpu: 45,
        memory: 60,
        disk: 30,
        network: 25
      }
    };
  }

  private calculateEngagementScore(reviews: any[], favorites: any[], bookProgress: any[]): number {
    let score = 0;
    
    // Reviews contribute to score
    score += reviews.length * 10;
    
    // Favorites contribute to score
    score += favorites.length * 5;
    
    // Reading progress contributes to score
    score += bookProgress.reduce((sum, p) => sum + (p.pagesRead || 0), 0) / 100;
    
    // Normalize score to 0-100
    return Math.min(100, Math.max(0, score));
  }

  private calculateChurnRisk(user: any, reviews: any[], favorites: any[], bookProgress: any[]): 'low' | 'medium' | 'high' {
    const lastActivity = this.getLastActivity(reviews, favorites, bookProgress);
    const daysSinceLastActivity = Math.ceil((Date.now() - lastActivity.getTime()) / (1000 * 60 * 60 * 24));
    
    if (daysSinceLastActivity <= 7) return 'low';
    if (daysSinceLastActivity <= 30) return 'medium';
    return 'high';
  }

  private calculateReadingStreak(bookProgress: any[]): number {
    // This would calculate actual reading streaks
    // For now, return mock data
    return 5;
  }

  private calculateCompletionRate(readingGoals: any[], bookProgress: any[]): number {
    if (readingGoals.length === 0) return 0;
    
    const completedGoals = readingGoals.filter(goal => {
      const progress = bookProgress.find(p => p.goalId === goal.id);
      return progress && progress.pagesRead >= goal.targetPages;
    });
    
    return (completedGoals.length / readingGoals.length) * 100;
  }

  private calculateRetentionRate(user: any, reviews: any[]): number {
    // This would calculate actual retention rate
    // For now, return mock data
    return 75;
  }

  private calculateLifetimeValue(user: any, reviews: any[], favorites: any[]): number {
    // This would calculate actual lifetime value
    // For now, return mock data
    return 150;
  }

  private getLastActivity(reviews: any[], favorites: any[], bookProgress: any[]): Date {
    const activities = [
      ...reviews.map(r => r.createdAt),
      ...favorites.map(f => f.createdAt),
      ...bookProgress.map(p => p.updatedAt)
    ];
    
    return new Date(Math.max(...activities.map(d => d.getTime())));
  }

  private calculateContentQuality(totalReviews: number, totalComments: number): number {
    // Simple quality score based on engagement
    const engagement = totalReviews + totalComments;
    if (engagement === 0) return 0;
    
    // Normalize to 0-100
    return Math.min(100, Math.max(0, engagement / 100));
  }

  private async getUniqueVisitors(where: any): Promise<number> {
    // This would come from analytics tracking
    // For now, return mock data
    return 5000;
  }

  private generateInsights(data: any, reportType: string): string[] {
    const insights: string[] = [];
    
    switch (reportType) {
      case 'business_metrics':
        if (data.userGrowthRate > 10) {
          insights.push('Strong user growth indicates successful acquisition strategies');
        }
        if (data.engagementMetrics.dailyActiveUsers / data.totalUsers > 0.3) {
          insights.push('High daily active user ratio shows strong user engagement');
        }
        break;
      
      case 'user_behavior':
        if (data.engagementScore > 80) {
          insights.push('User shows high engagement and is likely to be retained');
        }
        if (data.churnRisk === 'high') {
          insights.push('User at high risk of churning - consider re-engagement strategies');
        }
        break;
    }
    
    return insights;
  }

  private generateRecommendations(data: any, reportType: string): string[] {
    const recommendations: string[] = [];
    
    switch (reportType) {
      case 'business_metrics':
        if (data.userGrowthRate < 5) {
          recommendations.push('Implement more aggressive user acquisition strategies');
        }
        if (data.engagementMetrics.dailyActiveUsers / data.totalUsers < 0.2) {
          recommendations.push('Focus on improving user engagement and retention');
        }
        break;
      
      case 'user_behavior':
        if (data.churnRisk === 'high') {
          recommendations.push('Send personalized re-engagement emails');
          recommendations.push('Offer incentives for returning to the platform');
        }
        if (data.readingStreak < 3) {
          recommendations.push('Implement reading streak challenges and rewards');
        }
        break;
    }
    
    return recommendations;
  }

  private async exportUserBehaviorData(timeRange?: AnalyticsTimeRange, filters?: Record<string, any>): Promise<any[]> {
    // This would export actual user behavior data
    // For now, return mock data
    return [
      { userId: 'user1', totalBooksRead: 15, averageRating: 4.2, engagementScore: 85 }
    ];
  }

  private async exportBusinessMetricsData(timeRange?: AnalyticsTimeRange, filters?: Record<string, any>): Promise<any[]> {
    // This would export actual business metrics data
    // For now, return mock data
    return [
      { date: '2024-01-01', totalUsers: 10000, activeUsers: 3000, newUsers: 500 }
    ];
  }

  private async exportConversionFunnelData(timeRange?: AnalyticsTimeRange, filters?: Record<string, any>): Promise<any[]> {
    // This would export actual conversion funnel data
    // For now, return mock data
    return [
      { stage: 'Visitors', users: 5000, conversionRate: 100 }
    ];
  }

  private convertToCSV(data: any[]): string {
    if (data.length === 0) return '';
    
    const headers = Object.keys(data[0]);
    const csvRows = [
      headers.join(','),
      ...data.map(row => headers.map(header => JSON.stringify(row[header])).join(','))
    ];
    
    return csvRows.join('\n');
  }

  private convertToExcel(data: any[]): string {
    // This would convert to actual Excel format
    // For now, return CSV format
    return this.convertToCSV(data);
  }

  /**
   * Clear analytics service cache
   */
  async clearCache(): Promise<void> {
    try {
      const keys = await redisManager.keys(`${this.ANALYTICS_CACHE_PREFIX}*`);
      if (keys.length > 0) {
        await Promise.all(keys.map(key => redisManager.del(key)));
        logger.info(`Cleared ${keys.length} analytics service cache keys`);
      }
    } catch (error) {
      logger.error('Error clearing analytics service cache:', error);
    }
  }
}

export const advancedAnalyticsService = new AdvancedAnalyticsService();
export default advancedAnalyticsService;
