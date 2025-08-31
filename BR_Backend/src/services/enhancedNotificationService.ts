import { PrismaClient, Prisma, Notification, NotificationType, NotificationPriority } from '@prisma/client';
import { redisManager } from '../config/redis';
import { logger } from '../config/logger';
import { config } from '../config/environment';
import nodemailer from 'nodemailer';
import { v4 as uuidv4 } from 'uuid';

const prisma = new PrismaClient();

export interface CreateNotificationData {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  priority?: NotificationPriority;
  data?: Record<string, any>;
  channels?: NotificationChannel[];
  scheduledFor?: Date;
  expiresAt?: Date;
  relatedEntity?: {
    type: 'book' | 'review' | 'comment' | 'user' | 'favorite';
    id: string;
  };
}

export interface NotificationChannel {
  type: 'in-app' | 'email' | 'push' | 'sms';
  config?: Record<string, any>;
}

export interface NotificationFilters {
  type?: NotificationType;
  priority?: NotificationPriority;
  isRead?: boolean;
  isArchived?: boolean;
  startDate?: Date;
  endDate?: Date;
  channels?: string[];
}

export interface NotificationPreferences {
  userId: string;
  email: boolean;
  push: boolean;
  sms: boolean;
  inApp: boolean;
  quietHours: {
    enabled: boolean;
    startTime: string; // HH:mm format
    endTime: string; // HH:mm format
    timezone: string;
  };
  frequency: 'immediate' | 'hourly' | 'daily' | 'weekly';
  categories: {
    [key in NotificationType]: boolean;
  };
  digestSettings: {
    enabled: boolean;
    frequency: 'daily' | 'weekly';
    time: string; // HH:mm format
  };
}

export interface NotificationTemplate {
  id: string;
  name: string;
  type: NotificationType;
  title: string;
  message: string;
  variables: string[];
  channels: NotificationChannel[];
  priority: NotificationPriority;
  category: string;
}

export interface NotificationDeliveryResult {
  success: boolean;
  channel: string;
  messageId?: string;
  error?: string;
  retryCount: number;
}

export interface NotificationDigest {
  userId: string;
  period: 'daily' | 'weekly';
  notifications: Notification[];
  summary: string;
  generatedAt: Date;
}

export class EnhancedNotificationService {
  private templates: Map<string, NotificationTemplate> = new Map();
  private emailTransporter?: nodemailer.Transporter;
  private readonly CACHE_TTL = 1800; // 30 minutes
  private readonly MAX_RETRY_ATTEMPTS = 3;

  constructor() {
    this.initializeTemplates();
    this.initializeEmailTransporter();
  }

  private initializeTemplates(): void {
    // System notification templates
    this.addNotificationTemplate({
      id: 'welcome',
      name: 'Welcome Notification',
      type: 'SYSTEM',
      title: 'Welcome to Book Review!',
      message: 'Hi {{userName}}, welcome to our community! Start exploring books and sharing your thoughts.',
      variables: ['userName'],
      channels: [{ type: 'in-app' }, { type: 'email' }],
      priority: 'MEDIUM',
      category: 'onboarding'
    });

    this.addNotificationTemplate({
      id: 'review_liked',
      name: 'Review Liked',
      type: 'INTERACTION',
      title: 'Your review got a like!',
      message: '{{likerName}} liked your review of "{{bookTitle}}"',
      variables: ['likerName', 'bookTitle'],
      channels: [{ type: 'in-app' }, { type: 'email' }],
      priority: 'LOW',
      category: 'social'
    });

    this.addNotificationTemplate({
      id: 'new_follower',
      name: 'New Follower',
      type: 'SOCIAL',
      title: 'New follower!',
      message: '{{followerName}} started following you',
      variables: ['followerName'],
      channels: [{ type: 'in-app' }, { type: 'email' }],
      priority: 'MEDIUM',
      category: 'social'
    });

    this.addNotificationTemplate({
      id: 'reading_goal',
      name: 'Reading Goal Reminder',
      type: 'REMINDER',
      title: 'Reading Goal Update',
      message: 'You\'re {{progress}}% towards your reading goal of {{target}} books this year',
      variables: ['progress', 'target'],
      channels: [{ type: 'in-app' }, { type: 'email' }],
      priority: 'LOW',
      category: 'goals'
    });

    this.addNotificationTemplate({
      id: 'book_recommendation',
      name: 'Book Recommendation',
      type: 'RECOMMENDATION',
      title: 'Book Recommendation for You',
      message: 'Based on your reading history, we think you\'ll love "{{bookTitle}}" by {{author}}',
      variables: ['bookTitle', 'author'],
      channels: [{ type: 'in-app' }, { type: 'email' }],
      priority: 'MEDIUM',
      category: 'recommendations'
    });
  }

  private initializeEmailTransporter(): void {
    if (config.EMAIL.ENABLED) {
      this.emailTransporter = nodemailer.createTransporter({
        host: config.EMAIL.HOST,
        port: config.EMAIL.PORT,
        secure: config.EMAIL.SECURE,
        auth: {
          user: config.EMAIL.USER,
          pass: config.EMAIL.PASSWORD
        }
      });
    }
  }

  /**
   * Create a new notification
   */
  async createNotification(data: CreateNotificationData): Promise<Notification> {
    try {
      // Check user preferences
      const preferences = await this.getUserNotificationPreferences(data.userId);
      
      // Determine delivery channels based on preferences
      const deliveryChannels = this.determineDeliveryChannels(data, preferences);
      
      // Check quiet hours
      const shouldDelay = this.isInQuietHours(preferences.quietHours);
      const deliveryTime = shouldDelay ? this.getNextDeliveryTime(preferences.quietHours) : new Date();
      
      // Create notification record
      const notification = await prisma.notification.create({
        data: {
          id: uuidv4(),
          userId: data.userId,
          type: data.type,
          title: data.title,
          message: data.message,
          priority: data.priority || 'MEDIUM',
          data: data.data || {},
          channels: deliveryChannels.map(ch => ch.type),
          scheduledFor: deliveryTime,
          expiresAt: data.expiresAt || this.getDefaultExpiry(),
          relatedEntityType: data.relatedEntity?.type,
          relatedEntityId: data.relatedEntity?.id,
          isRead: false,
          isArchived: false,
          retryCount: 0,
          lastAttemptedAt: null,
          deliveredAt: null
        }
      });

      // Update unread count
      await this.updateUnreadCount(data.userId);

      // Send immediately if not in quiet hours
      if (!shouldDelay) {
        await this.sendNotification(notification, deliveryChannels);
      } else {
        // Queue for later delivery
        await this.queueDelayedNotification(notification, deliveryChannels);
      }

      // Send real-time notification
      await this.sendRealTimeNotification(notification);

      logger.info(`Notification created: ${notification.id} for user ${data.userId}`);
      return notification;

    } catch (error) {
      logger.error('Error creating notification:', error);
      throw error;
    }
  }

  /**
   * Create notification from template
   */
  async createNotificationFromTemplate(
    templateId: string, 
    userId: string, 
    variables: Record<string, any>, 
    additionalData?: Record<string, any>
  ): Promise<Notification> {
    const template = this.getNotificationTemplate(templateId);
    if (!template) {
      throw new Error(`Notification template not found: ${templateId}`);
    }

    // Replace variables in template
    let title = template.title;
    let message = template.message;

    template.variables.forEach(variable => {
      const value = variables[variable] || `{{${variable}}}`;
      title = title.replace(new RegExp(`{{${variable}}}`, 'g'), value);
      message = message.replace(new RegExp(`{{${variable}}}`, 'g'), value);
    });

    const notificationData: CreateNotificationData = {
      userId,
      type: template.type,
      title,
      message,
      priority: template.priority,
      channels: template.channels,
      data: additionalData,
      relatedEntity: additionalData?.relatedEntity
    };

    return this.createNotification(notificationData);
  }

  /**
   * Get user notifications with filtering and pagination
   */
  async getUserNotifications(
    userId: string, 
    filters: NotificationFilters = {}, 
    page: number = 1, 
    limit: number = 20
  ): Promise<{ notifications: Notification[]; total: number; page: number; totalPages: number; unreadCount: number }> {
    try {
      const skip = (page - 1) * limit;
      
      // Build where clause
      const where: Prisma.NotificationWhereInput = {
        userId,
        ...(filters.type && { type: filters.type }),
        ...(filters.priority && { priority: filters.priority }),
        ...(filters.isRead !== undefined && { isRead: filters.isRead }),
        ...(filters.isArchived !== undefined && { isArchived: filters.isArchived }),
        ...(filters.startDate && { createdAt: { gte: filters.startDate } }),
        ...(filters.endDate && { createdAt: { lte: filters.endDate } }),
        ...(filters.channels && { channels: { hasSome: filters.channels } })
      };

      const [notifications, total, unreadCount] = await Promise.all([
        prisma.notification.findMany({
          where,
          skip,
          take: limit,
          orderBy: { createdAt: 'desc' }
        }),
        prisma.notification.count({ where }),
        this.getUnreadCount(userId)
      ]);

      const totalPages = Math.ceil(total / limit);

      return {
        notifications,
        total,
        page,
        totalPages,
        unreadCount
      };
    } catch (error) {
      logger.error('Error getting user notifications:', error);
      throw error;
    }
  }

  /**
   * Mark notification as read
   */
  async markNotificationAsRead(notificationId: string, userId: string): Promise<void> {
    try {
      await prisma.notification.update({
        where: { id: notificationId, userId },
        data: { isRead: true, readAt: new Date() }
      });

      // Update unread count
      await this.updateUnreadCount(userId);

      logger.info(`Notification marked as read: ${notificationId}`);
    } catch (error) {
      logger.error('Error marking notification as read:', error);
      throw error;
    }
  }

  /**
   * Mark all notifications as read
   */
  async markAllNotificationsAsRead(userId: string): Promise<void> {
    try {
      await prisma.notification.updateMany({
        where: { userId, isRead: false },
        data: { isRead: true, readAt: new Date() }
      });

      // Update unread count
      await this.updateUnreadCount(userId);

      logger.info(`All notifications marked as read for user: ${userId}`);
    } catch (error) {
      logger.error('Error marking all notifications as read:', error);
      throw error;
    }
  }

  /**
   * Archive notification
   */
  async archiveNotification(notificationId: string, userId: string): Promise<void> {
    try {
      await prisma.notification.update({
        where: { id: notificationId, userId },
        data: { isArchived: true, archivedAt: new Date() }
      });

      logger.info(`Notification archived: ${notificationId}`);
    } catch (error) {
      logger.error('Error archiving notification:', error);
      throw error;
    }
  }

  /**
   * Delete notification
   */
  async deleteNotification(notificationId: string, userId: string): Promise<void> {
    try {
      await prisma.notification.delete({
        where: { id: notificationId, userId }
      });

      // Update unread count if notification was unread
      await this.updateUnreadCount(userId);

      logger.info(`Notification deleted: ${notificationId}`);
    } catch (error) {
      logger.error('Error deleting notification:', error);
      throw error;
    }
  }

  /**
   * Delete expired notifications
   */
  async deleteExpiredNotifications(): Promise<number> {
    try {
      const result = await prisma.notification.deleteMany({
        where: {
          expiresAt: {
            lt: new Date()
          }
        }
      });

      logger.info(`Deleted ${result.count} expired notifications`);
      return result.count;
    } catch (error) {
      logger.error('Error deleting expired notifications:', error);
      return 0;
    }
  }

  /**
   * Get notification statistics
   */
  async getNotificationStatistics(userId?: string): Promise<{
    total: number;
    unread: number;
    byType: Record<NotificationType, number>;
    byPriority: Record<NotificationPriority, number>;
    recentActivity: Array<{ date: string; count: number }>;
    deliveryStats: {
      totalSent: number;
      successfulDeliveries: number;
      failedDeliveries: number;
      averageDeliveryTime: number;
    };
  }> {
    try {
      const where = userId ? { userId } : {};
      
      const [total, unread, byType, byPriority, recentActivity, deliveryStats] = await Promise.all([
        prisma.notification.count({ where }),
        userId ? this.getUnreadCount(userId) : 0,
        this.getNotificationsByType(where),
        this.getNotificationsByPriority(where),
        this.getRecentNotificationActivity(where),
        this.getDeliveryStatistics(where)
      ]);

      return {
        total,
        unread,
        byType,
        byPriority,
        recentActivity,
        deliveryStats
      };
    } catch (error) {
      logger.error('Error getting notification statistics:', error);
      throw error;
    }
  }

  /**
   * Update user notification preferences
   */
  async updateNotificationPreferences(userId: string, preferences: Partial<NotificationPreferences>): Promise<void> {
    try {
      await prisma.userNotificationPreferences.upsert({
        where: { userId },
        update: preferences,
        create: {
          userId,
          ...preferences
        }
      });

      logger.info(`Notification preferences updated for user: ${userId}`);
    } catch (error) {
      logger.error('Error updating notification preferences:', error);
      throw error;
    }
  }

  /**
   * Get user notification preferences
   */
  async getUserNotificationPreferences(userId: string): Promise<NotificationPreferences> {
    try {
      const preferences = await prisma.userNotificationPreferences.findUnique({
        where: { userId }
      });

      if (preferences) {
        return preferences as NotificationPreferences;
      }

      // Return default preferences
      return {
        userId,
        email: true,
        push: true,
        sms: false,
        inApp: true,
        quietHours: {
          enabled: false,
          startTime: '22:00',
          endTime: '08:00',
          timezone: 'UTC'
        },
        frequency: 'immediate',
        categories: {
          SYSTEM: true,
          INTERACTION: true,
          SOCIAL: true,
          REMINDER: true,
          RECOMMENDATION: true,
          SECURITY: true
        },
        digestSettings: {
          enabled: false,
          frequency: 'daily',
          time: '09:00'
        }
      };
    } catch (error) {
      logger.error('Error getting user notification preferences:', error);
      throw error;
    }
  }

  /**
   * Process delayed notifications
   */
  async processDelayedNotifications(): Promise<number> {
    try {
      const delayedNotifications = await prisma.notification.findMany({
        where: {
          scheduledFor: {
            lte: new Date()
          },
          deliveredAt: null,
          isArchived: false
        },
        include: {
          user: {
            include: {
              notificationPreferences: true
            }
          }
        }
      });

      let processedCount = 0;
      for (const notification of delayedNotifications) {
        try {
          const preferences = notification.user.notificationPreferences;
          const channels = this.determineDeliveryChannels(
            { channels: notification.channels.map(ch => ({ type: ch as any })) },
            preferences
          );

          await this.sendNotification(notification, channels);
          processedCount++;
        } catch (error) {
          logger.error(`Error processing delayed notification ${notification.id}:`, error);
        }
      }

      logger.info(`Processed ${processedCount} delayed notifications`);
      return processedCount;
    } catch (error) {
      logger.error('Error processing delayed notifications:', error);
      return 0;
    }
  }

  /**
   * Generate notification digest
   */
  async generateNotificationDigest(userId: string, period: 'daily' | 'weekly'): Promise<NotificationDigest> {
    try {
      const startDate = new Date();
      if (period === 'daily') {
        startDate.setDate(startDate.getDate() - 1);
      } else {
        startDate.setDate(startDate.getDate() - 7);
      }

      const notifications = await prisma.notification.findMany({
        where: {
          userId,
          createdAt: { gte: startDate },
          isRead: false,
          isArchived: false
        },
        orderBy: { createdAt: 'desc' }
      });

      const summary = this.generateDigestSummary(notifications, period);

      const digest: NotificationDigest = {
        userId,
        period,
        notifications,
        summary,
        generatedAt: new Date()
      };

      // Send digest notification
      await this.createNotification({
        userId,
        type: 'SYSTEM',
        title: `${period.charAt(0).toUpperCase() + period.slice(1)} Notification Digest`,
        message: summary,
        priority: 'LOW',
        data: { digest }
      });

      return digest;
    } catch (error) {
      logger.error('Error generating notification digest:', error);
      throw error;
    }
  }

  // Private helper methods
  private determineDeliveryChannels(data: CreateNotificationData, preferences: NotificationPreferences): NotificationChannel[] {
    const channels: NotificationChannel[] = [];

    if (preferences.inApp) {
      channels.push({ type: 'in-app' });
    }

    if (preferences.email && data.channels?.some(ch => ch.type === 'email')) {
      channels.push({ type: 'email' });
    }

    if (preferences.push && data.channels?.some(ch => ch.type === 'push')) {
      channels.push({ type: 'push' });
    }

    if (preferences.sms && data.channels?.some(ch => ch.type === 'sms')) {
      channels.push({ type: 'sms' });
    }

    return channels;
  }

  private async sendNotification(notification: Notification, channels: NotificationChannel[]): Promise<void> {
    const deliveryPromises = channels.map(channel => this.deliverToChannel(notification, channel));
    
    try {
      await Promise.allSettled(deliveryPromises);
      
      // Update notification as delivered
      await prisma.notification.update({
        where: { id: notification.id },
        data: { deliveredAt: new Date() }
      });
    } catch (error) {
      logger.error(`Error sending notification ${notification.id}:`, error);
      
      // Increment retry count
      await this.incrementRetryCount(notification.id);
    }
  }

  private async deliverToChannel(notification: Notification, channel: NotificationChannel): Promise<NotificationDeliveryResult> {
    try {
      switch (channel.type) {
        case 'in-app':
          return { success: true, channel: 'in-app' };
        
        case 'email':
          return await this.sendEmailNotification(notification);
        
        case 'push':
          return await this.sendPushNotification(notification);
        
        case 'sms':
          return await this.sendSMSNotification(notification);
        
        default:
          return { success: false, channel: channel.type, error: 'Unsupported channel', retryCount: 0 };
      }
    } catch (error) {
      return {
        success: false,
        channel: channel.type,
        error: error.message,
        retryCount: 0
      };
    }
  }

  private async sendEmailNotification(notification: Notification): Promise<NotificationDeliveryResult> {
    if (!this.emailTransporter) {
      return { success: false, channel: 'email', error: 'Email transporter not configured', retryCount: 0 };
    }

    try {
      const user = await prisma.user.findUnique({ where: { id: notification.userId } });
      if (!user?.email) {
        return { success: false, channel: 'email', error: 'User email not found', retryCount: 0 };
      }

      const mailOptions = {
        from: config.EMAIL.FROM,
        to: user.email,
        subject: notification.title,
        html: this.generateEmailHTML(notification),
        text: notification.message
      };

      const result = await this.emailTransporter.sendMail(mailOptions);
      
      return {
        success: true,
        channel: 'email',
        messageId: result.messageId,
        retryCount: 0
      };
    } catch (error) {
      return {
        success: false,
        channel: 'email',
        error: error.message,
        retryCount: 0
      };
    }
  }

  private async sendPushNotification(notification: Notification): Promise<NotificationDeliveryResult> {
    // This would integrate with FCM, APNS, or similar push notification services
    // For now, return success
    return { success: true, channel: 'push', retryCount: 0 };
  }

  private async sendSMSNotification(notification: Notification): Promise<NotificationDeliveryResult> {
    // This would integrate with SMS services like Twilio
    // For now, return success
    return { success: true, channel: 'sms', retryCount: 0 };
  }

  private async sendRealTimeNotification(notification: Notification): Promise<void> {
    try {
      // Send to WebSocket/Server-Sent Events for real-time delivery
      const notificationData = {
        id: notification.id,
        type: notification.type,
        title: notification.title,
        message: notification.message,
        priority: notification.priority,
        createdAt: notification.createdAt,
        isRead: notification.isRead
      };

      // Publish to Redis for real-time delivery
      await redisManager.publish(`notifications:${notification.userId}`, JSON.stringify(notificationData));
      
      logger.info(`Real-time notification sent: ${notification.id}`);
    } catch (error) {
      logger.error('Error sending real-time notification:', error);
    }
  }

  private async queueDelayedNotification(notification: Notification, channels: NotificationChannel[]): Promise<void> {
    try {
      // Store in Redis for delayed processing
      const delayedData = {
        notificationId: notification.id,
        channels: channels.map(ch => ch.type),
        scheduledFor: notification.scheduledFor
      };

      await redisManager.set(
        `delayed_notification:${notification.id}`,
        JSON.stringify(delayedData),
        Math.floor((notification.scheduledFor!.getTime() - Date.now()) / 1000)
      );

      logger.info(`Notification queued for delayed delivery: ${notification.id}`);
    } catch (error) {
      logger.error('Error queuing delayed notification:', error);
    }
  }

  private isInQuietHours(quietHours: NotificationPreferences['quietHours']): boolean {
    if (!quietHours.enabled) return false;

    const now = new Date();
    const currentTime = now.getHours() * 60 + now.getMinutes();
    
    const [startHour, startMinute] = quietHours.startTime.split(':').map(Number);
    const [endHour, endMinute] = quietHours.endTime.split(':').map(Number);
    
    const startTime = startHour * 60 + startMinute;
    const endTime = endHour * 60 + endMinute;

    if (startTime <= endTime) {
      return currentTime >= startTime && currentTime <= endTime;
    } else {
      // Crosses midnight
      return currentTime >= startTime || currentTime <= endTime;
    }
  }

  private getNextDeliveryTime(quietHours: NotificationPreferences['quietHours']): Date {
    const now = new Date();
    const [endHour, endMinute] = quietHours.endTime.split(':').map(Number);
    
    const nextDelivery = new Date(now);
    nextDelivery.setHours(endHour, endMinute, 0, 0);
    
    if (nextDelivery <= now) {
      nextDelivery.setDate(nextDelivery.getDate() + 1);
    }
    
    return nextDelivery;
  }

  private getDefaultExpiry(): Date {
    const expiry = new Date();
    expiry.setDate(expiry.getDate() + 30); // 30 days
    return expiry;
  }

  private async getUnreadCount(userId: string): Promise<number> {
    try {
      const cached = await redisManager.get(`unread_count:${userId}`);
      if (cached) {
        return parseInt(cached);
      }

      const count = await prisma.notification.count({
        where: { userId, isRead: false, isArchived: false }
      });

      await redisManager.set(`unread_count:${userId}`, count.toString(), this.CACHE_TTL);
      return count;
    } catch (error) {
      logger.error('Error getting unread count:', error);
      return 0;
    }
  }

  private async updateUnreadCount(userId: string): Promise<void> {
    try {
      const count = await prisma.notification.count({
        where: { userId, isRead: false, isArchived: false }
      });

      await redisManager.set(`unread_count:${userId}`, count.toString(), this.CACHE_TTL);
    } catch (error) {
      logger.error('Error updating unread count:', error);
    }
  }

  private async incrementRetryCount(notificationId: string): Promise<void> {
    try {
      await prisma.notification.update({
        where: { id: notificationId },
        data: {
          retryCount: { increment: 1 },
          lastAttemptedAt: new Date()
        }
      });
    } catch (error) {
      logger.error('Error incrementing retry count:', error);
    }
  }

  private async getNotificationsByType(where: Prisma.NotificationWhereInput): Promise<Record<NotificationType, number>> {
    const result = await prisma.notification.groupBy({
      by: ['type'],
      where,
      _count: { id: true }
    });

    const byType: Record<NotificationType, number> = {} as any;
    result.forEach(item => {
      byType[item.type] = item._count.id;
    });

    return byType;
  }

  private async getNotificationsByPriority(where: Prisma.NotificationWhereInput): Promise<Record<NotificationPriority, number>> {
    const result = await prisma.notification.groupBy({
      by: ['priority'],
      where,
      _count: { id: true }
    });

    const byPriority: Record<NotificationPriority, number> = {} as any;
    result.forEach(item => {
      byPriority[item.priority] = item._count.id;
    });

    return byPriority;
  }

  private async getRecentNotificationActivity(where: Prisma.NotificationWhereInput): Promise<Array<{ date: string; count: number }>> {
    const result = await prisma.notification.groupBy({
      by: ['createdAt'],
      where: {
        ...where,
        createdAt: {
          gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) // Last 7 days
        }
      },
      _count: { id: true }
    });

    return result.map(item => ({
      date: item.createdAt.toISOString().split('T')[0],
      count: item._count.id
    }));
  }

  private async getDeliveryStatistics(where: Prisma.NotificationWhereInput): Promise<{
    totalSent: number;
    successfulDeliveries: number;
    failedDeliveries: number;
    averageDeliveryTime: number;
  }> {
    const notifications = await prisma.notification.findMany({
      where: { ...where, deliveredAt: { not: null } },
      select: {
        createdAt: true,
        deliveredAt: true
      }
    });

    const totalSent = notifications.length;
    const successfulDeliveries = notifications.filter(n => n.deliveredAt).length;
    const failedDeliveries = totalSent - successfulDeliveries;

    let totalDeliveryTime = 0;
    let validDeliveries = 0;

    notifications.forEach(notification => {
      if (notification.deliveredAt) {
        totalDeliveryTime += notification.deliveredAt.getTime() - notification.createdAt.getTime();
        validDeliveries++;
      }
    });

    const averageDeliveryTime = validDeliveries > 0 ? totalDeliveryTime / validDeliveries : 0;

    return {
      totalSent,
      successfulDeliveries,
      failedDeliveries,
      averageDeliveryTime
    };
  }

  private generateDigestSummary(notifications: Notification[], period: string): string {
    const typeCounts: Record<string, number> = {};
    notifications.forEach(notification => {
      typeCounts[notification.type] = (typeCounts[notification.type] || 0) + 1;
    });

    const summary = [`You have ${notifications.length} unread notifications from the past ${period}:`];
    
    Object.entries(typeCounts).forEach(([type, count]) => {
      summary.push(`• ${count} ${type.toLowerCase()} notifications`);
    });

    return summary.join('\n');
  }

  private generateEmailHTML(notification: Notification): string {
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>${notification.title}</title>
        </head>
        <body>
          <div style="max-width: 600px; margin: 0 auto; padding: 20px; font-family: Arial, sans-serif;">
            <h2 style="color: #333;">${notification.title}</h2>
            <p style="color: #666; line-height: 1.6;">${notification.message}</p>
            <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
            <p style="color: #999; font-size: 12px;">
              Sent on ${notification.createdAt.toLocaleDateString()}
            </p>
          </div>
        </body>
      </html>
    `;
  }

  // Template management methods
  getNotificationTemplates(): NotificationTemplate[] {
    return Array.from(this.templates.values());
  }

  addNotificationTemplate(template: NotificationTemplate): void {
    this.templates.set(template.id, template);
  }

  removeNotificationTemplate(templateId: string): boolean {
    return this.templates.delete(templateId);
  }

  getNotificationTemplate(templateId: string): NotificationTemplate | undefined {
    return this.templates.get(templateId);
  }

  /**
   * Clear notification service cache
   */
  async clearCache(): Promise<void> {
    try {
      const keys = await redisManager.keys('notification:*');
      const unreadKeys = await redisManager.keys('unread_count:*');
      const delayedKeys = await redisManager.keys('delayed_notification:*');
      
      const allKeys = [...keys, ...unreadKeys, ...delayedKeys];
      
      if (allKeys.length > 0) {
        await Promise.all(allKeys.map(key => redisManager.del(key)));
        logger.info(`Cleared ${allKeys.length} notification service cache keys`);
      }
    } catch (error) {
      logger.error('Error clearing notification service cache:', error);
    }
  }
}

export const enhancedNotificationService = new EnhancedNotificationService();
export default enhancedNotificationService;
