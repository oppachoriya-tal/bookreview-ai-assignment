import api, { API_ENDPOINTS, ApiResponse, PaginationParams, PaginatedResponse, buildUrl } from './api';

// Security Types
export interface SecurityThreat {
  id: string;
  type: 'malware' | 'phishing' | 'ddos' | 'brute_force' | 'sql_injection' | 'xss' | 'other';
  severity: 'low' | 'medium' | 'high' | 'critical';
  source: string;
  description: string;
  detectedAt: string;
  status: 'active' | 'mitigated' | 'resolved';
  riskScore: number;
  affectedUsers?: number;
  affectedSystems?: string[];
  mitigationSteps?: string[];
  resolvedAt?: string;
  resolvedBy?: string;
}

export interface IPBlacklistEntry {
  id: string;
  ipAddress: string;
  reason: 'malicious_activity' | 'spam' | 'abuse' | 'security_threat' | 'other';
  description: string;
  addedAt: string;
  addedBy: string;
  expiresAt?: string;
  isActive: boolean;
  threatLevel: 'low' | 'medium' | 'high';
  source: 'manual' | 'automated' | 'third_party';
  notes?: string;
}

export interface RiskScore {
  id: string;
  userId?: string;
  ipAddress?: string;
  sessionId?: string;
  score: number;
  factors: RiskFactor[];
  calculatedAt: string;
  updatedAt: string;
  threshold: number;
  status: 'safe' | 'warning' | 'danger' | 'blocked';
}

export interface RiskFactor {
  type: 'location' | 'device' | 'behavior' | 'network' | 'time' | 'activity';
  description: string;
  weight: number;
  value: string;
  riskLevel: 'low' | 'medium' | 'high';
}

export interface SecurityEvent {
  id: string;
  type: 'login_attempt' | 'password_change' | 'permission_change' | 'data_access' | 'system_change' | 'security_alert';
  severity: 'info' | 'warning' | 'error' | 'critical';
  userId?: string;
  ipAddress: string;
  userAgent: string;
  description: string;
  metadata: Record<string, any>;
  timestamp: string;
  sessionId?: string;
  location?: string;
  deviceInfo?: string;
}

export interface SecurityFilters extends PaginationParams {
  type?: string;
  severity?: string;
  status?: string;
  source?: string;
  dateFrom?: string;
  dateTo?: string;
  riskScoreMin?: number;
  riskScoreMax?: number;
}

export interface SecurityStats {
  totalThreats: number;
  activeThreats: number;
  resolvedThreats: number;
  blockedIPs: number;
  averageRiskScore: number;
  threatsByType: Record<string, number>;
  threatsBySeverity: Record<string, number>;
  recentEvents: number;
}

// Security Service
class SecurityService {
  // Threat Management
  async getThreats(filters?: SecurityFilters): Promise<PaginatedResponse<SecurityThreat>> {
    const response = await api.get(API_ENDPOINTS.SECURITY.THREATS, { params: filters });
    return response.data;
  }

  async getThreatById(id: string): Promise<SecurityThreat> {
    const response = await api.get(buildUrl(API_ENDPOINTS.SECURITY.THREATS, { id }));
    return response.data;
  }

  async createThreat(threatData: Omit<SecurityThreat, 'id' | 'detectedAt'>): Promise<ApiResponse<SecurityThreat>> {
    const response = await api.post(API_ENDPOINTS.SECURITY.THREATS, threatData);
    return response.data;
  }

  async updateThreat(id: string, threatData: Partial<SecurityThreat>): Promise<ApiResponse<SecurityThreat>> {
    const response = await api.put(buildUrl(API_ENDPOINTS.SECURITY.THREATS, { id }), threatData);
    return response.data;
  }

  async resolveThreat(id: string, resolutionData: { status: string; resolvedBy: string; notes?: string }): Promise<ApiResponse<SecurityThreat>> {
    const response = await api.patch(buildUrl(API_ENDPOINTS.SECURITY.THREATS, { id }), resolutionData);
    return response.data;
  }

  async deleteThreat(id: string): Promise<ApiResponse<void>> {
    const response = await api.delete(buildUrl(API_ENDPOINTS.SECURITY.THREATS, { id }));
    return response.data;
  }

  // IP Blacklist Management
  async getBlacklistedIPs(filters?: SecurityFilters): Promise<PaginatedResponse<IPBlacklistEntry>> {
    const response = await api.get(API_ENDPOINTS.SECURITY.IP_BLACKLIST, { params: filters });
    return response.data;
  }

  async getBlacklistedIPById(id: string): Promise<IPBlacklistEntry> {
    const response = await api.get(buildUrl(API_ENDPOINTS.SECURITY.IP_BLACKLIST, { id }));
    return response.data;
  }

  async addToBlacklist(blacklistData: Omit<IPBlacklistEntry, 'id' | 'addedAt' | 'isActive'>): Promise<ApiResponse<IPBlacklistEntry>> {
    const response = await api.post(API_ENDPOINTS.SECURITY.IP_BLACKLIST, blacklistData);
    return response.data;
  }

  async updateBlacklistEntry(id: string, blacklistData: Partial<IPBlacklistEntry>): Promise<ApiResponse<IPBlacklistEntry>> {
    const response = await api.put(buildUrl(API_ENDPOINTS.SECURITY.IP_BLACKLIST, { id }), blacklistData);
    return response.data;
  }

  async removeFromBlacklist(id: string): Promise<ApiResponse<void>> {
    const response = await api.delete(buildUrl(API_ENDPOINTS.SECURITY.IP_BLACKLIST, { id }));
    return response.data;
  }

  async checkIPStatus(ipAddress: string): Promise<{ isBlacklisted: boolean; entry?: IPBlacklistEntry }> {
    try {
      const response = await api.get(`${API_ENDPOINTS.SECURITY.IP_BLACKLIST}/check`, { params: { ip: ipAddress } });
      return response.data;
    } catch (error) {
      return { isBlacklisted: false };
    }
  }

  // Risk Scoring
  async getRiskScores(filters?: SecurityFilters): Promise<PaginatedResponse<RiskScore>> {
    const response = await api.get(API_ENDPOINTS.SECURITY.RISK_SCORES, { params: filters });
    return response.data;
  }

  async getRiskScoreById(id: string): Promise<RiskScore> {
    const response = await api.get(buildUrl(API_ENDPOINTS.SECURITY.RISK_SCORES, { id }));
    return response.data;
  }

  async calculateRiskScore(data: { userId?: string; ipAddress?: string; sessionId?: string }): Promise<ApiResponse<RiskScore>> {
    const response = await api.post(API_ENDPOINTS.SECURITY.RISK_SCORES, data);
    return response.data;
  }

  async updateRiskScore(id: string, riskData: Partial<RiskScore>): Promise<ApiResponse<RiskScore>> {
    const response = await api.put(buildUrl(API_ENDPOINTS.SECURITY.RISK_SCORES, { id }), riskData);
    return response.data;
  }

  // Security Events
  async getSecurityEvents(filters?: SecurityFilters): Promise<PaginatedResponse<SecurityEvent>> {
    const response = await api.get(API_ENDPOINTS.SECURITY.EVENTS, { params: filters });
    return response.data;
  }

  async getSecurityEventById(id: string): Promise<SecurityEvent> {
    const response = await api.get(buildUrl(API_ENDPOINTS.SECURITY.EVENTS, { id }));
    return response.data;
  }

  async createSecurityEvent(eventData: Omit<SecurityEvent, 'id' | 'timestamp'>): Promise<ApiResponse<SecurityEvent>> {
    const response = await api.post(API_ENDPOINTS.SECURITY.EVENTS, eventData);
    return response.data;
  }

  async updateSecurityEvent(id: string, eventData: Partial<SecurityEvent>): Promise<ApiResponse<SecurityEvent>> {
    const response = await api.put(buildUrl(API_ENDPOINTS.SECURITY.EVENTS, { id }), eventData);
    return response.data;
  }

  // Security Analytics
  async getSecurityStats(filters?: SecurityFilters): Promise<SecurityStats> {
    const response = await api.get(`${API_ENDPOINTS.SECURITY.THREATS}/stats`, { params: filters });
    return response.data;
  }

  async exportSecurityData(filters?: SecurityFilters, format: 'csv' | 'json' = 'csv'): Promise<Blob> {
    const response = await api.get(`${API_ENDPOINTS.SECURITY.THREATS}/export`, { 
      params: { ...filters, format },
      responseType: 'blob'
    });
    return response.data;
  }

  // Real-time Security Monitoring
  async getActiveThreats(): Promise<SecurityThreat[]> {
    const response = await api.get(`${API_ENDPOINTS.SECURITY.THREATS}/active`);
    return response.data;
  }

  async getSecurityAlerts(): Promise<SecurityEvent[]> {
    const response = await api.get(`${API_ENDPOINTS.SECURITY.EVENTS}/alerts`);
    return response.data;
  }

  // Security Configuration
  async updateSecuritySettings(settings: {
    riskThreshold: number;
    autoBlockIPs: boolean;
    threatDetectionEnabled: boolean;
    notificationSettings: Record<string, boolean>;
  }): Promise<ApiResponse<void>> {
    const response = await api.put(`${API_ENDPOINTS.SECURITY.THREATS}/settings`, settings);
    return response.data;
  }

  async getSecuritySettings(): Promise<{
    riskThreshold: number;
    autoBlockIPs: boolean;
    threatDetectionEnabled: boolean;
    notificationSettings: Record<string, boolean>;
  }> {
    const response = await api.get(`${API_ENDPOINTS.SECURITY.THREATS}/settings`);
    return response.data;
  }
}

export default new SecurityService();
