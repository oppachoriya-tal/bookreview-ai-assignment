import api, { API_ENDPOINTS, ApiResponse, PaginationParams, PaginatedResponse, buildUrl } from './api';

// Encryption Types
export interface EncryptionKey {
  id: string;
  name: string;
  type: 'symmetric' | 'asymmetric' | 'hash' | 'hmac';
  algorithm: 'AES-256-GCM' | 'RSA-4096' | 'ChaCha20-Poly1305' | 'Ed25519' | 'SHA-256' | 'SHA-512' | 'HMAC-SHA256';
  keySize: number;
  purpose: 'encryption' | 'signing' | 'authentication' | 'key_wrapping' | 'tls' | 'general';
  status: 'active' | 'inactive' | 'expired' | 'compromised' | 'rotating';
  createdAt: string;
  expiresAt?: string;
  lastRotated?: string;
  nextRotation?: string;
  rotationInterval: number; // in days
  keyMaterial: string; // encrypted key material
  metadata: Record<string, any>;
  tags: string[];
  version: number;
  parentKeyId?: string; // for key hierarchy
  permissions: string[];
  usageCount: number;
  lastUsed?: string;
}

export interface KeyRotation {
  id: string;
  keyId: string;
  oldKeyId?: string;
  type: 'scheduled' | 'emergency' | 'compromise' | 'expiry';
  status: 'pending' | 'in_progress' | 'completed' | 'failed' | 'rolled_back';
  startedAt: string;
  completedAt?: string;
  initiatedBy: string;
  reason: string;
  affectedData: string[];
  rollbackPlan?: string;
  rollbackDeadline?: string;
  progress: number; // 0-100
  errors?: string[];
  metadata: Record<string, any>;
}

export interface EncryptionStatus {
  overall: 'healthy' | 'warning' | 'critical' | 'unknown';
  keyHealth: {
    total: number;
    active: number;
    expiring: number;
    expired: number;
    compromised: number;
  };
  rotationStatus: {
    scheduled: number;
    inProgress: number;
    overdue: number;
    failed: number;
  };
  compliance: {
    standards: string[];
    status: 'compliant' | 'non_compliant' | 'partially_compliant';
    lastAssessment: string;
    nextAssessment: string;
    gaps: string[];
  };
  performance: {
    averageEncryptionTime: number;
    averageDecryptionTime: number;
    throughput: number;
    errorRate: number;
  };
  security: {
    keyStrength: 'strong' | 'adequate' | 'weak';
    algorithmSecurity: 'secure' | 'deprecated' | 'insecure';
    keyManagement: 'secure' | 'adequate' | 'insecure';
    lastSecurityAudit: string;
    nextSecurityAudit: string;
  };
  lastUpdated: string;
}

export interface EncryptionMetrics {
  totalKeys: number;
  activeKeys: number;
  expiringKeys: number;
  expiredKeys: number;
  compromisedKeys: number;
  totalRotations: number;
  successfulRotations: number;
  failedRotations: number;
  averageRotationTime: number;
  encryptionOperations: number;
  decryptionOperations: number;
  keyGenerationTime: number;
  errorRate: number;
  complianceScore: number;
}

export interface KeyUsage {
  keyId: string;
  operation: 'encrypt' | 'decrypt' | 'sign' | 'verify' | 'wrap' | 'unwrap';
  resource: string;
  resourceId?: string;
  userId?: string;
  timestamp: string;
  success: boolean;
  duration: number;
  errorMessage?: string;
  metadata: Record<string, any>;
}

export interface EncryptionFilters extends PaginationParams {
  type?: string;
  algorithm?: string;
  purpose?: string;
  status?: string;
  tags?: string[];
  dateFrom?: string;
  dateTo?: string;
  expiring?: boolean;
  compromised?: boolean;
}

// Encryption Service
class EncryptionService {
  // Key Management
  async getKeys(filters?: EncryptionFilters): Promise<PaginatedResponse<EncryptionKey>> {
    const response = await api.get(API_ENDPOINTS.ENCRYPTION.KEYS, { params: filters });
    return response.data;
  }

  async getKeyById(id: string): Promise<EncryptionKey> {
    const response = await api.get(buildUrl(API_ENDPOINTS.ENCRYPTION.KEYS, { id }));
    return response.data;
  }

  async createKey(keyData: Omit<EncryptionKey, 'id' | 'createdAt' | 'version' | 'usageCount' | 'lastUsed'>): Promise<ApiResponse<EncryptionKey>> {
    const response = await api.post(API_ENDPOINTS.ENCRYPTION.KEYS, keyData);
    return response.data;
  }

  async updateKey(id: string, keyData: Partial<EncryptionKey>): Promise<ApiResponse<EncryptionKey>> {
    const response = await api.put(buildUrl(API_ENDPOINTS.ENCRYPTION.KEYS, { id }), keyData);
    return response.data;
  }

  async deleteKey(id: string): Promise<ApiResponse<void>> {
    const response = await api.delete(buildUrl(API_ENDPOINTS.ENCRYPTION.KEYS, { id }));
    return response.data;
  }

  async activateKey(id: string): Promise<ApiResponse<EncryptionKey>> {
    const response = await api.patch(buildUrl(API_ENDPOINTS.ENCRYPTION.KEYS, { id }), { status: 'active' });
    return response.data;
  }

  async deactivateKey(id: string): Promise<ApiResponse<EncryptionKey>> {
    const response = await api.patch(buildUrl(API_ENDPOINTS.ENCRYPTION.KEYS, { id }), { status: 'inactive' });
    return response.data;
  }

  async markKeyCompromised(id: string, reason: string): Promise<ApiResponse<EncryptionKey>> {
    const response = await api.patch(buildUrl(API_ENDPOINTS.ENCRYPTION.KEYS, { id }), { 
      status: 'compromised',
      metadata: { compromiseReason: reason, compromisedAt: new Date().toISOString() }
    });
    return response.data;
  }

  // Key Rotation
  async getKeyRotations(filters?: EncryptionFilters): Promise<PaginatedResponse<KeyRotation>> {
    const response = await api.get(API_ENDPOINTS.ENCRYPTION.KEYS + '/rotations', { params: filters });
    return response.data;
  }

  async getKeyRotationById(id: string): Promise<KeyRotation> {
    const response = await api.get(buildUrl(API_ENDPOINTS.ENCRYPTION.KEYS, { id }) + '/rotations');
    return response.data;
  }

  async initiateKeyRotation(keyId: string, rotationData: {
    type: string;
    reason: string;
    rollbackPlan?: string;
    rollbackDeadline?: string;
  }): Promise<ApiResponse<KeyRotation>> {
    const response = await api.post(API_ENDPOINTS.ENCRYPTION.KEYS + '/rotations', {
      keyId,
      ...rotationData
    });
    return response.data;
  }

  async updateRotationProgress(id: string, progress: number, errors?: string[]): Promise<ApiResponse<KeyRotation>> {
    const response = await api.patch(buildUrl(API_ENDPOINTS.ENCRYPTION.KEYS, { id }) + '/rotations', {
      progress,
      errors,
      ...(progress === 100 && { completedAt: new Date().toISOString(), status: 'completed' })
    });
    return response.data;
  }

  async completeKeyRotation(id: string): Promise<ApiResponse<KeyRotation>> {
    const response = await api.post(buildUrl(API_ENDPOINTS.ENCRYPTION.KEYS, { id }) + '/rotations/complete');
    return response.data;
  }

  async rollbackKeyRotation(id: string, reason: string): Promise<ApiResponse<KeyRotation>> {
    const response = await api.post(buildUrl(API_ENDPOINTS.ENCRYPTION.KEYS, { id }) + '/rotations/rollback', { reason });
    return response.data;
  }

  // Key Operations
  async encryptData(keyId: string, data: string, options?: {
    algorithm?: string;
    iv?: string;
    aad?: string;
    metadata?: Record<string, any>;
  }): Promise<ApiResponse<{
    encryptedData: string;
    iv: string;
    tag: string;
    keyId: string;
    algorithm: string;
    timestamp: string;
  }>> {
    const response = await api.post(buildUrl(API_ENDPOINTS.ENCRYPTION.KEYS, { id: keyId }) + '/encrypt', {
      data,
      ...options
    });
    return response.data;
  }

  async decryptData(keyId: string, encryptedData: string, options?: {
    iv: string;
    tag: string;
    aad?: string;
  }): Promise<ApiResponse<{
    decryptedData: string;
    keyId: string;
    algorithm: string;
    timestamp: string;
  }>> {
    const response = await api.post(buildUrl(API_ENDPOINTS.ENCRYPTION.KEYS, { id: keyId }) + '/decrypt', {
      encryptedData,
      ...options
    });
    return response.data;
  }

  async signData(keyId: string, data: string, options?: {
    algorithm?: string;
    metadata?: Record<string, any>;
  }): Promise<ApiResponse<{
    signature: string;
    keyId: string;
    algorithm: string;
    timestamp: string;
  }>> {
    const response = await api.post(buildUrl(API_ENDPOINTS.ENCRYPTION.KEYS, { id: keyId }) + '/sign', {
      data,
      ...options
    });
    return response.data;
  }

  async verifySignature(keyId: string, data: string, signature: string, options?: {
    algorithm?: string;
  }): Promise<ApiResponse<{
    valid: boolean;
    keyId: string;
    algorithm: string;
    timestamp: string;
  }>> {
    const response = await api.post(buildUrl(API_ENDPOINTS.ENCRYPTION.KEYS, { id: keyId }) + '/verify', {
      data,
      signature,
      ...options
    });
    return response.data;
  }

  async wrapKey(keyId: string, keyToWrap: string, options?: {
    algorithm?: string;
    metadata?: Record<string, any>;
  }): Promise<ApiResponse<{
    wrappedKey: string;
    keyId: string;
    algorithm: string;
    timestamp: string;
  }>> {
    const response = await api.post(buildUrl(API_ENDPOINTS.ENCRYPTION.KEYS, { id: keyId }) + '/wrap', {
      keyToWrap,
      ...options
    });
    return response.data;
  }

  async unwrapKey(keyId: string, wrappedKey: string, options?: {
    algorithm?: string;
  }): Promise<ApiResponse<{
    unwrappedKey: string;
    keyId: string;
    algorithm: string;
    timestamp: string;
  }>> {
    const response = await api.post(buildUrl(API_ENDPOINTS.ENCRYPTION.KEYS, { id: keyId }) + '/unwrap', {
      wrappedKey,
      ...options
    });
    return response.data;
  }

  // Key Generation
  async generateKey(keyData: {
    name: string;
    type: string;
    algorithm: string;
    keySize: number;
    purpose: string;
    rotationInterval?: number;
    tags?: string[];
    metadata?: Record<string, any>;
  }): Promise<ApiResponse<EncryptionKey>> {
    const response = await api.post(API_ENDPOINTS.ENCRYPTION.KEYS + '/generate', keyData);
    return response.data;
  }

  async generateKeyPair(keyData: {
    name: string;
    algorithm: string;
    keySize: number;
    purpose: string;
    rotationInterval?: number;
    tags?: string[];
    metadata?: Record<string, any>;
  }): Promise<ApiResponse<{
    publicKey: EncryptionKey;
    privateKey: EncryptionKey;
  }>> {
    const response = await api.post(API_ENDPOINTS.ENCRYPTION.KEYS + '/generate-pair', keyData);
    return response.data;
  }

  // Status and Health
  async getEncryptionStatus(): Promise<EncryptionStatus> {
    const response = await api.get(API_ENDPOINTS.ENCRYPTION.STATUS);
    return response.data;
  }

  async getEncryptionMetrics(filters?: EncryptionFilters): Promise<EncryptionMetrics> {
    const response = await api.get(API_ENDPOINTS.ENCRYPTION.KEYS + '/metrics', { params: filters });
    return response.data;
  }

  async getKeyUsage(keyId: string, filters?: EncryptionFilters): Promise<PaginatedResponse<KeyUsage>> {
    const response = await api.get(buildUrl(API_ENDPOINTS.ENCRYPTION.KEYS, { id: keyId }) + '/usage', { params: filters });
    return response.data;
  }

  // Key Backup and Recovery
  async backupKey(keyId: string, backupOptions: {
    format: 'pem' | 'der' | 'json' | 'encrypted';
    password?: string;
    includeMetadata?: boolean;
  }): Promise<ApiResponse<{
    backupData: string;
    format: string;
    timestamp: string;
    checksum: string;
  }>> {
    const response = await api.post(buildUrl(API_ENDPOINTS.ENCRYPTION.KEYS, { id: keyId }) + '/backup', backupOptions);
    return response.data;
  }

  async restoreKey(backupData: string, restoreOptions: {
    format: string;
    password?: string;
    overwrite?: boolean;
    metadata?: Record<string, any>;
  }): Promise<ApiResponse<EncryptionKey>> {
    const response = await api.post(API_ENDPOINTS.ENCRYPTION.KEYS + '/restore', {
      backupData,
      ...restoreOptions
    });
    return response.data;
  }

  // Key Import/Export
  async importKey(keyData: {
    name: string;
    type: string;
    algorithm: string;
    keySize: number;
    purpose: string;
    keyMaterial: string;
    format: string;
    password?: string;
    tags?: string[];
    metadata?: Record<string, any>;
  }): Promise<ApiResponse<EncryptionKey>> {
    const response = await api.post(API_ENDPOINTS.ENCRYPTION.KEYS + '/import', keyData);
    return response.data;
  }

  async exportKey(keyId: string, exportOptions: {
    format: 'pem' | 'der' | 'json' | 'raw';
    includePrivateKey?: boolean;
    password?: string;
  }): Promise<ApiResponse<{
    keyData: string;
    format: string;
    timestamp: string;
  }>> {
    const response = await api.post(buildUrl(API_ENDPOINTS.ENCRYPTION.KEYS, { id: keyId }) + '/export', exportOptions);
    return response.data;
  }

  // Key Policies and Compliance
  async getKeyPolicies(): Promise<{
    rotationPolicies: Record<string, any>;
    usagePolicies: Record<string, any>;
    securityPolicies: Record<string, any>;
    compliancePolicies: Record<string, any>;
  }> {
    const response = await api.get(API_ENDPOINTS.ENCRYPTION.KEYS + '/policies');
    return response.data;
  }

  async updateKeyPolicies(policies: {
    rotationPolicies?: Record<string, any>;
    usagePolicies?: Record<string, any>;
    securityPolicies?: Record<string, any>;
    compliancePolicies?: Record<string, any>;
  }): Promise<ApiResponse<void>> {
    const response = await api.put(API_ENDPOINTS.ENCRYPTION.KEYS + '/policies', policies);
    return response.data;
  }

  // Key Monitoring and Alerts
  async getKeyAlerts(): Promise<{
    expiringKeys: EncryptionKey[];
    compromisedKeys: EncryptionKey[];
    failedRotations: KeyRotation[];
    securityIssues: string[];
  }> {
    const response = await api.get(API_ENDPOINTS.ENCRYPTION.KEYS + '/alerts');
    return response.data;
  }

  async getKeyHealthCheck(): Promise<{
    status: 'healthy' | 'warning' | 'critical';
    issues: string[];
    recommendations: string[];
    lastCheck: string;
    nextCheck: string;
  }> {
    const response = await api.get(API_ENDPOINTS.ENCRYPTION.KEYS + '/health');
    return response.data;
  }

  // Bulk Operations
  async bulkRotateKeys(keyIds: string[], rotationData: {
    type: string;
    reason: string;
    rollbackPlan?: string;
  }): Promise<ApiResponse<{
    total: number;
    successful: number;
    failed: number;
    errors: Record<string, string>;
  }>> {
    const response = await api.post(API_ENDPOINTS.ENCRYPTION.KEYS + '/bulk-rotate', {
      keyIds,
      ...rotationData
    });
    return response.data;
  }

  async bulkUpdateKeys(keyIds: string[], updates: Partial<EncryptionKey>): Promise<ApiResponse<{
    total: number;
    successful: number;
    failed: number;
    errors: Record<string, string>;
  }>> {
    const response = await api.put(API_ENDPOINTS.ENCRYPTION.KEYS + '/bulk-update', {
      keyIds,
      updates
    });
    return response.data;
  }
}

export default new EncryptionService();
