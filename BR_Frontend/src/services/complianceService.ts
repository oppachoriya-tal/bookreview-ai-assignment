import api, { API_ENDPOINTS, ApiResponse, PaginationParams, PaginatedResponse, buildUrl } from './api';

// Compliance Types
export interface ComplianceFramework {
  id: string;
  name: string;
  version: string;
  description: string;
  category: 'security' | 'privacy' | 'financial' | 'industry' | 'international' | 'other';
  status: 'active' | 'deprecated' | 'draft';
  effectiveDate: string;
  expiryDate?: string;
  requirements: ComplianceRequirement[];
  controls: ComplianceControl[];
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  applicableTo: string[];
  documentation: string[];
  lastUpdated: string;
  updatedBy: string;
}

export interface ComplianceRequirement {
  id: string;
  code: string;
  title: string;
  description: string;
  category: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  mandatory: boolean;
  evidenceRequired: boolean;
  frequency: 'once' | 'monthly' | 'quarterly' | 'annually' | 'continuous';
  responsibleTeam: string;
  lastAssessed?: string;
  nextAssessment?: string;
  status: 'not_assessed' | 'compliant' | 'non_compliant' | 'partially_compliant' | 'exempt';
  notes?: string;
}

export interface ComplianceControl {
  id: string;
  requirementId: string;
  name: string;
  description: string;
  type: 'preventive' | 'detective' | 'corrective' | 'deterrent';
  implementation: 'automated' | 'manual' | 'hybrid';
  effectiveness: 'high' | 'medium' | 'low';
  cost: 'low' | 'medium' | 'high';
  lastTested?: string;
  nextTestDate?: string;
  testResults?: string;
  status: 'active' | 'inactive' | 'deprecated';
}

export interface ComplianceAssessment {
  id: string;
  frameworkId: string;
  name: string;
  description: string;
  type: 'initial' | 'periodic' | 'follow_up' | 'remediation';
  status: 'planned' | 'in_progress' | 'completed' | 'cancelled';
  startDate: string;
  endDate?: string;
  assessor: string;
  scope: string[];
  methodology: string;
  findings: ComplianceFinding[];
  overallScore: number;
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  recommendations: string[];
  nextAssessmentDate?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface ComplianceFinding {
  id: string;
  requirementId: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  category: 'technical' | 'process' | 'documentation' | 'training' | 'other';
  description: string;
  impact: string;
  likelihood: 'low' | 'medium' | 'high';
  riskScore: number;
  remediation: string;
  estimatedCost: number;
  estimatedEffort: string;
  assignedTo?: string;
  dueDate?: string;
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  resolutionNotes?: string;
  resolvedAt?: string;
  resolvedBy?: string;
}

export interface ComplianceReport {
  id: string;
  title: string;
  type: 'assessment' | 'audit' | 'status' | 'trend' | 'executive';
  frameworkId: string;
  period: {
    start: string;
    end: string;
  };
  executiveSummary: string;
  keyFindings: string[];
  riskAssessment: string;
  complianceStatus: {
    overall: 'compliant' | 'non_compliant' | 'partially_compliant';
    byCategory: Record<string, string>;
    byRequirement: Record<string, string>;
  };
  recommendations: string[];
  actionItems: string[];
  attachments: string[];
  generatedBy: string;
  generatedAt: string;
  approvedBy?: string;
  approvedAt?: string;
  status: 'draft' | 'review' | 'approved' | 'published';
}

export interface ComplianceFilters extends PaginationParams {
  framework?: string;
  category?: string;
  status?: string;
  riskLevel?: string;
  dateFrom?: string;
  dateTo?: string;
  assessor?: string;
  team?: string;
}

export interface ComplianceStats {
  totalFrameworks: number;
  activeFrameworks: number;
  totalRequirements: number;
  compliantRequirements: number;
  nonCompliantRequirements: number;
  pendingAssessments: number;
  completedAssessments: number;
  averageComplianceScore: number;
  riskDistribution: Record<string, number>;
  upcomingDeadlines: number;
}

// Compliance Service
class ComplianceService {
  // Framework Management
  async getFrameworks(filters?: ComplianceFilters): Promise<PaginatedResponse<ComplianceFramework>> {
    const response = await api.get(API_ENDPOINTS.COMPLIANCE.FRAMEWORKS, { params: filters });
    return response.data;
  }

  async getFrameworkById(id: string): Promise<ComplianceFramework> {
    const response = await api.get(buildUrl(API_ENDPOINTS.COMPLIANCE.FRAMEWORKS, { id }));
    return response.data;
  }

  async createFramework(frameworkData: Omit<ComplianceFramework, 'id' | 'lastUpdated' | 'updatedBy'>): Promise<ApiResponse<ComplianceFramework>> {
    const response = await api.post(API_ENDPOINTS.COMPLIANCE.FRAMEWORKS, frameworkData);
    return response.data;
  }

  async updateFramework(id: string, frameworkData: Partial<ComplianceFramework>): Promise<ApiResponse<ComplianceFramework>> {
    const response = await api.put(buildUrl(API_ENDPOINTS.COMPLIANCE.FRAMEWORKS, { id }), frameworkData);
    return response.data;
  }

  async deleteFramework(id: string): Promise<ApiResponse<void>> {
    const response = await api.delete(buildUrl(API_ENDPOINTS.COMPLIANCE.FRAMEWORKS, { id }));
    return response.data;
  }

  // Requirement Management
  async getRequirements(frameworkId?: string, filters?: ComplianceFilters): Promise<PaginatedResponse<ComplianceRequirement>> {
    const endpoint = frameworkId 
      ? buildUrl(API_ENDPOINTS.COMPLIANCE.REQUIREMENTS, { frameworkId })
      : API_ENDPOINTS.COMPLIANCE.REQUIREMENTS;
    const response = await api.get(endpoint, { params: filters });
    return response.data;
  }

  async getRequirementById(id: string): Promise<ComplianceRequirement> {
    const response = await api.get(buildUrl(API_ENDPOINTS.COMPLIANCE.REQUIREMENTS, { id }));
    return response.data;
  }

  async createRequirement(requirementData: Omit<ComplianceRequirement, 'id'>): Promise<ApiResponse<ComplianceRequirement>> {
    const response = await api.post(API_ENDPOINTS.COMPLIANCE.REQUIREMENTS, requirementData);
    return response.data;
  }

  async updateRequirement(id: string, requirementData: Partial<ComplianceRequirement>): Promise<ApiResponse<ComplianceRequirement>> {
    const response = await api.put(buildUrl(API_ENDPOINTS.COMPLIANCE.REQUIREMENTS, { id }), requirementData);
    return response.data;
  }

  async deleteRequirement(id: string): Promise<ApiResponse<void>> {
    const response = await api.delete(buildUrl(API_ENDPOINTS.COMPLIANCE.REQUIREMENTS, { id }));
    return response.data;
  }

  // Assessment Management
  async getAssessments(filters?: ComplianceFilters): Promise<PaginatedResponse<ComplianceAssessment>> {
    const response = await api.get(API_ENDPOINTS.COMPLIANCE.ASSESSMENTS, { params: filters });
    return response.data;
  }

  async getAssessmentById(id: string): Promise<ComplianceAssessment> {
    const response = await api.get(buildUrl(API_ENDPOINTS.COMPLIANCE.ASSESSMENTS, { id }));
    return response.data;
  }

  async createAssessment(assessmentData: Omit<ComplianceAssessment, 'id' | 'createdAt' | 'updatedAt' | 'createdBy'>): Promise<ApiResponse<ComplianceAssessment>> {
    const response = await api.post(API_ENDPOINTS.COMPLIANCE.ASSESSMENTS, assessmentData);
    return response.data;
  }

  async updateAssessment(id: string, assessmentData: Partial<ComplianceAssessment>): Promise<ApiResponse<ComplianceAssessment>> {
    const response = await api.put(buildUrl(API_ENDPOINTS.COMPLIANCE.ASSESSMENTS, { id }), assessmentData);
    return response.data;
  }

  async deleteAssessment(id: string): Promise<ApiResponse<void>> {
    const response = await api.delete(buildUrl(API_ENDPOINTS.COMPLIANCE.ASSESSMENTS, { id }));
    return response.data;
  }

  async startAssessment(id: string): Promise<ApiResponse<ComplianceAssessment>> {
    const response = await api.post(buildUrl(API_ENDPOINTS.COMPLIANCE.ASSESSMENTS, { id }), { status: 'in_progress' });
    return response.data;
  }

  async completeAssessment(id: string, completionData: { endDate: string; overallScore: number; findings: ComplianceFinding[] }): Promise<ApiResponse<ComplianceAssessment>> {
    const response = await api.post(buildUrl(API_ENDPOINTS.COMPLIANCE.ASSESSMENTS, { id }), { 
      status: 'completed',
      ...completionData
    });
    return response.data;
  }

  // Finding Management
  async getFindings(assessmentId?: string, filters?: ComplianceFilters): Promise<PaginatedResponse<ComplianceFinding>> {
    const endpoint = assessmentId 
      ? buildUrl(API_ENDPOINTS.COMPLIANCE.ASSESSMENTS, { id: assessmentId }) + '/findings'
      : API_ENDPOINTS.COMPLIANCE.ASSESSMENTS + '/findings';
    const response = await api.get(endpoint, { params: filters });
    return response.data;
  }

  async getFindingById(id: string): Promise<ComplianceFinding> {
    const response = await api.get(buildUrl(API_ENDPOINTS.COMPLIANCE.ASSESSMENTS, { id }) + '/findings');
    return response.data;
  }

  async createFinding(findingData: Omit<ComplianceFinding, 'id'>): Promise<ApiResponse<ComplianceFinding>> {
    const response = await api.post(API_ENDPOINTS.COMPLIANCE.ASSESSMENTS + '/findings', findingData);
    return response.data;
  }

  async updateFinding(id: string, findingData: Partial<ComplianceFinding>): Promise<ApiResponse<ComplianceFinding>> {
    const response = await api.put(buildUrl(API_ENDPOINTS.COMPLIANCE.ASSESSMENTS, { id }) + '/findings', findingData);
    return response.data;
  }

  async resolveFinding(id: string, resolutionData: { status: string; resolutionNotes: string; resolvedBy: string }): Promise<ApiResponse<ComplianceFinding>> {
    const response = await api.patch(buildUrl(API_ENDPOINTS.COMPLIANCE.ASSESSMENTS, { id }) + '/findings', {
      ...resolutionData,
      resolvedAt: new Date().toISOString()
    });
    return response.data;
  }

  // Report Management
  async getReports(filters?: ComplianceFilters): Promise<PaginatedResponse<ComplianceReport>> {
    const response = await api.get(API_ENDPOINTS.COMPLIANCE.REPORTS, { params: filters });
    return response.data;
  }

  async getReportById(id: string): Promise<ComplianceReport> {
    const response = await api.get(buildUrl(API_ENDPOINTS.COMPLIANCE.REPORTS, { id }));
    return response.data;
  }

  async createReport(reportData: Omit<ComplianceReport, 'id' | 'generatedAt' | 'generatedBy'>): Promise<ApiResponse<ComplianceReport>> {
    const response = await api.post(API_ENDPOINTS.COMPLIANCE.REPORTS, reportData);
    return response.data;
  }

  async updateReport(id: string, reportData: Partial<ComplianceReport>): Promise<ApiResponse<ComplianceReport>> {
    const response = await api.put(buildUrl(API_ENDPOINTS.COMPLIANCE.REPORTS, { id }), reportData);
    return response.data;
  }

  async deleteReport(id: string): Promise<ApiResponse<void>> {
    const response = await api.delete(buildUrl(API_ENDPOINTS.COMPLIANCE.REPORTS, { id }));
    return response.data;
  }

  async generateReport(assessmentId: string, reportType: string, options?: any): Promise<ApiResponse<ComplianceReport>> {
    const response = await api.post(buildUrl(API_ENDPOINTS.COMPLIANCE.ASSESSMENTS, { id: assessmentId }) + '/reports', {
      type: reportType,
      options
    });
    return response.data;
  }

  async exportReport(id: string, format: 'pdf' | 'docx' | 'xlsx' | 'html' = 'pdf'): Promise<Blob> {
    const response = await api.get(buildUrl(API_ENDPOINTS.COMPLIANCE.REPORTS, { id }) + '/export', {
      params: { format },
      responseType: 'blob'
    });
    return response.data;
  }

  // Compliance Analytics
  async getComplianceStats(filters?: ComplianceFilters): Promise<ComplianceStats> {
    const response = await api.get(API_ENDPOINTS.COMPLIANCE.FRAMEWORKS + '/stats', { params: filters });
    return response.data;
  }

  async getComplianceTrends(period: '30d' | '90d' | '1y' = '90d'): Promise<{
    dates: string[];
    scores: number[];
    requirements: number[];
    findings: number[];
  }> {
    const response = await api.get(API_ENDPOINTS.COMPLIANCE.FRAMEWORKS + '/trends', { params: { period } });
    return response.data;
  }

  async getRiskMatrix(): Promise<{
    likelihood: string[];
    impact: string[];
    matrix: number[][];
  }> {
    const response = await api.get(API_ENDPOINTS.COMPLIANCE.FRAMEWORKS + '/risk-matrix');
    return response.data;
  }

  // Compliance Monitoring
  async getUpcomingDeadlines(days: number = 30): Promise<{
    requirements: ComplianceRequirement[];
    assessments: ComplianceAssessment[];
    findings: ComplianceFinding[];
  }> {
    const response = await api.get(API_ENDPOINTS.COMPLIANCE.FRAMEWORKS + '/deadlines', { params: { days } });
    return response.data;
  }

  async getNonCompliantItems(): Promise<{
    requirements: ComplianceRequirement[];
    findings: ComplianceFinding[];
    summary: Record<string, number>;
  }> {
    const response = await api.get(API_ENDPOINTS.COMPLIANCE.FRAMEWORKS + '/non-compliant');
    return response.data;
  }

  // Compliance Automation
  async scheduleAssessment(scheduleData: {
    frameworkId: string;
    type: string;
    startDate: string;
    assessor: string;
    scope: string[];
  }): Promise<ApiResponse<ComplianceAssessment>> {
    const response = await api.post(API_ENDPOINTS.COMPLIANCE.ASSESSMENTS + '/schedule', scheduleData);
    return response.data;
  }

  async autoAssessRequirement(requirementId: string): Promise<ApiResponse<{
    status: string;
    score: number;
    findings: ComplianceFinding[];
    automated: boolean;
  }>> {
    const response = await api.post(buildUrl(API_ENDPOINTS.COMPLIANCE.REQUIREMENTS, { id: requirementId }) + '/auto-assess');
    return response.data;
  }
}

export default new ComplianceService();
