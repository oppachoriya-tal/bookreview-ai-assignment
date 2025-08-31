import api, { API_ENDPOINTS, ApiResponse, PaginationParams, PaginatedResponse, buildUrl } from './api';

// Audit Types
export interface AuditLog {
  id: string;
  timestamp: string;
  level: 'debug' | 'info' | 'warn' | 'error' | 'fatal';
  category: 'security' | 'user' | 'system' | 'data' | 'api' | 'business' | 'other';
  source: string;
  userId?: string;
  sessionId?: string;
  ipAddress?: string;
  userAgent?: string;
  action: string;
  resource: string;
  resourceId?: string;
  details: Record<string, any>;
  outcome: 'success' | 'failure' | 'partial' | 'pending';
  errorMessage?: string;
  stackTrace?: string;
  metadata: Record<string, any>;
  tags: string[];
}

export interface AuditEvent {
  id: string;
  type: 'login' | 'logout' | 'create' | 'update' | 'delete' | 'access' | 'permission_change' | 'data_export' | 'system_change' | 'security_alert';
  severity: 'low' | 'medium' | 'high' | 'critical';
  timestamp: string;
  userId?: string;
  sessionId?: string;
  ipAddress: string;
  userAgent: string;
  description: string;
  category: string;
  subcategory?: string;
  resource: string;
  resourceId?: string;
  action: string;
  outcome: 'success' | 'failure' | 'partial' | 'pending';
  riskScore: number;
  location?: string;
  deviceInfo?: string;
  browserInfo?: string;
  osInfo?: string;
  networkInfo?: string;
  relatedEvents?: string[];
  tags: string[];
  metadata: Record<string, any>;
}

export interface UserTrail {
  id: string;
  userId: string;
  sessionId: string;
  startTime: string;
  endTime?: string;
  ipAddress: string;
  userAgent: string;
  location?: string;
  deviceInfo?: string;
  activities: UserActivity[];
  riskIndicators: RiskIndicator[];
  totalActions: number;
  suspiciousActions: number;
  lastActivity: string;
  status: 'active' | 'ended' | 'suspended' | 'investigated';
  notes?: string;
}

export interface UserActivity {
  id: string;
  timestamp: string;
  action: string;
  resource: string;
  resourceId?: string;
  details: Record<string, any>;
  outcome: 'success' | 'failure' | 'partial';
  duration?: number;
  metadata: Record<string, any>;
}

export interface RiskIndicator {
  type: 'unusual_time' | 'unusual_location' | 'unusual_behavior' | 'suspicious_pattern' | 'failed_attempts' | 'data_access' | 'permission_escalation';
  description: string;
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  score: number;
  detectedAt: string;
  resolvedAt?: string;
  status: 'active' | 'investigated' | 'resolved' | 'false_positive';
  evidence: string[];
  recommendations: string[];
}

export interface AuditFilters extends PaginationParams {
  level?: string;
  category?: string;
  source?: string;
  userId?: string;
  action?: string;
  resource?: string;
  outcome?: string;
  dateFrom?: string;
  dateTo?: string;
  severity?: string;
  type?: string;
  tags?: string[];
  riskScoreMin?: number;
  riskScoreMax?: number;
}

export interface AuditStats {
  totalLogs: number;
  totalEvents: number;
  totalSessions: number;
  logsByLevel: Record<string, number>;
  eventsByType: Record<string, number>;
  eventsBySeverity: Record<string, number>;
  activitiesByCategory: Record<string, number>;
  averageRiskScore: number;
  suspiciousSessions: number;
  failedActions: number;
  dataAccessEvents: number;
  permissionChanges: number;
}

// Audit Service
class AuditService {
  // Audit Log Management
  async getAuditLogs(filters?: AuditFilters): Promise<PaginatedResponse<AuditLog>> {
    const response = await api.get(API_ENDPOINTS.AUDIT.LOGS, { params: filters });
    return response.data;
  }

  async getAuditLogById(id: string): Promise<AuditLog> {
    const response = await api.get(buildUrl(API_ENDPOINTS.AUDIT.LOGS, { id }));
    return response.data;
  }

  async createAuditLog(logData: Omit<AuditLog, 'id' | 'timestamp'>): Promise<ApiResponse<AuditLog>> {
    const response = await api.post(API_ENDPOINTS.AUDIT.LOGS, logData);
    return response.data;
  }

  async updateAuditLog(id: string, logData: Partial<AuditLog>): Promise<ApiResponse<AuditLog>> {
    const response = await api.put(buildUrl(API_ENDPOINTS.AUDIT.LOGS, { id }), logData);
    return response.data;
  }

  async deleteAuditLog(id: string): Promise<ApiResponse<void>> {
    const response = await api.delete(buildUrl(API_ENDPOINTS.AUDIT.LOGS, { id }));
    return response.data;
  }

  // Audit Event Management
  async getAuditEvents(filters?: AuditFilters): Promise<PaginatedResponse<AuditEvent>> {
    const response = await api.get(API_ENDPOINTS.AUDIT.EVENTS, { params: filters });
    return response.data;
  }

  async getAuditEventById(id: string): Promise<AuditEvent> {
    const response = await api.get(buildUrl(API_ENDPOINTS.AUDIT.EVENTS, { id }));
    return response.data;
  }

  async createAuditEvent(eventData: Omit<AuditEvent, 'id' | 'timestamp'>): Promise<ApiResponse<AuditEvent>> {
    const response = await api.post(API_ENDPOINTS.AUDIT.EVENTS, eventData);
    return response.data;
  }

  async updateAuditEvent(id: string, eventData: Partial<AuditEvent>): Promise<ApiResponse<AuditEvent>> {
    const response = await api.put(buildUrl(API_ENDPOINTS.AUDIT.EVENTS, { id }), eventData);
    return response.data;
  }

  async deleteAuditEvent(id: string): Promise<ApiResponse<void>> {
    const response = await api.delete(buildUrl(API_ENDPOINTS.AUDIT.EVENTS, { id }));
    return response.data;
  }

  // User Trail Management
  async getUserTrail(userId: string, filters?: AuditFilters): Promise<PaginatedResponse<UserTrail>> {
    const response = await api.get(buildUrl(API_ENDPOINTS.AUDIT.USER_TRAIL, { userId }), { params: filters });
    return response.data;
  }

  async getUserTrailById(id: string): Promise<UserTrail> {
    const response = await api.get(buildUrl(API_ENDPOINTS.AUDIT.USER_TRAIL, { id }));
    return response.data;
  }

  async createUserTrail(trailData: Omit<UserTrail, 'id' | 'startTime'>): Promise<ApiResponse<UserTrail>> {
    const response = await api.post(API_ENDPOINTS.AUDIT.USER_TRAIL, trailData);
    return response.data;
  }

  async updateUserTrail(id: string, trailData: Partial<UserTrail>): Promise<ApiResponse<UserTrail>> {
    const response = await api.put(buildUrl(API_ENDPOINTS.AUDIT.USER_TRAIL, { id }), trailData);
    return response.data;
  }

  async endUserSession(sessionId: string, endData: { endTime: string; notes?: string }): Promise<ApiResponse<UserTrail>> {
    const response = await api.patch(API_ENDPOINTS.AUDIT.USER_TRAIL + '/session', {
      sessionId,
      ...endData
    });
    return response.data;
  }

  // Activity Tracking
  async addUserActivity(sessionId: string, activityData: Omit<UserActivity, 'id' | 'timestamp'>): Promise<ApiResponse<UserActivity>> {
    const response = await api.post(API_ENDPOINTS.AUDIT.USER_TRAIL + '/activity', {
      sessionId,
      ...activityData
    });
    return response.data;
  }

  async getUserActivities(sessionId: string, filters?: AuditFilters): Promise<PaginatedResponse<UserActivity>> {
    const response = await api.get(API_ENDPOINTS.AUDIT.USER_TRAIL + '/activity', { 
      params: { sessionId, ...filters }
    });
    return response.data;
  }

  // Risk Assessment
  async assessUserRisk(userId: string, sessionId?: string): Promise<ApiResponse<{
    riskScore: number;
    riskLevel: string;
    indicators: RiskIndicator[];
    recommendations: string[];
  }>> {
    const response = await api.post(API_ENDPOINTS.AUDIT.USER_TRAIL + '/risk-assessment', {
      userId,
      sessionId
    });
    return response.data;
  }

  async getRiskIndicators(userId?: string, sessionId?: string): Promise<PaginatedResponse<RiskIndicator>> {
    const response = await api.get(API_ENDPOINTS.AUDIT.USER_TRAIL + '/risk-indicators', {
      params: { userId, sessionId }
    });
    return response.data;
  }

  async updateRiskIndicator(id: string, indicatorData: Partial<RiskIndicator>): Promise<ApiResponse<RiskIndicator>> {
    const response = await api.put(buildUrl(API_ENDPOINTS.AUDIT.USER_TRAIL, { id }) + '/risk-indicators', indicatorData);
    return response.data;
  }

  async resolveRiskIndicator(id: string, resolutionData: { status: string; notes?: string; resolvedBy: string }): Promise<ApiResponse<RiskIndicator>> {
    const response = await api.patch(buildUrl(API_ENDPOINTS.AUDIT.USER_TRAIL, { id }) + '/risk-indicators', {
      ...resolutionData,
      resolvedAt: new Date().toISOString()
    });
    return response.data;
  }

  // Audit Analytics
  async getAuditStats(filters?: AuditFilters): Promise<AuditStats> {
    const response = await api.get(API_ENDPOINTS.AUDIT.LOGS + '/stats', { params: filters });
    return response.data;
  }

  async getAuditTrends(period: '24h' | '7d' | '30d' | '90d' = '30d'): Promise<{
    dates: string[];
    logs: number[];
    events: number[];
    sessions: number[];
    riskScores: number[];
  }> {
    const response = await api.get(API_ENDPOINTS.AUDIT.LOGS + '/trends', { params: { period } });
    return response.data;
  }

  async getAuditHeatmap(period: '24h' | '7d' | '30d' = '7d'): Promise<{
    hours: number[];
    days: string[];
    data: number[][];
  }> {
    const response = await api.get(API_ENDPOINTS.AUDIT.LOGS + '/heatmap', { params: { period } });
    return response.data;
  }

  // Real-time Monitoring
  async getRealTimeEvents(limit: number = 100): Promise<AuditEvent[]> {
    const response = await api.get(API_ENDPOINTS.AUDIT.EVENTS + '/realtime', { params: { limit } });
    return response.data;
  }

  async getActiveSessions(): Promise<UserTrail[]> {
    const response = await api.get(API_ENDPOINTS.AUDIT.USER_TRAIL + '/active');
    return response.data;
  }

  async getSuspiciousActivities(): Promise<{
    sessions: UserTrail[];
    events: AuditEvent[];
    indicators: RiskIndicator[];
  }> {
    const response = await api.get(API_ENDPOINTS.AUDIT.USER_TRAIL + '/suspicious');
    return response.data;
  }

  // Data Export and Archiving
  async exportAuditData(filters?: AuditFilters, format: 'csv' | 'json' | 'xlsx' = 'csv'): Promise<Blob> {
    const response = await api.get(API_ENDPOINTS.AUDIT.LOGS + '/export', {
      params: { ...filters, format },
      responseType: 'blob'
    });
    return response.data;
  }

  async exportUserTrail(userId: string, format: 'csv' | 'json' | 'xlsx' = 'csv'): Promise<Blob> {
    const response = await api.get(buildUrl(API_ENDPOINTS.AUDIT.USER_TRAIL, { userId }) + '/export', {
      params: { format },
      responseType: 'blob'
    });
    return response.data;
  }

  async archiveAuditData(olderThan: string): Promise<ApiResponse<{ archivedCount: number; archiveLocation: string }>> {
    const response = await api.post(API_ENDPOINTS.AUDIT.LOGS + '/archive', { olderThan });
    return response.data;
  }

  // Audit Configuration
  async getAuditSettings(): Promise<{
    retentionPeriod: number;
    logLevels: string[];
    categories: string[];
    realTimeMonitoring: boolean;
    riskThresholds: Record<string, number>;
    alertSettings: Record<string, boolean>;
  }> {
    const response = await api.get(API_ENDPOINTS.AUDIT.LOGS + '/settings');
    return response.data;
  }

  async updateAuditSettings(settings: {
    retentionPeriod?: number;
    logLevels?: string[];
    categories?: string[];
    realTimeMonitoring?: boolean;
    riskThresholds?: Record<string, number>;
    alertSettings?: Record<string, boolean>;
  }): Promise<ApiResponse<void>> {
    const response = await api.put(API_ENDPOINTS.AUDIT.LOGS + '/settings', settings);
    return response.data;
  }

  // Compliance and Reporting
  async generateAuditReport(period: { start: string; end: string }, type: 'summary' | 'detailed' | 'compliance' = 'summary'): Promise<{
    reportId: string;
    downloadUrl: string;
    summary: {
      totalEvents: number;
      totalSessions: number;
      riskEvents: number;
      complianceScore: number;
    };
  }> {
    const response = await api.post(API_ENDPOINTS.AUDIT.LOGS + '/reports', {
      period,
      type
    });
    return response.data;
  }

  async getComplianceReport(complianceFramework: string, period: { start: string; end: string }): Promise<{
    framework: string;
    complianceScore: number;
    requirements: Array<{
      code: string;
      description: string;
      status: 'compliant' | 'non_compliant' | 'partially_compliant';
      evidence: string[];
      gaps: string[];
    }>;
    recommendations: string[];
  }> {
    const response = await api.post(API_ENDPOINTS.AUDIT.LOGS + '/compliance', {
      framework: complianceFramework,
      period
    });
    return response.data;
  }
}

export default new AuditService();
