import Redis from 'ioredis';
import { config } from './environment';
import { logger } from './logger';

class RedisManager {
  private static instance: RedisManager;
  private redis: Redis;
  private isConnected: boolean = false;

  private constructor() {
    this.redis = new Redis({
      host: config.REDIS.HOST,
      port: config.REDIS.PORT,
      password: config.REDIS.PASSWORD || undefined,
      db: config.REDIS.DB,
      maxRetriesPerRequest: 3,
      lazyConnect: true,
      keepAlive: 30000,
      connectTimeout: 10000,
      commandTimeout: 5000,
    });

    this.setupEventHandlers();
  }

  public static getInstance(): RedisManager {
    if (!RedisManager.instance) {
      RedisManager.instance = new RedisManager();
    }
    return RedisManager.instance;
  }

  private setupEventHandlers(): void {
    this.redis.on('connect', () => {
      this.isConnected = true;
      logger.info('✅ Redis connected successfully');
    });

    this.redis.on('ready', () => {
      logger.info('✅ Redis is ready');
    });

    this.redis.on('error', (error) => {
      this.isConnected = false;
      logger.error('❌ Redis error:', error);
    });

    this.redis.on('close', () => {
      this.isConnected = false;
      logger.warn('⚠️ Redis connection closed');
    });

    this.redis.on('reconnecting', () => {
      logger.info('🔄 Redis reconnecting...');
    });

    this.redis.on('end', () => {
      this.isConnected = false;
      logger.warn('⚠️ Redis connection ended');
    });
  }

  public getRedisClient(): Redis {
    return this.redis;
  }

  public async connect(): Promise<void> {
    try {
      await this.redis.connect();
    } catch (error) {
      logger.error('❌ Redis connection failed:', error);
      throw error;
    }
  }

  public async disconnect(): Promise<void> {
    try {
      await this.redis.disconnect();
      this.isConnected = false;
      logger.info('✅ Redis disconnected successfully');
    } catch (error) {
      logger.error('❌ Redis disconnection failed:', error);
      throw error;
    }
  }

  public async healthCheck(): Promise<boolean> {
    try {
      const result = await this.redis.ping();
      return result === 'PONG';
    } catch (error) {
      logger.error('❌ Redis health check failed:', error);
      return false;
    }
  }

  public isRedisConnected(): boolean {
    return this.isConnected;
  }

  // Cache methods
  public async set(key: string, value: string, ttl?: number): Promise<void> {
    try {
      if (ttl) {
        await this.redis.setex(key, ttl, value);
      } else {
        await this.redis.set(key, value);
      }
    } catch (error) {
      logger.error('❌ Redis set error:', error);
      throw error;
    }
  }

  public async get(key: string): Promise<string | null> {
    try {
      return await this.redis.get(key);
    } catch (error) {
      logger.error('❌ Redis get error:', error);
      throw error;
    }
  }

  public async del(key: string): Promise<void> {
    try {
      await this.redis.del(key);
    } catch (error) {
      logger.error('❌ Redis del error:', error);
      throw error;
    }
  }

  public async exists(key: string): Promise<boolean> {
    try {
      const result = await this.redis.exists(key);
      return result === 1;
    } catch (error) {
      logger.error('❌ Redis exists error:', error);
      throw error;
    }
  }

  public async expire(key: string, ttl: number): Promise<void> {
    try {
      await this.redis.expire(key, ttl);
    } catch (error) {
      logger.error('❌ Redis expire error:', error);
      throw error;
    }
  }

  // Session methods
  public async setSession(sessionId: string, data: any, ttl: number): Promise<void> {
    await this.set(`session:${sessionId}`, JSON.stringify(data), ttl);
  }

  public async getSession(sessionId: string): Promise<any | null> {
    const data = await this.get(`session:${sessionId}`);
    return data ? JSON.parse(data) : null;
  }

  public async deleteSession(sessionId: string): Promise<void> {
    await this.del(`session:${sessionId}`);
  }

  // Rate limiting methods
  public async incrementRateLimit(key: string, ttl: number): Promise<number> {
    try {
      const multi = this.redis.multi();
      multi.incr(key);
      multi.expire(key, ttl);
      const results = await multi.exec();
      return results?.[0]?.[1] as number || 0;
    } catch (error) {
      logger.error('❌ Redis rate limit increment error:', error);
      throw error;
    }
  }

  public async getRateLimit(key: string): Promise<number> {
    try {
      const result = await this.redis.get(key);
      return result ? parseInt(result, 10) : 0;
    } catch (error) {
      logger.error('❌ Redis rate limit get error:', error);
      throw error;
    }
  }
}

export const redisManager = RedisManager.getInstance();
export const redis = redisManager.getRedisClient();
