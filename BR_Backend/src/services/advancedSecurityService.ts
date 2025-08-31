import { PrismaClient } from '@prisma/client';
import { redisManager } from '../config/redis';
import { logger } from '../config/logger';
import { config } from '../config/environment';
import { EventEmitter } from 'events';
import crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';

const prisma = new PrismaClient();

export interface SecurityThreat {
  id: string;
  type: 'authentication' | 'authorization' | 'data_breach' | 'malware' | 'ddos' | 'injection' | 'xss' | 'csrf' | 'other';
  severity: 'low' | 'medium' | 'high' | 'critical';
  source: {
    ip: string;
    userAgent: string;
    userId?: string;
    sessionId?: string;
    location?: string;
  };
  details: {
    description: string;
    payload?: string;
    headers?: Record<string, string>;
    body?: string;
    query?: string;
  };
  timestamp: Date;
  status: 'active' | 'investigating' | 'resolved' | 'false_positive';
  riskScore: number; // 0-100
  mitigation: string[];
  assignedTo?: string;
  notes?: string;
}

export interface SecurityEvent {
  id: string;
  type: string;
  category: 'authentication' | 'authorization' | 'data_access' | 'system' | 'network' | 'application';
  severity: 'info' | 'warning' | 'error' | 'critical';
  source: {
    ip: string;
    userAgent: string;
    userId?: string;
    sessionId?: string;
    endpoint: string;
    method: string;
  };
  details: Record<string, any>;
  timestamp: Date;
  correlationId?: string;
  tags: string[];
}

export interface SecurityPolicy {
  id: string;
  name: string;
  description: string;
  type: 'authentication' | 'authorization' | 'data_protection' | 'network' | 'application';
  rules: SecurityRule[];
  enabled: boolean;
  priority: number;
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;
}

export interface SecurityRule {
  id: string;
  name: string;
  description: string;
  condition: string; // JSON path expression
  action: 'allow' | 'deny' | 'log' | 'alert' | 'block';
  parameters: Record<string, any>;
  enabled: boolean;
}

export interface ComplianceRequirement {
  id: string;
  framework: 'GDPR' | 'SOC2' | 'ISO27001' | 'PCI-DSS' | 'HIPAA' | 'custom';
  name: string;
  description: string;
  category: 'data_protection' | 'access_control' | 'audit_logging' | 'encryption' | 'incident_response';
  status: 'compliant' | 'non_compliant' | 'in_progress' | 'not_applicable';
  evidence: string[];
  lastAssessed: Date;
  nextAssessment: Date;
  responsible: string;
  notes?: string;
}

export interface SecurityAudit {
  id: string;
  type: 'compliance' | 'security' | 'penetration' | 'vulnerability' | 'incident';
  title: string;
  description: string;
  scope: string[];
  startDate: Date;
  endDate?: Date;
  status: 'planned' | 'in_progress' | 'completed' | 'cancelled';
  findings: SecurityFinding[];
  recommendations: string[];
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  auditor: string;
  reportUrl?: string;
}

export interface SecurityFinding {
  id: string;
  title: string;
  description: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  category: string;
  affectedSystems: string[];
  evidence: string[];
  remediation: string;
  estimatedEffort: 'low' | 'medium' | 'high';
  status: 'open' | 'in_progress' | 'resolved' | 'accepted';
  assignedTo?: string;
  dueDate?: Date;
  resolvedAt?: Date;
}

export interface SecurityMetrics {
  timestamp: Date;
  threats: {
    total: number;
    bySeverity: Record<string, number>;
    byType: Record<string, number>;
    resolved: number;
    open: number;
  };
  events: {
    total: number;
    byCategory: Record<string, number>;
    bySeverity: Record<string, number>;
    suspicious: number;
  };
  compliance: {
    totalRequirements: number;
    compliant: number;
    nonCompliant: number;
    inProgress: number;
    complianceRate: number;
  };
  performance: {
    averageResponseTime: number;
    blockedRequests: number;
    allowedRequests: number;
    securityOverhead: number;
  };
}

export interface SecurityConfig {
  enabled: boolean;
  threatDetection: {
    enabled: boolean;
    machineLearning: boolean;
    behavioralAnalysis: boolean;
    signatureBased: boolean;
  };
  monitoring: {
    realTime: boolean;
    logAnalysis: boolean;
    networkMonitoring: boolean;
    applicationMonitoring: boolean;
  };
  compliance: {
    frameworks: string[];
    autoAssessment: boolean;
    reporting: boolean;
    auditTrail: boolean;
  };
  response: {
    autoBlock: boolean;
    autoQuarantine: boolean;
    notificationChannels: string[];
    escalationProcedures: boolean;
  };
}

export class AdvancedSecurityService extends EventEmitter {
  private readonly CACHE_TTL = 1800; // 30 minutes
  private readonly SECURITY_CACHE_PREFIX = 'security:';
  private config: SecurityConfig;
  private threatPatterns: Map<string, RegExp>;
  private ipBlacklist: Set<string>;
  private ipWhitelist: Set<string>;
  private userRiskScores: Map<string, number>;
  private sessionAnomalies: Map<string, any[]>;

  constructor() {
    super();
    this.config = this.getDefaultConfig();
    this.threatPatterns = new Map();
    this.ipBlacklist = new Set();
    this.ipWhitelist = new Set();
    this.userRiskScores = new Map();
    this.sessionAnomalies = new Map();
    
    this.initializeThreatPatterns();
    this.loadSecurityLists();
  }

  private getDefaultConfig(): SecurityConfig {
    return {
      enabled: true,
      threatDetection: {
        enabled: true,
        machineLearning: true,
        behavioralAnalysis: true,
        signatureBased: true,
      },
      monitoring: {
        realTime: true,
        logAnalysis: true,
        networkMonitoring: true,
        applicationMonitoring: true,
      },
      compliance: {
        frameworks: ['GDPR', 'SOC2', 'ISO27001'],
        autoAssessment: true,
        reporting: true,
        auditTrail: true,
      },
      response: {
        autoBlock: true,
        autoQuarantine: false,
        notificationChannels: ['email', 'slack', 'webhook'],
        escalationProcedures: true,
      },
    };
  }

  private initializeThreatPatterns(): void {
    // SQL Injection patterns
    this.threatPatterns.set('sql_injection', /(\b(union|select|insert|update|delete|drop|create|alter|exec|execute)\b.*\b(from|into|where|table|database)\b)/i);
    
    // XSS patterns
    this.threatPatterns.set('xss', /<script[^>]*>.*?<\/script>|<.*?javascript:.*?>|<.*?onload=.*?>/i);
    
    // Command injection patterns
    this.threatPatterns.set('command_injection', /(\b(cmd|command|exec|system|eval|shell)\b)/i);
    
    // Path traversal patterns
    this.threatPatterns.set('path_traversal', /\.\.\/|\.\.\\|%2e%2e%2f|%2e%2e%5c/i);
    
    // NoSQL injection patterns
    this.threatPatterns.set('nosql_injection', /(\$where|\$ne|\$gt|\$lt|\$regex|\$in|\$nin)/i);
  }

  private async loadSecurityLists(): Promise<void> {
    try {
      // Load IP blacklist from Redis
      const blacklist = await redisManager.get('security:ip_blacklist');
      if (blacklist) {
        const ips = JSON.parse(blacklist);
        ips.forEach((ip: string) => this.ipBlacklist.add(ip));
      }

      // Load IP whitelist from Redis
      const whitelist = await redisManager.get('security:ip_whitelist');
      if (whitelist) {
        const ips = JSON.parse(whitelist);
        ips.forEach((ip: string) => this.ipWhitelist.add(ip));
      }

      logger.info(`Loaded ${this.ipBlacklist.size} blacklisted IPs and ${this.ipWhitelist.size} whitelisted IPs`);
    } catch (error) {
      logger.error('Error loading security lists:', error);
    }
  }

  /**
   * Analyze request for security threats
   */
  async analyzeRequest(request: {
    ip: string;
    userAgent: string;
    userId?: string;
    sessionId?: string;
    endpoint: string;
    method: string;
    headers: Record<string, string>;
    body?: string;
    query?: string;
  }): Promise<{
    isThreat: boolean;
    threatType?: string;
    riskScore: number;
    action: 'allow' | 'deny' | 'log' | 'alert' | 'block';
    details: string[];
  }> {
    try {
      let isThreat = false;
      let threatType: string | undefined;
      let riskScore = 0;
      const details: string[] = [];

      // Check IP blacklist/whitelist
      if (this.ipBlacklist.has(request.ip)) {
        isThreat = true;
        threatType = 'blacklisted_ip';
        riskScore = 100;
        details.push(`IP ${request.ip} is blacklisted`);
        return { isThreat, threatType, riskScore, action: 'block', details };
      }

      if (this.ipWhitelist.has(request.ip)) {
        return { isThreat: false, riskScore: 0, action: 'allow', details: ['IP is whitelisted'] };
      }

      // Check for suspicious patterns
      const payload = `${request.body || ''} ${request.query || ''} ${JSON.stringify(request.headers)}`;
      
      for (const [patternName, pattern] of this.threatPatterns) {
        if (pattern.test(payload)) {
          isThreat = true;
          threatType = patternName;
          riskScore += 50;
          details.push(`Detected ${patternName} pattern`);
        }
      }

      // Check user risk score
      if (request.userId) {
        const userRisk = this.userRiskScores.get(request.userId) || 0;
        if (userRisk > 70) {
          riskScore += 30;
          details.push(`High user risk score: ${userRisk}`);
        }
      }

      // Check for suspicious user agent
      if (this.isSuspiciousUserAgent(request.userAgent)) {
        riskScore += 20;
        details.push('Suspicious user agent detected');
      }

      // Check for rate limiting violations
      const rateLimitViolation = await this.checkRateLimit(request.ip, request.endpoint);
      if (rateLimitViolation) {
        riskScore += 40;
        details.push('Rate limit violation detected');
      }

      // Determine action based on risk score
      let action: 'allow' | 'deny' | 'log' | 'alert' | 'block' = 'allow';
      
      if (riskScore >= 80) {
        action = 'block';
      } else if (riskScore >= 60) {
        action = 'deny';
      } else if (riskScore >= 40) {
        action = 'alert';
      } else if (riskScore >= 20) {
        action = 'log';
      }

      // Log security event
      if (isThreat || riskScore > 0) {
        await this.logSecurityEvent({
          type: 'request_analysis',
          category: 'application',
          severity: riskScore >= 60 ? 'warning' : 'info',
          source: {
            ip: request.ip,
            userAgent: request.userAgent,
            userId: request.userId,
            sessionId: request.sessionId,
            endpoint: request.endpoint,
            method: request.method,
          },
          details: {
            isThreat,
            threatType,
            riskScore,
            action,
            details,
          },
          timestamp: new Date(),
          tags: ['security', 'threat_detection'],
        });
      }

      return { isThreat, threatType, riskScore, action, details };
    } catch (error) {
      logger.error('Error analyzing request:', error);
      return { isThreat: false, riskScore: 0, action: 'allow', details: ['Error in analysis'] };
    }
  }

  /**
   * Create security threat
   */
  async createSecurityThreat(threatData: Omit<SecurityThreat, 'id' | 'timestamp'>): Promise<SecurityThreat> {
    try {
      const threat: SecurityThreat = {
        id: uuidv4(),
        ...threatData,
        timestamp: new Date(),
      };

      // Store threat in database
      await this.storeSecurityThreat(threat);

      // Cache threat
      const cacheKey = `${this.SECURITY_CACHE_PREFIX}threat:${threat.id}`;
      await redisManager.set(cacheKey, JSON.stringify(threat), this.CACHE_TTL);

      // Emit threat event
      this.emit('threat', threat);

      // Auto-block if configured and threat is critical
      if (this.config.response.autoBlock && threat.severity === 'critical') {
        await this.blockIP(threat.source.ip, `Auto-blocked due to ${threat.type} threat`);
      }

      logger.warn(`Security threat created: ${threat.type} - ${threat.details.description}`);
      return threat;
    } catch (error) {
      logger.error('Error creating security threat:', error);
      throw error;
    }
  }

  /**
   * Log security event
   */
  async logSecurityEvent(eventData: Omit<SecurityEvent, 'id' | 'timestamp'>): Promise<SecurityEvent> {
    try {
      const event: SecurityEvent = {
        id: uuidv4(),
        ...eventData,
        timestamp: new Date(),
      };

      // Store event in database
      await this.storeSecurityEvent(event);

      // Cache event
      const cacheKey = `${this.SECURITY_CACHE_PREFIX}event:${event.id}`;
      await redisManager.set(cacheKey, JSON.stringify(event), this.CACHE_TTL);

      // Emit event
      this.emit('securityEvent', event);

      // Check for correlation with existing threats
      await this.correlateEvent(event);

      return event;
    } catch (error) {
      logger.error('Error logging security event:', error);
      throw error;
    }
  }

  /**
   * Block IP address
   */
  async blockIP(ip: string, reason: string): Promise<void> {
    try {
      this.ipBlacklist.add(ip);
      
      // Store in Redis
      const blacklist = Array.from(this.ipBlacklist);
      await redisManager.set('security:ip_blacklist', JSON.stringify(blacklist), 0);

      // Log blocking event
      await this.logSecurityEvent({
        type: 'ip_blocked',
        category: 'network',
        severity: 'warning',
        source: {
          ip,
          userAgent: 'system',
          endpoint: 'security',
          method: 'POST',
        },
        details: { reason, action: 'blocked' },
        timestamp: new Date(),
        tags: ['security', 'ip_blocking'],
      });

      logger.info(`IP ${ip} blocked: ${reason}`);
    } catch (error) {
      logger.error('Error blocking IP:', error);
      throw error;
    }
  }

  /**
   * Unblock IP address
   */
  async unblockIP(ip: string, reason: string): Promise<void> {
    try {
      this.ipBlacklist.delete(ip);
      
      // Store in Redis
      const blacklist = Array.from(this.ipBlacklist);
      await redisManager.set('security:ip_blacklist', JSON.stringify(blacklist), 0);

      // Log unblocking event
      await this.logSecurityEvent({
        type: 'ip_unblocked',
        category: 'network',
        severity: 'info',
        source: {
          ip,
          userAgent: 'system',
          endpoint: 'security',
          method: 'POST',
        },
        details: { reason, action: 'unblocked' },
        timestamp: new Date(),
        tags: ['security', 'ip_unblocking'],
      });

      logger.info(`IP ${ip} unblocked: ${reason}`);
    } catch (error) {
      logger.error('Error unblocking IP:', error);
      throw error;
    }
  }

  /**
   * Get security metrics
   */
  async getSecurityMetrics(timeRange?: { startDate: Date; endDate: Date }): Promise<SecurityMetrics> {
    try {
      const cacheKey = `${this.SECURITY_CACHE_PREFIX}metrics:${timeRange ? JSON.stringify(timeRange) : 'current'}`;
      
      // Check cache first
      const cached = await redisManager.get(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }

      // Calculate metrics
      const metrics = await this.calculateSecurityMetrics(timeRange);

      // Cache result
      await redisManager.set(cacheKey, JSON.stringify(metrics), this.CACHE_TTL);

      return metrics;
    } catch (error) {
      logger.error('Error getting security metrics:', error);
      throw error;
    }
  }

  /**
   * Get active threats
   */
  async getActiveThreats(): Promise<SecurityThreat[]> {
    try {
      const cacheKey = `${this.SECURITY_CACHE_PREFIX}threats:active`;
      
      // Check cache first
      const cached = await redisManager.get(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }

      // This would query the database for active threats
      // For now, return mock data
      const threats: SecurityThreat[] = [];

      // Cache result
      await redisManager.set(cacheKey, JSON.stringify(threats), this.CACHE_TTL);

      return threats;
    } catch (error) {
      logger.error('Error getting active threats:', error);
      return [];
    }
  }

  /**
   * Update threat status
   */
  async updateThreatStatus(threatId: string, status: SecurityThreat['status'], notes?: string): Promise<void> {
    try {
      // This would update the threat in the database
      logger.info(`Threat ${threatId} status updated to ${status}`);
      
      // Clear cache
      await this.clearThreatCache(threatId);
    } catch (error) {
      logger.error('Error updating threat status:', error);
      throw error;
    }
  }

  /**
   * Get compliance status
   */
  async getComplianceStatus(framework?: string): Promise<ComplianceRequirement[]> {
    try {
      const cacheKey = `${this.SECURITY_CACHE_PREFIX}compliance:${framework || 'all'}`;
      
      // Check cache first
      const cached = await redisManager.get(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }

      // This would query the database for compliance requirements
      // For now, return mock data
      const requirements: ComplianceRequirement[] = [
        {
          id: 'comp-1',
          framework: 'GDPR',
          name: 'Data Protection Impact Assessment',
          description: 'Conduct DPIA for high-risk processing activities',
          category: 'data_protection',
          status: 'compliant',
          evidence: ['DPIA report completed', 'Risk assessment documented'],
          lastAssessed: new Date('2024-01-15'),
          nextAssessment: new Date('2024-07-15'),
          responsible: 'Data Protection Officer',
        },
        {
          id: 'comp-2',
          framework: 'SOC2',
          name: 'Access Control',
          description: 'Implement and maintain access control policies',
          category: 'access_control',
          status: 'compliant',
          evidence: ['Access control policy', 'User access reviews'],
          lastAssessed: new Date('2024-01-10'),
          nextAssessment: new Date('2024-04-10'),
          responsible: 'IT Security Manager',
        },
      ];

      // Cache result
      await redisManager.set(cacheKey, JSON.stringify(requirements), this.CACHE_TTL);

      return requirements;
    } catch (error) {
      logger.error('Error getting compliance status:', error);
      return [];
    }
  }

  /**
   * Create security audit
   */
  async createSecurityAudit(auditData: Omit<SecurityAudit, 'id' | 'startDate'>): Promise<SecurityAudit> {
    try {
      const audit: SecurityAudit = {
        id: uuidv4(),
        ...auditData,
        startDate: new Date(),
      };

      // Store audit in database
      await this.storeSecurityAudit(audit);

      logger.info(`Security audit created: ${audit.title}`);
      return audit;
    } catch (error) {
      logger.error('Error creating security audit:', error);
      throw error;
    }
  }

  /**
   * Update user risk score
   */
  updateUserRiskScore(userId: string, score: number): void {
    this.userRiskScores.set(userId, score);
    
    // Emit risk score update event
    this.emit('userRiskUpdate', { userId, score });
  }

  /**
   * Get user risk score
   */
  getUserRiskScore(userId: string): number {
    return this.userRiskScores.get(userId) || 0;
  }

  // Private helper methods
  private isSuspiciousUserAgent(userAgent: string): boolean {
    const suspiciousPatterns = [
      /bot/i,
      /crawler/i,
      /spider/i,
      /scraper/i,
      /curl/i,
      /wget/i,
      /python/i,
      /java/i,
      /perl/i,
    ];

    return suspiciousPatterns.some(pattern => pattern.test(userAgent));
  }

  private async checkRateLimit(ip: string, endpoint: string): Promise<boolean> {
    try {
      const key = `rate_limit:${ip}:${endpoint}`;
      const current = await redisManager.get(key);
      
      if (current) {
        const count = parseInt(current);
        if (count > 100) { // 100 requests per minute threshold
          return true;
        }
        await redisManager.set(key, (count + 1).toString(), 60);
      } else {
        await redisManager.set(key, '1', 60);
      }
      
      return false;
    } catch (error) {
      logger.error('Error checking rate limit:', error);
      return false;
    }
  }

  private async correlateEvent(event: SecurityEvent): Promise<void> {
    try {
      // Check if event correlates with existing threats
      const relatedThreats = await this.findRelatedThreats(event);
      
      if (relatedThreats.length > 0) {
        // Update threat with correlation
        for (const threat of relatedThreats) {
          await this.updateThreatCorrelation(threat.id, event.id);
        }
      }
    } catch (error) {
      logger.error('Error correlating event:', error);
    }
  }

  private async findRelatedThreats(event: SecurityEvent): Promise<SecurityThreat[]> {
    // This would implement correlation logic
    // For now, return empty array
    return [];
  }

  private async updateThreatCorrelation(threatId: string, eventId: string): Promise<void> {
    // This would update threat correlation in database
    logger.debug(`Updated threat ${threatId} correlation with event ${eventId}`);
  }

  private async calculateSecurityMetrics(timeRange?: { startDate: Date; endDate: Date }): Promise<SecurityMetrics> {
    // This would calculate actual metrics from stored data
    // For now, return mock data
    return {
      timestamp: new Date(),
      threats: {
        total: 25,
        bySeverity: { low: 5, medium: 10, high: 7, critical: 3 },
        byType: { authentication: 8, authorization: 5, data_breach: 3, malware: 2, ddos: 7 },
        resolved: 20,
        open: 5,
      },
      events: {
        total: 1000,
        byCategory: { authentication: 300, authorization: 200, data_access: 250, system: 150, network: 100 },
        bySeverity: { info: 600, warning: 300, error: 80, critical: 20 },
        suspicious: 150,
      },
      compliance: {
        totalRequirements: 50,
        compliant: 45,
        nonCompliant: 3,
        inProgress: 2,
        complianceRate: 90,
      },
      performance: {
        averageResponseTime: 150,
        blockedRequests: 25,
        allowedRequests: 975,
        securityOverhead: 15,
      },
    };
  }

  // Database operation methods (replace with actual implementations)
  private async storeSecurityThreat(threat: SecurityThreat): Promise<void> {
    // This would store the threat in the database
    logger.debug(`Storing security threat: ${threat.id}`);
  }

  private async storeSecurityEvent(event: SecurityEvent): Promise<void> {
    // This would store the event in the database
    logger.debug(`Storing security event: ${event.id}`);
  }

  private async storeSecurityAudit(audit: SecurityAudit): Promise<void> {
    // This would store the audit in the database
    logger.debug(`Storing security audit: ${audit.id}`);
  }

  private async clearThreatCache(threatId: string): Promise<void> {
    try {
      const keys = await redisManager.keys(`${this.SECURITY_CACHE_PREFIX}*${threatId}*`);
      if (keys.length > 0) {
        await Promise.all(keys.map(key => redisManager.del(key)));
      }
    } catch (error) {
      logger.error('Error clearing threat cache:', error);
    }
  }

  /**
   * Clear advanced security service cache
   */
  async clearCache(): Promise<void> {
    try {
      const keys = await redisManager.keys(`${this.SECURITY_CACHE_PREFIX}*`);
      if (keys.length > 0) {
        await Promise.all(keys.map(key => redisManager.del(key)));
        logger.info(`Cleared ${keys.length} advanced security service cache keys`);
      }
    } catch (error) {
      logger.error('Error clearing advanced security service cache:', error);
    }
  }
}

export const advancedSecurityService = new AdvancedSecurityService();
export default advancedSecurityService;
