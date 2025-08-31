import api, { API_ENDPOINTS, ApiResponse, PaginationParams, PaginatedResponse, buildUrl } from './api';

// Content Types
export interface Content {
  id: string;
  title: string;
  content: string;
  contentType: 'review' | 'article' | 'blog' | 'guide' | 'news' | 'announcement';
  status: 'draft' | 'pending' | 'published' | 'rejected' | 'archived';
  authorId: string;
  authorName: string;
  authorAvatar?: string;
  bookId?: string;
  bookTitle?: string;
  bookAuthor?: string;
  tags: string[];
  categories: string[];
  seoTitle?: string;
  seoDescription?: string;
  seoKeywords?: string[];
  featuredImage?: string;
  images: string[];
  attachments: string[];
  readingTime?: number;
  wordCount: number;
  viewCount: number;
  likeCount: number;
  commentCount: number;
  shareCount: number;
  publishedAt?: string;
  createdAt: string;
  updatedAt: string;
  version: number;
  workflowId?: string;
  workflowStage?: string;
  moderationStatus: 'pending' | 'approved' | 'rejected' | 'flagged';
  moderationNotes?: string;
  moderationScore?: number;
  isPublic: boolean;
  allowComments: boolean;
  allowSharing: boolean;
  scheduledFor?: string;
  expiresAt?: string;
  language: string;
  region?: string;
  targetAudience?: string[];
  contentWarnings?: string[];
  accessibilityFeatures?: string[];
}

export interface CreateContentData {
  title: string;
  content: string;
  contentType: Content['contentType'];
  bookId?: string;
  tags?: string[];
  categories?: string[];
  seoTitle?: string;
  seoDescription?: string;
  seoKeywords?: string[];
  featuredImage?: string;
  images?: string[];
  attachments?: string[];
  isPublic?: boolean;
  allowComments?: boolean;
  allowSharing?: boolean;
  scheduledFor?: string;
  expiresAt?: string;
  language?: string;
  region?: string;
  targetAudience?: string[];
  contentWarnings?: string[];
  accessibilityFeatures?: string[];
}

export interface UpdateContentData extends Partial<CreateContentData> {
  status?: Content['status'];
  moderationStatus?: Content['moderationStatus'];
  moderationNotes?: string;
  moderationScore?: number;
}

export interface ContentFilters extends PaginationParams {
  status?: Content['status'];
  contentType?: Content['contentType'];
  authorId?: string;
  bookId?: string;
  tags?: string[];
  categories?: string[];
  language?: string;
  region?: string;
  moderationStatus?: Content['moderationStatus'];
  publishedAfter?: string;
  publishedBefore?: string;
  search?: string;
  featured?: boolean;
  trending?: boolean;
}

export interface ContentStats {
  totalContent: number;
  publishedContent: number;
  draftContent: number;
  pendingContent: number;
  rejectedContent: number;
  archivedContent: number;
  totalViews: number;
  totalLikes: number;
  totalComments: number;
  totalShares: number;
  averageReadingTime: number;
  averageWordCount: number;
  topContentTypes: Array<{
    type: string;
    count: number;
    percentage: number;
  }>;
  topCategories: Array<{
    category: string;
    count: number;
    percentage: number;
  }>;
  topTags: Array<{
    tag: string;
    count: number;
    percentage: number;
  }>;
  engagementMetrics: {
    averageViewsPerContent: number;
    averageLikesPerContent: number;
    averageCommentsPerContent: number;
    averageSharesPerContent: number;
  };
  growthMetrics: {
    contentGrowthRate: number;
    viewGrowthRate: number;
    engagementGrowthRate: number;
  };
}

export interface ContentAnalytics {
  contentId: string;
  views: {
    total: number;
    unique: number;
    daily: Array<{ date: string; count: number }>;
    weekly: Array<{ week: string; count: number }>;
    monthly: Array<{ month: string; count: number }>;
  };
  engagement: {
    likes: number;
    comments: number;
    shares: number;
    bookmarks: number;
    timeOnPage: number;
    bounceRate: number;
  };
  traffic: {
    sources: Array<{ source: string; count: number; percentage: number }>;
    referrers: Array<{ referrer: string; count: number; percentage: number }>;
    devices: Array<{ device: string; count: number; percentage: number }>;
    locations: Array<{ location: string; count: number; percentage: number }>;
  };
  seo: {
    searchRankings: Array<{ keyword: string; position: number; volume: number }>;
    clickThroughRate: number;
    impressions: number;
    organicTraffic: number;
  };
  performance: {
    loadTime: number;
    coreWebVitals: {
      lcp: number;
      fid: number;
      cls: number;
    };
    accessibility: number;
    seo: number;
    bestPractices: number;
  };
}

export interface ContentVersion {
  id: string;
  contentId: string;
  version: number;
  title: string;
  content: string;
  changes: string[];
  authorId: string;
  authorName: string;
  createdAt: string;
  isPublished: boolean;
}

export interface PublishingWorkflow {
  id: string;
  name: string;
  description: string;
  stages: WorkflowStage[];
  isActive: boolean;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface WorkflowStage {
  id: string;
  name: string;
  description: string;
  order: number;
  requiredRoles: string[];
  requiredApprovals: number;
  autoApprove: boolean;
  actions: string[];
  notifications: string[];
}

export interface ModerationItem {
  id: string;
  contentId: string;
  contentType: string;
  title: string;
  content: string;
  authorId: string;
  authorName: string;
  status: 'pending' | 'approved' | 'rejected' | 'flagged' | 'escalated';
  priority: 'low' | 'medium' | 'high' | 'critical';
  assignedTo?: string;
  assignedToName?: string;
  submittedAt: string;
  assignedAt?: string;
  resolvedAt?: string;
  moderationScore?: number;
  flags: string[];
  notes: string[];
  actions: string[];
  workflowStage: string;
  autoModeration: boolean;
  aiModeration: boolean;
  humanModeration: boolean;
}

export interface ModerationRule {
  id: string;
  name: string;
  description: string;
  conditions: ModerationCondition[];
  actions: ModerationAction[];
  priority: number;
  isActive: boolean;
  appliesTo: string[];
  createdAt: string;
  updatedAt: string;
}

export interface ModerationCondition {
  field: string;
  operator: 'equals' | 'contains' | 'regex' | 'greater_than' | 'less_than' | 'in' | 'not_in';
  value: any;
  caseSensitive?: boolean;
}

export interface ModerationAction {
  type: 'auto_approve' | 'auto_reject' | 'flag' | 'escalate' | 'assign' | 'notify';
  parameters: Record<string, any>;
}

class ContentService {
  // Content Management
  async getContent(filters?: ContentFilters): Promise<ApiResponse<PaginatedResponse<Content>>> {
    try {
      const params = new URLSearchParams();
      if (filters) {
        Object.entries(filters).forEach(([key, value]) => {
          if (value !== undefined && value !== null) {
            if (Array.isArray(value)) {
              value.forEach(v => params.append(key, v));
            } else {
              params.append(key, String(value));
            }
          }
        });
      }
      
      const response = await api.get(`${API_ENDPOINTS.CONTENT.ALL}?${params.toString()}`);
      return response.data;
    } catch (error) {
      throw new Error(`Failed to fetch content: ${error}`);
    }
  }

  async getContentById(id: string): Promise<ApiResponse<Content>> {
    try {
      const response = await api.get(buildUrl(API_ENDPOINTS.CONTENT.BY_ID, { id }));
      return response.data;
    } catch (error) {
      throw new Error(`Failed to fetch content: ${error}`);
    }
  }

  async createContent(data: CreateContentData): Promise<ApiResponse<Content>> {
    try {
      const response = await api.post(API_ENDPOINTS.CONTENT.CREATE, data);
      return response.data;
    } catch (error) {
      throw new Error(`Failed to create content: ${error}`);
    }
  }

  async updateContent(id: string, data: UpdateContentData): Promise<ApiResponse<Content>> {
    try {
      const response = await api.put(buildUrl(API_ENDPOINTS.CONTENT.UPDATE, { id }), data);
      return response.data;
    } catch (error) {
      throw new Error(`Failed to update content: ${error}`);
    }
  }

  async deleteContent(id: string): Promise<ApiResponse<void>> {
    try {
      const response = await api.delete(buildUrl(API_ENDPOINTS.CONTENT.DELETE, { id }));
      return response.data;
    } catch (error) {
      throw new Error(`Failed to delete content: ${error}`);
    }
  }

  // Publishing Workflows
  async publishContent(id: string): Promise<ApiResponse<Content>> {
    try {
      const response = await api.post(buildUrl(API_ENDPOINTS.CONTENT.PUBLISH, { id }));
      return response.data;
    } catch (error) {
      throw new Error(`Failed to publish content: ${error}`);
    }
  }

  async unpublishContent(id: string): Promise<ApiResponse<Content>> {
    try {
      const response = await api.post(buildUrl(API_ENDPOINTS.CONTENT.UNPUBLISH, { id }));
      return response.data;
    } catch (error) {
      throw new Error(`Failed to unpublish content: ${error}`);
    }
  }

  async saveAsDraft(id: string): Promise<ApiResponse<Content>> {
    try {
      const response = await api.post(buildUrl(API_ENDPOINTS.CONTENT.DRAFT, { id }));
      return response.data;
    } catch (error) {
      throw new Error(`Failed to save content as draft: ${error}`);
    }
  }

  async getContentVersions(id: string): Promise<ApiResponse<ContentVersion[]>> {
    try {
      const response = await api.get(buildUrl(API_ENDPOINTS.CONTENT.VERSIONS, { id }));
      return response.data;
    } catch (error) {
      throw new Error(`Failed to fetch content versions: ${error}`);
    }
  }

  async restoreVersion(contentId: string, versionId: string): Promise<ApiResponse<Content>> {
    try {
      const response = await api.post(buildUrl(API_ENDPOINTS.CONTENT.RESTORE, { id: contentId, versionId }));
      return response.data;
    } catch (error) {
      throw new Error(`Failed to restore content version: ${error}`);
    }
  }

  // Content Moderation
  async moderateContent(id: string, action: 'approve' | 'reject' | 'flag', notes?: string): Promise<ApiResponse<Content>> {
    try {
      const endpoint = action === 'approve' 
        ? API_ENDPOINTS.CONTENT.APPROVE 
        : action === 'reject' 
        ? API_ENDPOINTS.CONTENT.REJECT 
        : API_ENDPOINTS.CONTENT.FLAG;
      
      const response = await api.post(buildUrl(endpoint, { id }), { notes });
      return response.data;
    } catch (error) {
      throw new Error(`Failed to moderate content: ${error}`);
    }
  }

  // Content Statistics
  async getContentStats(): Promise<ApiResponse<ContentStats>> {
    try {
      const response = await api.get(API_ENDPOINTS.CONTENT.STATS);
      return response.data;
    } catch (error) {
      throw new Error(`Failed to fetch content statistics: ${error}`);
    }
  }

  // Content Analytics
  async getContentAnalytics(id: string): Promise<ApiResponse<ContentAnalytics>> {
    try {
      const response = await api.get(buildUrl(API_ENDPOINTS.CONTENT.ANALYTICS, { id }));
      return response.data;
    } catch (error) {
      throw new Error(`Failed to fetch content analytics: ${error}`);
    }
  }

  // SEO Management
  async updateContentSEO(id: string, seoData: {
    title?: string;
    description?: string;
    keywords?: string[];
  }): Promise<ApiResponse<Content>> {
    try {
      const response = await api.put(buildUrl(API_ENDPOINTS.CONTENT.SEO, { id }), seoData);
      return response.data;
    } catch (error) {
      throw new Error(`Failed to update content SEO: ${error}`);
    }
  }

  // Content Export
  async exportContent(filters?: ContentFilters, format: 'json' | 'csv' | 'pdf' = 'json'): Promise<ApiResponse<string>> {
    try {
      const params = new URLSearchParams();
      if (filters) {
        Object.entries(filters).forEach(([key, value]) => {
          if (value !== undefined && value !== null) {
            if (Array.isArray(value)) {
              value.forEach(v => params.append(key, v));
            } else {
              params.append(key, String(value));
            }
          }
        });
      }
      params.append('format', format);
      
      const response = await api.get(`${API_ENDPOINTS.CONTENT.EXPORT}?${params.toString()}`);
      return response.data;
    } catch (error) {
      throw new Error(`Failed to export content: ${error}`);
    }
  }

  // Publishing Workflows
  async getPublishingWorkflows(): Promise<ApiResponse<PublishingWorkflow[]>> {
    try {
      const response = await api.get(API_ENDPOINTS.PUBLISHING.WORKFLOWS);
      return response.data;
    } catch (error) {
      throw new Error(`Failed to fetch publishing workflows: ${error}`);
    }
  }

  async getPublishingWorkflowById(id: string): Promise<ApiResponse<PublishingWorkflow>> {
    try {
      const response = await api.get(buildUrl(API_ENDPOINTS.PUBLISHING.WORKFLOW_BY_ID, { id }));
      return response.data;
    } catch (error) {
      throw new Error(`Failed to fetch publishing workflow: ${error}`);
    }
  }

  // Moderation Queue
  async getModerationQueue(filters?: {
    status?: string;
    priority?: string;
    assignedTo?: string;
    contentType?: string;
  }): Promise<ApiResponse<PaginatedResponse<ModerationItem>>> {
    try {
      const params = new URLSearchParams();
      if (filters) {
        Object.entries(filters).forEach(([key, value]) => {
          if (value !== undefined && value !== null) {
            params.append(key, String(value));
          }
        });
      }
      
      const response = await api.get(`${API_ENDPOINTS.MODERATION.QUEUE}?${params.toString()}`);
      return response.data;
    } catch (error) {
      throw new Error(`Failed to fetch moderation queue: ${error}`);
    }
  }

  async moderateItem(itemId: string, action: 'approve' | 'reject' | 'flag' | 'escalate', notes?: string): Promise<ApiResponse<ModerationItem>> {
    try {
      const endpoint = action === 'approve' 
        ? API_ENDPOINTS.MODERATION.APPROVE 
        : action === 'reject' 
        ? API_ENDPOINTS.MODERATION.REJECT 
        : action === 'flag' 
        ? API_ENDPOINTS.MODERATION.FLAG 
        : API_ENDPOINTS.MODERATION.ESCALATE;
      
      const response = await api.post(buildUrl(endpoint, { id: itemId }), { notes });
      return response.data;
    } catch (error) {
      throw new Error(`Failed to moderate item: ${error}`);
    }
  }

  async assignModerationItem(itemId: string, assigneeId: string): Promise<ApiResponse<ModerationItem>> {
    try {
      const response = await api.post(buildUrl(API_ENDPOINTS.MODERATION.ASSIGN, { id: itemId }), { assigneeId });
      return response.data;
    } catch (error) {
      throw new Error(`Failed to assign moderation item: ${error}`);
    }
  }

  // Moderation Rules
  async getModerationRules(): Promise<ApiResponse<ModerationRule[]>> {
    try {
      const response = await api.get(API_ENDPOINTS.MODERATION.RULES);
      return response.data;
    } catch (error) {
      throw new Error(`Failed to fetch moderation rules: ${error}`);
    }
  }

  async createModerationRule(rule: Omit<ModerationRule, 'id' | 'createdAt' | 'updatedAt'>): Promise<ApiResponse<ModerationRule>> {
    try {
      const response = await api.post(API_ENDPOINTS.MODERATION.CREATE_RULE, rule);
      return response.data;
    } catch (error) {
      throw new Error(`Failed to create moderation rule: ${error}`);
    }
  }

  async updateModerationRule(id: string, rule: Partial<ModerationRule>): Promise<ApiResponse<ModerationRule>> {
    try {
      const response = await api.put(buildUrl(API_ENDPOINTS.MODERATION.UPDATE_RULE, { id }), rule);
      return response.data;
    } catch (error) {
      throw new Error(`Failed to update moderation rule: ${error}`);
    }
  }

  async deleteModerationRule(id: string): Promise<ApiResponse<void>> {
    try {
      const response = await api.delete(buildUrl(API_ENDPOINTS.MODERATION.DELETE_RULE, { id }));
      return response.data;
    } catch (error) {
      throw new Error(`Failed to delete moderation rule: ${error}`);
    }
  }

  // SEO Management
  async getSEOMetadata(contentId: string): Promise<ApiResponse<{
    title: string;
    description: string;
    keywords: string[];
    ogImage?: string;
    canonicalUrl?: string;
    structuredData?: any;
  }>> {
    try {
      const response = await api.get(buildUrl(API_ENDPOINTS.SEO.METADATA_BY_ID, { id: contentId }));
      return response.data;
    } catch (error) {
      throw new Error(`Failed to fetch SEO metadata: ${error}`);
    }
  }

  async updateSEOMetadata(contentId: string, metadata: {
    title?: string;
    description?: string;
    keywords?: string[];
    ogImage?: string;
    canonicalUrl?: string;
    structuredData?: any;
  }): Promise<ApiResponse<any>> {
    try {
      const response = await api.put(buildUrl(API_ENDPOINTS.SEO.UPDATE_METADATA, { id: contentId }), metadata);
      return response.data;
    } catch (error) {
      throw new Error(`Failed to update SEO metadata: ${error}`);
    }
  }

  async generateSitemap(): Promise<ApiResponse<string>> {
    try {
      const response = await api.post(API_ENDPOINTS.SEO.GENERATE_SITEMAP);
      return response.data;
    } catch (error) {
      throw new Error(`Failed to generate sitemap: ${error}`);
    }
  }

  // Content Search and Discovery
  async searchContent(query: string, filters?: ContentFilters): Promise<ApiResponse<PaginatedResponse<Content>>> {
    try {
      const searchFilters = { ...filters, search: query };
      return await this.getContent(searchFilters);
    } catch (error) {
      throw new Error(`Failed to search content: ${error}`);
    }
  }

  async getFeaturedContent(limit: number = 10): Promise<ApiResponse<Content[]>> {
    try {
      const filters: ContentFilters = { featured: true, limit };
      const response = await this.getContent(filters);
      return {
        ...response,
        data: response.data?.data || []
      };
    } catch (error) {
      throw new Error(`Failed to fetch featured content: ${error}`);
    }
  }

  async getTrendingContent(limit: number = 10): Promise<ApiResponse<Content[]>> {
    try {
      const filters: ContentFilters = { trending: true, limit };
      const response = await this.getContent(filters);
      return {
        ...response,
        data: response.data?.data || []
      };
    } catch (error) {
      throw new Error(`Failed to fetch trending content: ${error}`);
    }
  }

  // Content Engagement
  async likeContent(id: string): Promise<ApiResponse<{ likeCount: number }>> {
    try {
      // This would typically be a separate endpoint, but for now we'll simulate it
      const content = await this.getContentById(id);
      if (content.data) {
        const updatedContent = await this.updateContent(id, {
          likeCount: (content.data.likeCount || 0) + 1
        });
        return {
          success: true,
          data: { likeCount: updatedContent.data?.likeCount || 0 }
        };
      }
      throw new Error('Content not found');
    } catch (error) {
      throw new Error(`Failed to like content: ${error}`);
    }
  }

  async unlikeContent(id: string): Promise<ApiResponse<{ likeCount: number }>> {
    try {
      const content = await this.getContentById(id);
      if (content.data) {
        const updatedContent = await this.updateContent(id, {
          likeCount: Math.max(0, (content.data.likeCount || 0) - 1)
        });
        return {
          success: true,
          data: { likeCount: updatedContent.data?.likeCount || 0 }
        };
      }
      throw new Error('Content not found');
    } catch (error) {
      throw new Error(`Failed to unlike content: ${error}`);
    }
  }

  // Content Scheduling
  async scheduleContent(id: string, scheduledFor: string): Promise<ApiResponse<Content>> {
    try {
      const response = await api.post(buildUrl(API_ENDPOINTS.PUBLISHING.SCHEDULE, { id }), { scheduledFor });
      return response.data;
    } catch (error) {
      throw new Error(`Failed to schedule content: ${error}`);
    }
  }

  async getScheduledContent(): Promise<ApiResponse<Content[]>> {
    try {
      const response = await api.get(API_ENDPOINTS.PUBLISHING.SCHEDULED);
      return response.data;
    } catch (error) {
      throw new Error(`Failed to fetch scheduled content: ${error}`);
    }
  }

  async cancelScheduledContent(id: string): Promise<ApiResponse<void>> {
    try {
      const response = await api.delete(buildUrl(API_ENDPOINTS.PUBLISHING.CANCEL_SCHEDULE, { id }));
      return response.data;
    } catch (error) {
      throw new Error(`Failed to cancel scheduled content: ${error}`);
    }
  }
}

export default new ContentService();
