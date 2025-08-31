import { PrismaClient, Prisma, Notification, NotificationType } from '@prisma/client';
import { redisManager } from '../config/redis';
import { logger } from '../config/logger';
import { config } from '../config/environment';

const prisma = new PrismaClient();

export interface CreateNotificationData {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  data?: Record<string, any>;
  priority?: 'low' | 'medium' | 'high';
  expiresAt?: Date;
  relatedId?: string;
  relatedType?: string;
}

export interface NotificationFilters {
  userId?: string;
  type?: NotificationType;
  isRead?: boolean;
  priority?: 'low' | 'medium' | 'high';
  startDate?: Date;
  endDate?: Date;
}

export interface NotificationPreferences {
  email: boolean;
  push: boolean;
  inApp: boolean;
  types: NotificationType[];
  frequency: 'immediate' | 'hourly' | 'daily' | 'weekly';
  quietHours: {
    enabled: boolean;
    start: string; // HH:mm format
    end: string; // HH:mm format
    timezone: string;
  };
}

export interface NotificationTemplate {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  variables: string[];
  priority: 'low' | 'medium' | 'high';
}

export class NotificationService {
  private templates: Map<string, NotificationTemplate> = new Map();

  constructor() {
    this.initializeTemplates();
  }

  /**
   * Initialize notification templates
   */
  private initializeTemplates(): void {
    this.templates.set('review_like', {
      id: 'review_like',
      type: 'REVIEW_LIKE',
      title: 'Your review got a like!',
      message: '{{userName}} liked your review of "{{bookTitle}}"',
      variables: ['userName', 'bookTitle'],
      priority: 'low'
    });

    this.templates.set('new_comment', {
      id: 'new_comment',
      type: 'NEW_COMMENT',
      title: 'New comment on your review',
      message: '{{userName}} commented on your review of "{{bookTitle}}"',
      variables: ['userName', 'bookTitle'],
      priority: 'medium'
    });

    this.templates.set('book_recommendation', {
      id: 'book_recommendation',
      type: 'BOOK_RECOMMENDATION',
      title: 'New book recommendation',
      message: 'We think you\'ll love "{{bookTitle}}" by {{author}}',
      variables: ['bookTitle', 'author'],
      priority: 'low'
    });

    this.templates.set('friend_activity', {
      id: 'friend_activity',
      type: 'FRIEND_ACTIVITY',
      title: 'Friend activity',
      message: '{{userName}} {{action}} "{{bookTitle}}"',
      variables: ['userName', 'action', 'bookTitle'],
      priority: 'low'
    });

    this.templates.set('reading_reminder', {
      id: 'reading_reminder',
      type: 'READING_REMINDER',
      title: 'Reading reminder',
      message: 'Don\'t forget to continue reading "{{bookTitle}}"',
      variables: ['bookTitle'],
      priority: 'medium'
    });

    this.templates.set('achievement_unlocked', {
      id: 'achievement_unlocked',
      type: 'ACHIEVEMENT',
      title: 'Achievement unlocked!',
      message: 'Congratulations! You\'ve earned the "{{achievementName}}" badge',
      variables: ['achievementName'],
      priority: 'high'
    });

    this.templates.set('system_update', {
      id: 'system_update',
      type: 'SYSTEM',
      title: 'System update',
      message: '{{message}}',
      variables: ['message'],
      priority: 'medium'
    });
  }

  /**
   * Create a notification
   */
  async createNotification(data: CreateNotificationData): Promise<Notification> {
    try {
      // Check user notification preferences
      const preferences = await this.getUserNotificationPreferences(data.userId);
      
      if (!preferences.inApp) {
        logger.debug(`In-app notifications disabled for user ${data.userId}`);
        return {} as Notification; // Return empty object if disabled
      }

      // Check quiet hours
      if (this.isInQuietHours(preferences.quietHours)) {
        logger.debug(`Notification delayed due to quiet hours for user ${data.userId}`);
        // Store for later delivery
        await this.storeDelayedNotification(data, preferences.quietHours);
        return {} as Notification;
      }

      // Create notification
      const notification = await prisma.notification.create({
        data: {
          userId: data.userId,
          type: data.type,
          title: data.title,
          message: data.message,
          data: data.data || {},
          priority: data.priority || 'medium',
          expiresAt: data.expiresAt || this.getDefaultExpiry(),
          relatedId: data.relatedId,
          relatedType: data.relatedType,
          isRead: false,
          createdAt: new Date()
        }
      });

      // Send real-time notification
      await this.sendRealTimeNotification(notification);

      // Send email notification if enabled
      if (preferences.email) {
        await this.sendEmailNotification(notification, preferences);
      }

      // Send push notification if enabled
      if (preferences.push) {
        await this.sendPushNotification(notification, preferences);
      }

      // Cache user's unread count
      await this.updateUnreadCount(data.userId);

      logger.debug(`Notification created: ${notification.id} for user ${data.userId}`);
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
    try {
      const template = this.templates.get(templateId);
      if (!template) {
        throw new Error(`Template ${templateId} not found`);
      }

      // Replace variables in template
      let title = template.title;
      let message = template.message;

      template.variables.forEach(variable => {
        const value = variables[variable];
        if (value) {
          title = title.replace(`{{${variable}}}`, value);
          message = message.replace(`{{${variable}}}`, value);
        }
      });

      // Create notification data
      const notificationData: CreateNotificationData = {
        userId,
        type: template.type,
        title,
        message,
        data: { ...variables, ...additionalData },
        priority: template.priority
      };

      return await this.createNotification(notificationData);
    } catch (error) {
      logger.error('Error creating notification from template:', error);
      throw error;
    }
  }

  /**
   * Get user notifications
   */
  async getUserNotifications(
    userId: string,
    filters: NotificationFilters = {},
    page: number = 1,
    limit: number = 20
  ): Promise<{
    notifications: Notification[];
    total: number;
    page: number;
    totalPages: number;
    unreadCount: number;
  }> {
    try {
      const where: Prisma.NotificationWhereInput = { userId };

      // Apply filters
      if (filters.type) where.type = filters.type;
      if (filters.isRead !== undefined) where.isRead = filters.isRead;
      if (filters.priority) where.priority = filters.priority;
      if (filters.startDate || filters.endDate) {
        where.createdAt = {};
        if (filters.startDate) where.createdAt.gte = filters.startDate;
        if (filters.endDate) where.createdAt.lte = filters.endDate;
      }

      const [notifications, total, unreadCount] = await Promise.all([
        prisma.notification.findMany({
          where,
          orderBy: [
            { priority: 'desc' },
            { createdAt: 'desc' }
          ],
          skip: (page - 1) * limit,
          take: limit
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
      await prisma.notification.updateMany({
        where: {
          id: notificationId,
          userId
        },
        data: {
          isRead: true,
          readAt: new Date()
        }
      });

      // Update unread count
      await this.updateUnreadCount(userId);

      logger.debug(`Notification ${notificationId} marked as read by user ${userId}`);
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
        where: {
          userId,
          isRead: false
        },
        data: {
          isRead: true,
          readAt: new Date()
        }
      });

      // Update unread count
      await this.updateUnreadCount(userId);

      logger.debug(`All notifications marked as read for user ${userId}`);
    } catch (error) {
      logger.error('Error marking all notifications as read:', error);
      throw error;
    }
  }

  /**
   * Delete notification
   */
  async deleteNotification(notificationId: string, userId: string): Promise<void> {
    try {
      await prisma.notification.deleteMany({
        where: {
          id: notificationId,
          userId
        }
      });

      // Update unread count
      await this.updateUnreadCount(userId);

      logger.debug(`Notification ${notificationId} deleted by user ${userId}`);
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
      throw error;
    }
  }

  /**
   * Get notification statistics
   */
  async getNotificationStatistics(userId?: string): Promise<{
    total: number;
    unread: number;
    byType: Record<NotificationType, number>;
    byPriority: Record<string, number>;
    recentActivity: Array<{ date: string; count: number }>;
  }> {
    try {
      const where: Prisma.NotificationWhereInput = {};
      if (userId) where.userId = userId;

      const [total, unread, byType, byPriority, recentActivity] = await Promise.all([
        prisma.notification.count({ where }),
        prisma.notification.count({ where: { ...where, isRead: false } }),
        this.getNotificationsByType(where),
        this.getNotificationsByPriority(where),
        this.getRecentNotificationActivity(where)
      ]);

      return {
        total,
        unread,
        byType,
        byPriority,
        recentActivity
      };
    } catch (error) {
      logger.error('Error getting notification statistics:', error);
      throw error;
    }
  }

  /**
   * Update user notification preferences
   */
  async updateNotificationPreferences(
    userId: string,
    preferences: Partial<NotificationPreferences>
  ): Promise<void> {
    try {
      const cacheKey = `notification_preferences:${userId}`;
      
      // Update in database (assuming user table has notification preferences)
      await prisma.user.update({
        where: { id: userId },
        data: {
          notificationPreferences: preferences
        }
      });

      // Update cache
      await redisManager.set(cacheKey, JSON.stringify(preferences), 3600);

      logger.debug(`Notification preferences updated for user ${userId}`);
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
      const cacheKey = `notification_preferences:${userId}`;
      
      // Try cache first
      const cached = await redisManager.get(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }

      // Get from database
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { notificationPreferences: true }
      });

      const preferences: NotificationPreferences = user?.notificationPreferences || {
        email: true,
        push: true,
        inApp: true,
        types: Object.values(NotificationType),
        frequency: 'immediate',
        quietHours: {
          enabled: false,
          start: '22:00',
          end: '08:00',
          timezone: 'UTC'
        }
      };

      // Cache preferences
      await redisManager.set(cacheKey, JSON.stringify(preferences), 3600);

      return preferences;
    } catch (error) {
      logger.error('Error getting user notification preferences:', error);
      // Return default preferences
      return {
        email: true,
        push: true,
        inApp: true,
        types: Object.values(NotificationType),
        frequency: 'immediate',
        quietHours: {
          enabled: false,
          start: '22:00',
          end: '08:00',
          timezone: 'UTC'
        }
      };
    }
  }

  /**
   * Send real-time notification
   */
  private async sendRealTimeNotification(notification: Notification): Promise<void> {
    try {
      // This would integrate with WebSocket or Server-Sent Events
      // For now, just log the action
      logger.debug(`Real-time notification sent: ${notification.id}`);
      
      // Store in Redis for real-time delivery
      const channel = `notifications:${notification.userId}`;
      await redisManager.set(channel, JSON.stringify(notification), 60); // 1 minute TTL
    } catch (error) {
      logger.error('Error sending real-time notification:', error);
    }
  }

  /**
   * Send email notification
   */
  private async sendEmailNotification(
    notification: Notification,
    preferences: NotificationPreferences
  ): Promise<void> {
    try {
      // This would integrate with email service (SendGrid, AWS SES, etc.)
      // For now, just log the action
      logger.debug(`Email notification queued: ${notification.id}`);
      
      // Store in Redis for email queue
      const emailQueue = 'email_notifications';
      await redisManager.set(`${emailQueue}:${notification.id}`, JSON.stringify(notification), 86400); // 24 hours TTL
    } catch (error) {
      logger.error('Error queuing email notification:', error);
    }
  }

  /**
   * Send push notification
   */
  private async sendPushNotification(
    notification: Notification,
    preferences: NotificationPreferences
  ): Promise<void> {
    try {
      // This would integrate with push notification service (Firebase, OneSignal, etc.)
      // For now, just log the action
      logger.debug(`Push notification queued: ${notification.id}`);
      
      // Store in Redis for push queue
      const pushQueue = 'push_notifications';
      await redisManager.set(`${pushQueue}:${notification.id}`, JSON.stringify(notification), 86400); // 24 hours TTL
    } catch (error) {
      logger.error('Error queuing push notification:', error);
    }
  }

  /**
   * Store delayed notification for later delivery
   */
  private async storeDelayedNotification(
    data: CreateNotificationData,
    quietHours: NotificationPreferences['quietHours']
  ): Promise<void> {
    try {
      const delayedKey = `delayed_notifications:${data.userId}`;
      const delayedNotifications = await redisManager.get(delayedKey);
      
      const notifications = delayedNotifications ? JSON.parse(delayedNotifications) : [];
      notifications.push({
        ...data,
        scheduledFor: this.getNextDeliveryTime(quietHours)
      });
      
      await redisManager.set(delayedKey, JSON.stringify(notifications), 86400); // 24 hours TTL
      logger.debug(`Delayed notification stored for user ${data.userId}`);
    } catch (error) {
      logger.error('Error storing delayed notification:', error);
    }
  }

  /**
   * Check if current time is in quiet hours
   */
  private isInQuietHours(quietHours: NotificationPreferences['quietHours']): boolean {
    if (!quietHours.enabled) return false;

    try {
      const now = new Date();
      const currentTime = now.toLocaleTimeString('en-US', { 
        hour12: false, 
        timeZone: quietHours.timezone 
      });
      
      const start = quietHours.start;
      const end = quietHours.end;
      
      if (start <= end) {
        // Same day (e.g., 08:00 to 22:00)
        return currentTime >= start && currentTime <= end;
      } else {
        // Overnight (e.g., 22:00 to 08:00)
        return currentTime >= start || currentTime <= end;
      }
    } catch (error) {
      logger.error('Error checking quiet hours:', error);
      return false;
    }
  }

  /**
   * Get next delivery time after quiet hours
   */
  private getNextDeliveryTime(quietHours: NotificationPreferences['quietHours']): Date {
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    // Set to start of quiet hours end time
    const [hours, minutes] = quietHours.end.split(':').map(Number);
    tomorrow.setHours(hours, minutes, 0, 0);
    
    return tomorrow;
  }

  /**
   * Get default expiry time for notifications
   */
  private getDefaultExpiry(): Date {
    const expiry = new Date();
    expiry.setDate(expiry.getDate() + 30); // 30 days from now
    return expiry;
  }

  /**
   * Get unread count for user
   */
  private async getUnreadCount(userId: string): Promise<number> {
    try {
      const cacheKey = `unread_count:${userId}`;
      
      // Try cache first
      const cached = await redisManager.get(cacheKey);
      if (cached) {
        return parseInt(cached);
      }

      // Get from database
      const count = await prisma.notification.count({
        where: {
          userId,
          isRead: false
        }
      });

      // Cache for 5 minutes
      await redisManager.set(cacheKey, count.toString(), 300);

      return count;
    } catch (error) {
      logger.error('Error getting unread count:', error);
      return 0;
    }
  }

  /**
   * Update unread count cache
   */
  private async updateUnreadCount(userId: string): Promise<void> {
    try {
      const cacheKey = `unread_count:${userId}`;
      await redisManager.del(cacheKey);
    } catch (error) {
      logger.error('Error updating unread count cache:', error);
    }
  }

  /**
   * Get notifications grouped by type
   */
  private async getNotificationsByType(where: Prisma.NotificationWhereInput): Promise<Record<NotificationType, number>> {
    try {
      const results = await prisma.notification.groupBy({
        by: ['type'],
        where,
        _count: { type: true }
      });

      const byType: Record<NotificationType, number> = {} as Record<NotificationType, number>;
      Object.values(NotificationType).forEach(type => {
        byType[type] = 0;
      });

      results.forEach(result => {
        byType[result.type] = result._count.type;
      });

      return byType;
    } catch (error) {
      logger.error('Error getting notifications by type:', error);
      return {} as Record<NotificationType, number>;
    }
  }

  /**
   * Get notifications grouped by priority
   */
  private async getNotificationsByPriority(where: Prisma.NotificationWhereInput): Promise<Record<string, number>> {
    try {
      const results = await prisma.notification.groupBy({
        by: ['priority'],
        where,
        _count: { priority: true }
      });

      const byPriority: Record<string, number> = { low: 0, medium: 0, high: 0 };

      results.forEach(result => {
        byPriority[result.priority] = result._count.priority;
      });

      return byPriority;
    } catch (error) {
      logger.error('Error getting notifications by priority:', error);
      return { low: 0, medium: 0, high: 0 };
    }
  }

  /**
   * Get recent notification activity
   */
  private async getRecentNotificationActivity(where: Prisma.NotificationWhereInput): Promise<Array<{ date: string; count: number }>> {
    try {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - 7); // Last 7 days

      const results = await prisma.notification.groupBy({
        by: ['createdAt'],
        where: {
          ...where,
          createdAt: { gte: startDate }
        },
        _count: { createdAt: true }
      });

      // Group by date
      const activityByDate: Record<string, number> = {};
      results.forEach(result => {
        const date = result.createdAt.toISOString().split('T')[0];
        activityByDate[date] = (activityByDate[date] || 0) + result._count.createdAt;
      });

      // Fill missing dates with 0
      const activity: Array<{ date: string; count: number }> = [];
      for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        const dateStr = date.toISOString().split('T')[0];
        activity.push({
          date: dateStr,
          count: activityByDate[dateStr] || 0
        });
      }

      return activity;
    } catch (error) {
      logger.error('Error getting recent notification activity:', error);
      return [];
    }
  }

  /**
   * Process delayed notifications
   */
  async processDelayedNotifications(): Promise<number> {
    try {
      let processedCount = 0;
      const users = await prisma.user.findMany({
        select: { id: true }
      });

      for (const user of users) {
        const delayedKey = `delayed_notifications:${user.id}`;
        const delayedNotifications = await redisManager.get(delayedKey);
        
        if (delayedNotifications) {
          const notifications = JSON.parse(delayedNotifications);
          const now = new Date();
          const readyToSend = notifications.filter((n: any) => new Date(n.scheduledFor) <= now);
          
          if (readyToSend.length > 0) {
            for (const notification of readyToSend) {
              await this.createNotification(notification);
              processedCount++;
            }
            
            // Remove processed notifications
            const remaining = notifications.filter((n: any) => new Date(n.scheduledFor) > now);
            if (remaining.length > 0) {
              await redisManager.set(delayedKey, JSON.stringify(remaining), 86400);
            } else {
              await redisManager.del(delayedKey);
            }
          }
        }
      }

      if (processedCount > 0) {
        logger.info(`Processed ${processedCount} delayed notifications`);
      }

      return processedCount;
    } catch (error) {
      logger.error('Error processing delayed notifications:', error);
      return 0;
    }
  }

  /**
   * Get notification templates
   */
  getNotificationTemplates(): NotificationTemplate[] {
    return Array.from(this.templates.values());
  }

  /**
   * Add custom notification template
   */
  addNotificationTemplate(template: NotificationTemplate): void {
    this.templates.set(template.id, template);
    logger.debug(`Custom notification template added: ${template.id}`);
  }

  /**
   * Remove notification template
   */
  removeNotificationTemplate(templateId: string): boolean {
    const removed = this.templates.delete(templateId);
    if (removed) {
      logger.debug(`Notification template removed: ${templateId}`);
    }
    return removed;
  }
}

export const notificationService = new NotificationService();
export default notificationService;
