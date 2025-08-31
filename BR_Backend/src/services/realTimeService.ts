import { PrismaClient } from '@prisma/client';
import { redisManager } from '../config/redis';
import { logger } from '../config/logger';
import { config } from '../config/environment';
import { EventEmitter } from 'events';
import { v4 as uuidv4 } from 'uuid';

const prisma = new PrismaClient();

export interface WebSocketConnection {
  id: string;
  userId: string;
  sessionId: string;
  connectionId: string;
  status: 'connected' | 'disconnected' | 'reconnecting' | 'error';
  metadata: ConnectionMetadata;
  subscriptions: string[];
  lastActivity: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface ConnectionMetadata {
  userAgent: string;
  ipAddress: string;
  location: string;
  device: string;
  browser: string;
  os: string;
  version: string;
  capabilities: {
    websocket: boolean;
    sse: boolean;
    longPolling: boolean;
    compression: boolean;
    encryption: boolean;
  };
  preferences: {
    notifications: boolean;
    realTimeUpdates: boolean;
    collaborativeFeatures: boolean;
    autoReconnect: boolean;
  };
}

export interface RealTimeChannel {
  id: string;
  name: string;
  description: string;
  type: 'public' | 'private' | 'direct' | 'room';
  participants: string[];
  moderators: string[];
  configuration: ChannelConfiguration;
  status: 'active' | 'inactive' | 'archived' | 'deleted';
  metrics: ChannelMetrics;
  createdAt: Date;
  updatedAt: Date;
}

export interface ChannelConfiguration {
  maxParticipants: number;
  allowAnonymous: boolean;
  requireAuthentication: boolean;
  moderation: {
    enabled: boolean;
    autoModeration: boolean;
    profanityFilter: boolean;
    spamProtection: boolean;
  };
  features: {
    chat: boolean;
    voice: boolean;
    video: boolean;
    screenSharing: boolean;
    fileSharing: boolean;
    collaborativeEditing: boolean;
  };
  security: {
    encryption: boolean;
    rateLimiting: boolean;
    contentFiltering: boolean;
    accessControl: boolean;
  };
}

export interface ChannelMetrics {
  participants: {
    current: number;
    peak: number;
    total: number;
  };
  messages: {
    total: number;
    today: number;
    rate: number; // messages per minute
  };
  activity: {
    lastMessage: Date;
    lastActivity: Date;
    averageSessionTime: number; // minutes
  };
  performance: {
    averageLatency: number; // ms
    messageDeliveryRate: number; // percentage
    errorRate: number; // percentage
  };
  lastUpdated: Date;
}

export interface RealTimeMessage {
  id: string;
  channelId: string;
  senderId: string;
  type: 'text' | 'image' | 'file' | 'system' | 'notification' | 'action';
  content: any;
  metadata: MessageMetadata;
  status: 'sent' | 'delivered' | 'read' | 'failed' | 'deleted';
  recipients: string[];
  createdAt: Date;
  deliveredAt?: Date;
  readAt?: Date;
}

export interface MessageMetadata {
  replyTo?: string;
  mentions: string[];
  hashtags: string[];
  attachments: Attachment[];
  reactions: Reaction[];
  flags: string[];
  priority: 'low' | 'normal' | 'high' | 'urgent';
  encryption: boolean;
  compression: boolean;
}

export interface Attachment {
  id: string;
  type: 'image' | 'file' | 'link' | 'embed';
  url: string;
  filename: string;
  size: number; // bytes
  mimeType: string;
  thumbnail?: string;
  metadata: Record<string, any>;
}

export interface Reaction {
  id: string;
  emoji: string;
  userId: string;
  timestamp: Date;
}

export interface RealTimeNotification {
  id: string;
  userId: string;
  type: 'message' | 'mention' | 'like' | 'comment' | 'follow' | 'system' | 'alert';
  title: string;
  message: string;
  data: Record<string, any>;
  priority: 'low' | 'normal' | 'high' | 'urgent';
  status: 'unread' | 'read' | 'archived' | 'deleted';
  delivery: {
    method: 'push' | 'email' | 'sms' | 'in_app';
    status: 'pending' | 'sent' | 'delivered' | 'failed';
    attempts: number;
    lastAttempt?: Date;
  };
  actions: NotificationAction[];
  expiresAt?: Date;
  createdAt: Date;
  readAt?: Date;
}

export interface NotificationAction {
  id: string;
  label: string;
  action: string;
  url?: string;
  data?: Record<string, any>;
  style: 'primary' | 'secondary' | 'danger' | 'success';
}

export interface LiveUpdate {
  id: string;
  type: 'book_review' | 'user_activity' | 'system_status' | 'content_update' | 'trending';
  title: string;
  description: string;
  data: Record<string, any>;
  priority: 'low' | 'normal' | 'high' | 'urgent';
  visibility: 'public' | 'private' | 'subscribers' | 'followers';
  recipients: string[];
  status: 'draft' | 'published' | 'archived' | 'deleted';
  publishedAt?: Date;
  expiresAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface CollaborativeSession {
  id: string;
  name: string;
  description: string;
  type: 'document' | 'review' | 'discussion' | 'brainstorming';
  participants: CollaborativeParticipant[];
  documents: CollaborativeDocument[];
  status: 'active' | 'paused' | 'completed' | 'archived';
  configuration: CollaborationConfiguration;
  metrics: CollaborationMetrics;
  createdAt: Date;
  startedAt?: Date;
  completedAt?: Date;
  updatedAt: Date;
}

export interface CollaborativeParticipant {
  id: string;
  userId: string;
  role: 'owner' | 'editor' | 'viewer' | 'commenter';
  permissions: string[];
  status: 'online' | 'offline' | 'away' | 'busy';
  lastActivity: Date;
  joinedAt: Date;
}

export interface CollaborativeDocument {
  id: string;
  name: string;
  type: 'text' | 'markdown' | 'html' | 'json' | 'binary';
  content: any;
  version: number;
  changes: DocumentChange[];
  collaborators: string[];
  lastModified: Date;
  createdAt: Date;
}

export interface DocumentChange {
  id: string;
  userId: string;
  type: 'insert' | 'delete' | 'update' | 'move' | 'format';
  position: number;
  content: any;
  metadata: Record<string, any>;
  timestamp: Date;
}

export interface CollaborationConfiguration {
  realTimeEditing: boolean;
  conflictResolution: 'manual' | 'automatic' | 'last_write_wins';
  versionControl: boolean;
  autoSave: boolean;
  backup: boolean;
  permissions: {
    allowComments: boolean;
    allowSuggestions: boolean;
    allowTrackChanges: boolean;
    requireApproval: boolean;
  };
  features: {
    chat: boolean;
    voice: boolean;
    video: boolean;
    screenSharing: boolean;
    whiteboard: boolean;
  };
}

export interface CollaborationMetrics {
  participants: {
    current: number;
    total: number;
    active: number;
  };
  activity: {
    edits: number;
    comments: number;
    suggestions: number;
    conflicts: number;
  };
  performance: {
    averageResponseTime: number; // ms
    syncLatency: number; // ms
    errorRate: number; // percentage
  };
  engagement: {
    averageSessionTime: number; // minutes
    participationRate: number; // percentage
    collaborationScore: number; // 0-100
  };
  lastUpdated: Date;
}

export interface RealTimeEvent {
  id: string;
  type: string;
  source: string;
  data: any;
  metadata: Record<string, any>;
  timestamp: Date;
  processed: boolean;
  processedAt?: Date;
}

export interface EventSubscription {
  id: string;
  userId: string;
  eventType: string;
  filters: Record<string, any>;
  delivery: {
    method: 'websocket' | 'sse' | 'webhook' | 'email';
    endpoint?: string;
    headers?: Record<string, string>;
  };
  status: 'active' | 'inactive' | 'error';
  createdAt: Date;
  updatedAt: Date;
}

export interface RealTimeConfig {
  enabled: boolean;
  websocket: {
    enabled: boolean;
    port: number;
    path: string;
    maxConnections: number;
    heartbeat: number; // seconds
  };
  channels: {
    maxParticipants: number;
    maxChannels: number;
    autoCleanup: boolean;
  };
  notifications: {
    enabled: boolean;
    maxRetries: number;
    retryDelay: number; // seconds
    expiration: number; // days
  };
  collaboration: {
    enabled: boolean;
    maxDocuments: number;
    maxCollaborators: number;
    autoSave: boolean;
  };
  security: {
    encryption: boolean;
    authentication: boolean;
    rateLimiting: boolean;
    contentFiltering: boolean;
  };
}

export class RealTimeService extends EventEmitter {
  private readonly CACHE_TTL = 1800; // 30 minutes
  private readonly REAL_TIME_CACHE_PREFIX = 'real_time:';
  private config: RealTimeConfig;
  private connections: Map<string, WebSocketConnection>;
  private channels: Map<string, RealTimeChannel>;
  private messages: Map<string, RealTimeMessage[]>;
  private notifications: Map<string, RealTimeNotification>;
  private liveUpdates: Map<string, LiveUpdate>;
  private collaborativeSessions: Map<string, CollaborativeSession>;
  private events: Map<string, RealTimeEvent[]>;
  private subscriptions: Map<string, EventSubscription>;
  private metricsUpdateInterval?: NodeJS.Timeout;

  constructor() {
    super();
    this.config = this.getDefaultConfig();
    this.connections = new Map();
    this.channels = new Map();
    this.messages = new Map();
    this.notifications = new Map();
    this.liveUpdates = new Map();
    this.collaborativeSessions = new Map();
    this.events = new Map();
    this.subscriptions = new Map();
    
    this.initializeDefaultChannels();
    this.initializeDefaultLiveUpdates();
    this.initializeDefaultCollaborativeSessions();
    this.startMetricsUpdate();
  }

  private getDefaultConfig(): RealTimeConfig {
    return {
      enabled: true,
      websocket: {
        enabled: true,
        port: 8081,
        path: '/ws',
        maxConnections: 10000,
        heartbeat: 30, // 30 seconds
      },
      channels: {
        maxParticipants: 1000,
        maxChannels: 100,
        autoCleanup: true,
      },
      notifications: {
        enabled: true,
        maxRetries: 3,
        retryDelay: 60, // 60 seconds
        expiration: 30, // 30 days
      },
      collaboration: {
        enabled: true,
        maxDocuments: 100,
        maxCollaborators: 50,
        autoSave: true,
      },
      security: {
        encryption: true,
        authentication: true,
        rateLimiting: true,
        contentFiltering: true,
      },
    };
  }

  private initializeDefaultChannels(): void {
    const defaultChannels: RealTimeChannel[] = [
      {
        id: 'general-chat',
        name: 'General Chat',
        description: 'General discussion channel for all users',
        type: 'public',
        participants: [],
        moderators: ['admin-1', 'admin-2'],
        configuration: {
          maxParticipants: 1000,
          allowAnonymous: false,
          requireAuthentication: true,
          moderation: {
            enabled: true,
            autoModeration: true,
            profanityFilter: true,
            spamProtection: true,
          },
          features: {
            chat: true,
            voice: false,
            video: false,
            screenSharing: false,
            fileSharing: true,
            collaborativeEditing: false,
          },
          security: {
            encryption: true,
            rateLimiting: true,
            contentFiltering: true,
            accessControl: true,
          },
        },
        status: 'active',
        metrics: {
          participants: {
            current: 150,
            peak: 500,
            total: 2000,
          },
          messages: {
            total: 50000,
            today: 500,
            rate: 10, // messages per minute
          },
          activity: {
            lastMessage: new Date(),
            lastActivity: new Date(),
            averageSessionTime: 45, // minutes
          },
          performance: {
            averageLatency: 25, // ms
            messageDeliveryRate: 99.5, // percentage
            errorRate: 0.5, // percentage
          },
          lastUpdated: new Date(),
        },
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date(),
      },
      {
        id: 'book-reviews',
        name: 'Book Reviews',
        description: 'Channel for discussing book reviews and recommendations',
        type: 'public',
        participants: [],
        moderators: ['admin-1', 'moderator-1'],
        configuration: {
          maxParticipants: 500,
          allowAnonymous: false,
          requireAuthentication: true,
          moderation: {
            enabled: true,
            autoModeration: true,
            profanityFilter: true,
            spamProtection: true,
          },
          features: {
            chat: true,
            voice: false,
            video: false,
            screenSharing: false,
            fileSharing: true,
            collaborativeEditing: false,
          },
          security: {
            encryption: true,
            rateLimiting: true,
            contentFiltering: true,
            accessControl: true,
          },
        },
        status: 'active',
        metrics: {
          participants: {
            current: 75,
            peak: 200,
            total: 800,
          },
          messages: {
            total: 25000,
            today: 300,
            rate: 8, // messages per minute
          },
          activity: {
            lastMessage: new Date(),
            lastActivity: new Date(),
            averageSessionTime: 60, // minutes
          },
          performance: {
            averageLatency: 20, // ms
            messageDeliveryRate: 99.8, // percentage
            errorRate: 0.2, // percentage
          },
          lastUpdated: new Date(),
        },
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date(),
      },
      {
        id: 'collaborative-writing',
        name: 'Collaborative Writing',
        description: 'Channel for collaborative writing and editing',
        type: 'private',
        participants: ['writer-1', 'writer-2', 'editor-1'],
        moderators: ['admin-1'],
        configuration: {
          maxParticipants: 50,
          allowAnonymous: false,
          requireAuthentication: true,
          moderation: {
            enabled: true,
            autoModeration: false,
            profanityFilter: true,
            spamProtection: true,
          },
          features: {
            chat: true,
            voice: true,
            video: false,
            screenSharing: true,
            fileSharing: true,
            collaborativeEditing: true,
          },
          security: {
            encryption: true,
            rateLimiting: true,
            contentFiltering: true,
            accessControl: true,
          },
        },
        status: 'active',
        metrics: {
          participants: {
            current: 3,
            peak: 8,
            total: 15,
          },
          messages: {
            total: 5000,
            today: 100,
            rate: 3, // messages per minute
          },
          activity: {
            lastMessage: new Date(),
            lastActivity: new Date(),
            averageSessionTime: 120, // minutes
          },
          performance: {
            averageLatency: 15, // ms
            messageDeliveryRate: 99.9, // percentage
            errorRate: 0.1, // percentage
          },
          lastUpdated: new Date(),
        },
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date(),
      },
    ];

    defaultChannels.forEach(channel => {
      this.channels.set(channel.id, channel);
      this.messages.set(channel.id, []);
    });
  }

  private initializeDefaultLiveUpdates(): void {
    const defaultUpdates: LiveUpdate[] = [
      {
        id: 'trending-books',
        type: 'trending',
        title: 'Trending Books This Week',
        description: 'Discover the most popular books and reviews trending this week',
        data: {
          books: [
            { id: 'book-1', title: 'The Great Gatsby', author: 'F. Scott Fitzgerald', trendScore: 95 },
            { id: 'book-2', title: '1984', author: 'George Orwell', trendScore: 92 },
            { id: 'book-3', title: 'Pride and Prejudice', author: 'Jane Austen', trendScore: 88 },
          ],
          period: 'this_week',
          totalViews: 15000,
          totalReviews: 450,
        },
        priority: 'normal',
        visibility: 'public',
        recipients: [],
        status: 'published',
        publishedAt: new Date(),
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date(),
      },
      {
        id: 'new-features',
        type: 'system_status',
        title: 'New Features Available',
        description: 'Check out the latest features and improvements to BookReview',
        data: {
          features: [
            { name: 'Real-time Chat', description: 'Chat with other book lovers in real-time', status: 'live' },
            { name: 'Collaborative Reviews', description: 'Work together on book reviews', status: 'beta' },
            { name: 'Advanced Search', description: 'Enhanced search with AI-powered recommendations', status: 'live' },
          ],
          version: '2.1.0',
          releaseDate: new Date(),
        },
        priority: 'high',
        visibility: 'public',
        recipients: [],
        status: 'published',
        publishedAt: new Date(),
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date(),
      },
    ];

    defaultUpdates.forEach(update => {
      this.liveUpdates.set(update.id, update);
    });
  }

  private initializeDefaultCollaborativeSessions(): void {
    const defaultSessions: CollaborativeSession[] = [
      {
        id: 'book-review-session',
        name: 'Book Review Collaboration',
        description: 'Collaborative session for writing and editing book reviews',
        type: 'review',
        participants: [
          {
            id: 'participant-1',
            userId: 'writer-1',
            role: 'owner',
            permissions: ['read', 'write', 'delete', 'manage'],
            status: 'online',
            lastActivity: new Date(),
            joinedAt: new Date('2024-01-01'),
          },
          {
            id: 'participant-2',
            userId: 'writer-2',
            role: 'editor',
            permissions: ['read', 'write', 'comment'],
            status: 'online',
            lastActivity: new Date(),
            joinedAt: new Date('2024-01-01'),
          },
          {
            id: 'participant-3',
            userId: 'editor-1',
            role: 'editor',
            permissions: ['read', 'write', 'comment', 'suggest'],
            status: 'away',
            lastActivity: new Date(Date.now() - 30 * 60 * 1000), // 30 minutes ago
            joinedAt: new Date('2024-01-01'),
          },
        ],
        documents: [
          {
            id: 'doc-1',
            name: 'Book Review: The Great Gatsby',
            type: 'markdown',
            content: '# Book Review: The Great Gatsby\n\n## Overview\n\nThis is a collaborative review...',
            version: 3,
            changes: [
              {
                id: 'change-1',
                userId: 'writer-1',
                type: 'insert',
                position: 50,
                content: '## Overview\n\nThis is a collaborative review...',
                metadata: { timestamp: new Date() },
                timestamp: new Date(),
              },
            ],
            collaborators: ['writer-1', 'writer-2', 'editor-1'],
            lastModified: new Date(),
            createdAt: new Date('2024-01-01'),
          },
        ],
        status: 'active',
        configuration: {
          realTimeEditing: true,
          conflictResolution: 'automatic',
          versionControl: true,
          autoSave: true,
          backup: true,
          permissions: {
            allowComments: true,
            allowSuggestions: true,
            allowTrackChanges: true,
            requireApproval: false,
          },
          features: {
            chat: true,
            voice: true,
            video: false,
            screenSharing: true,
            whiteboard: false,
          },
        },
        metrics: {
          participants: {
            current: 2,
            total: 3,
            active: 2,
          },
          activity: {
            edits: 25,
            comments: 15,
            suggestions: 8,
            conflicts: 2,
          },
          performance: {
            averageResponseTime: 20, // ms
            syncLatency: 15, // ms
            errorRate: 0.1, // percentage
          },
          engagement: {
            averageSessionTime: 90, // minutes
            participationRate: 85, // percentage
            collaborationScore: 92, // 0-100
          },
          lastUpdated: new Date(),
        },
        createdAt: new Date('2024-01-01'),
        startedAt: new Date('2024-01-01'),
        updatedAt: new Date(),
      },
    ];

    defaultSessions.forEach(session => {
      this.collaborativeSessions.set(session.id, session);
    });
  }

  private startMetricsUpdate(): void {
    if (this.metricsUpdateInterval) {
      clearInterval(this.metricsUpdateInterval);
    }

    this.metricsUpdateInterval = setInterval(async () => {
      try {
        await this.updateChannelMetrics();
        await this.updateCollaborationMetrics();
      } catch (error) {
        logger.error('Error updating real-time metrics:', error);
      }
    }, 15000); // Update every 15 seconds
  }

  /**
   * Update channel metrics
   */
  private async updateChannelMetrics(): Promise<void> {
    try {
      for (const channel of this.channels.values()) {
        // Simulate channel activity
        const newMessages = Math.floor(Math.random() * 20) + 5;
        const newParticipants = Math.floor(Math.random() * 10) + 1;
        
        channel.metrics.messages.total += newMessages;
        channel.metrics.messages.today += newMessages;
        channel.metrics.messages.rate = newMessages / 15; // messages per minute
        
        channel.metrics.participants.current = Math.min(
          channel.metrics.participants.current + newParticipants,
          channel.configuration.maxParticipants
        );
        
        if (channel.metrics.participants.current > channel.metrics.participants.peak) {
          channel.metrics.participants.peak = channel.metrics.participants.current;
        }
        
        channel.metrics.activity.lastMessage = new Date();
        channel.metrics.activity.lastActivity = new Date();
        channel.metrics.lastUpdated = new Date();
        
        this.channels.set(channel.id, channel);
      }
    } catch (error) {
      logger.error('Error updating channel metrics:', error);
    }
  }

  /**
   * Update collaboration metrics
   */
  private async updateCollaborationMetrics(): Promise<void> {
    try {
      for (const session of this.collaborativeSessions.values()) {
        // Simulate collaboration activity
        const newEdits = Math.floor(Math.random() * 5) + 1;
        const newComments = Math.floor(Math.random() * 3) + 1;
        
        session.metrics.activity.edits += newEdits;
        session.metrics.activity.comments += newComments;
        
        session.metrics.participants.current = session.participants.filter(p => p.status === 'online').length;
        session.metrics.participants.active = session.participants.filter(p => 
          p.lastActivity > new Date(Date.now() - 5 * 60 * 1000) // 5 minutes ago
        ).length;
        
        session.metrics.engagement.participationRate = (session.metrics.participants.active / session.metrics.participants.total) * 100;
        session.metrics.lastUpdated = new Date();
        
        this.collaborativeSessions.set(session.id, session);
      }
    } catch (error) {
      logger.error('Error updating collaboration metrics:', error);
    }
  }

  /**
   * Get WebSocket connection by ID
   */
  async getConnection(connectionId: string): Promise<WebSocketConnection | null> {
    try {
      const connection = this.connections.get(connectionId);
      return connection || null;
    } catch (error) {
      logger.error('Error getting WebSocket connection:', error);
      return null;
    }
  }

  /**
   * Get all WebSocket connections
   */
  async getAllConnections(): Promise<WebSocketConnection[]> {
    try {
      return Array.from(this.connections.values());
    } catch (error) {
      logger.error('Error getting all WebSocket connections:', error);
      return [];
    }
  }

  /**
   * Get real-time channel by ID
   */
  async getChannel(channelId: string): Promise<RealTimeChannel | null> {
    try {
      const channel = this.channels.get(channelId);
      return channel || null;
    } catch (error) {
      logger.error('Error getting real-time channel:', error);
      return null;
    }
  }

  /**
   * Get all real-time channels
   */
  async getAllChannels(): Promise<RealTimeChannel[]> {
    try {
      return Array.from(this.channels.values());
    } catch (error) {
      logger.error('Error getting all real-time channels:', error);
      return [];
    }
  }

  /**
   * Get real-time message by ID
   */
  async getMessage(messageId: string): Promise<RealTimeMessage | null> {
    try {
      for (const messageList of this.messages.values()) {
        const message = messageList.find(m => m.id === messageId);
        if (message) return message;
      }
      return null;
    } catch (error) {
      logger.error('Error getting real-time message:', error);
      return null;
    }
  }

  /**
   * Get messages for a channel
   */
  async getChannelMessages(channelId: string): Promise<RealTimeMessage[]> {
    try {
      const messages = this.messages.get(channelId);
      return messages || [];
    } catch (error) {
      logger.error('Error getting channel messages:', error);
      return [];
    }
  }

  /**
   * Get real-time notification by ID
   */
  async getNotification(notificationId: string): Promise<RealTimeNotification | null> {
    try {
      const notification = this.notifications.get(notificationId);
      return notification || null;
    } catch (error) {
      logger.error('Error getting real-time notification:', error);
      return null;
    }
  }

  /**
   * Get all real-time notifications
   */
  async getAllNotifications(): Promise<RealTimeNotification[]> {
    try {
      return Array.from(this.notifications.values());
    } catch (error) {
      logger.error('Error getting all real-time notifications:', error);
      return [];
    }
  }

  /**
   * Get live update by ID
   */
  async getLiveUpdate(updateId: string): Promise<LiveUpdate | null> {
    try {
      const update = this.liveUpdates.get(updateId);
      return update || null;
    } catch (error) {
      logger.error('Error getting live update:', error);
      return null;
    }
  }

  /**
   * Get all live updates
   */
  async getAllLiveUpdates(): Promise<LiveUpdate[]> {
    try {
      return Array.from(this.liveUpdates.values());
    } catch (error) {
      logger.error('Error getting all live updates:', error);
      return [];
    }
  }

  /**
   * Get collaborative session by ID
   */
  async getCollaborativeSession(sessionId: string): Promise<CollaborativeSession | null> {
    try {
      const session = this.collaborativeSessions.get(sessionId);
      return session || null;
    } catch (error) {
      logger.error('Error getting collaborative session:', error);
      return null;
    }
  }

  /**
   * Get all collaborative sessions
   */
  async getAllCollaborativeSessions(): Promise<CollaborativeSession[]> {
    try {
      return Array.from(this.collaborativeSessions.values());
    } catch (error) {
      logger.error('Error getting all collaborative sessions:', error);
      return [];
    }
  }

  /**
   * Get real-time event by ID
   */
  async getEvent(eventId: string): Promise<RealTimeEvent | null> {
    try {
      for (const eventList of this.events.values()) {
        const event = eventList.find(e => e.id === eventId);
        if (event) return event;
      }
      return null;
    } catch (error) {
      logger.error('Error getting real-time event:', error);
      return null;
    }
  }

  /**
   * Get all real-time events
   */
  async getAllEvents(): Promise<RealTimeEvent[]> {
    try {
      const allEvents: RealTimeEvent[] = [];
      for (const eventList of this.events.values()) {
        allEvents.push(...eventList);
      }
      return allEvents;
    } catch (error) {
      logger.error('Error getting all real-time events:', error);
      return [];
    }
  }

  /**
   * Get event subscription by ID
   */
  async getEventSubscription(subscriptionId: string): Promise<EventSubscription | null> {
    try {
      const subscription = this.subscriptions.get(subscriptionId);
      return subscription || null;
    } catch (error) {
      logger.error('Error getting event subscription:', error);
      return null;
    }
  }

  /**
   * Get all event subscriptions
   */
  async getAllEventSubscriptions(): Promise<EventSubscription[]> {
    try {
      return Array.from(this.subscriptions.values());
    } catch (error) {
      logger.error('Error getting all event subscriptions:', error);
      return [];
    }
  }

  /**
   * Clear real-time service cache
   */
  async clearCache(): Promise<void> {
    try {
      const keys = await redisManager.keys(`${this.REAL_TIME_CACHE_PREFIX}*`);
      if (keys.length > 0) {
        await Promise.all(keys.map(key => redisManager.del(key)));
        logger.info(`Cleared ${keys.length} real-time service cache keys`);
      }
    } catch (error) {
      logger.error('Error clearing real-time service cache:', error);
    }
  }
}

export const realTimeService = new RealTimeService();
export default realTimeService;
