import axios, { AxiosInstance, AxiosResponse, AxiosError } from 'axios';

// API Configuration
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';

// Create axios instance
const api: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor for authentication
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('authToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response: AxiosResponse) => {
    return response;
  },
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      // Unauthorized - clear token and redirect to login
      localStorage.removeItem('authToken');
      localStorage.removeItem('refreshToken');
      window.location.href = '/auth/login';
    }
    
    if (error.response?.status === 403) {
      // Forbidden - user doesn't have permission
      console.error('Access denied: Insufficient permissions');
    }
    
    if (error.response?.status === 429) {
      // Rate limited
      console.error('Rate limit exceeded. Please try again later.');
    }
    
    return Promise.reject(error);
  }
);

// API Response wrapper
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  code?: string;
}

// Pagination interface
export interface PaginationParams {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// Error handling utility
export const handleApiError = (error: any): string => {
  if (error.response?.data?.message) {
    return error.response.data.message;
  }
  if (error.response?.data?.error) {
    return error.response.data.error;
  }
  if (error.message) {
    return error.message;
  }
  return 'An unexpected error occurred';
};

// API endpoints constants
export const API_ENDPOINTS = {
  // System & Health
  HEALTH: '/health',
  HEALTH_DETAILED: '/health/detailed',
  HEALTH_READY: '/health/ready',
  HEALTH_LIVE: '/health/live',
  METRICS: '/metrics',
  DOCS: '/docs',
  
  // Epic 1-5: Core Business Services
  AUTH: {
    REGISTER: '/api/auth/register',
    LOGIN: '/api/auth/login',
    REFRESH: '/api/auth/refresh',
    LOGOUT: '/api/auth/logout',
    ME: '/api/auth/me',
    PROFILE: '/api/auth/profile',
    CHANGE_PASSWORD: '/api/auth/change-password',
    VERIFY_EMAIL: '/api/auth/verify-email/:token',
    FORGOT_PASSWORD: '/api/auth/forgot-password',
    RESET_PASSWORD: '/api/auth/reset-password/:token',
  },
  
  USERS: {
    ALL: '/api/users',
    BY_ID: '/api/users/:id',
    DISCOVER: '/api/users/discover',
    FOLLOW: '/api/users/follow',
    UNFOLLOW: '/api/users/:id/unfollow',
    FOLLOWERS: '/api/users/:id/followers',
    FOLLOWING: '/api/users/:id/following',
    SUGGESTIONS: '/api/users/:id/suggestions',
    REQUESTS: '/api/users/:id/requests',
    ACCEPT_REQUEST: '/api/users/:id/accept-request',
    REJECT_REQUEST: '/api/users/:id/reject-request',
    UPDATE: '/api/users/:id',
    DELETE: '/api/users/:id',
  },
  
  BOOKS: {
    ALL: '/api/books',
    CREATE: '/api/books',
    BY_ID: '/api/books/:id',
    SEARCH: '/api/books/search',
    TOP_RATED: '/api/books/top-rated',
    RECENT: '/api/books/recent',
    GENRES: '/api/books/genres',
    LANGUAGES: '/api/books/languages',
    FORMATS: '/api/books/formats',
    BY_GENRE: '/api/books/genre/:genre',
    BY_AUTHOR: '/api/books/author/:author',
    STATS: '/api/books/:id/stats',
    UPDATE: '/api/books/:id',
    DELETE: '/api/books/:id',
  },
  
  REVIEWS: {
    ALL: '/api/reviews',
    BY_ID: '/api/reviews/:id',
    CREATE: '/api/books/:bookId/reviews',
    BY_BOOK: '/api/books/:bookId/reviews',
    BY_USER: '/api/users/:userId/reviews',
    BOOK_STATS: '/api/books/:bookId/reviews/stats',
    USER_STATS: '/api/users/:userId/reviews/stats',
    HELPFUL: '/api/books/:bookId/reviews/helpful',
    UPDATE: '/api/reviews/:id',
    DELETE: '/api/reviews/:id',
    LIKE: '/api/reviews/:id/like',
    UNLIKE: '/api/reviews/:id/like',
    TRENDING: '/api/reviews/trending',
    FEATURED: '/api/reviews/featured',
  },
  
  COMMENTS: {
    ALL: '/api/comments',
    BY_ID: '/api/comments/:id',
    CREATE: '/api/reviews/:reviewId/comments',
    REPLY: '/api/comments/:commentId/replies',
    BY_REVIEW: '/api/reviews/:reviewId/comments',
    BY_USER: '/api/users/:userId/comments',
    REPLIES: '/api/comments/:id/replies',
    THREAD: '/api/comments/:id/thread',
    RECENT: '/api/comments/recent',
    SEARCH: '/api/comments/search',
    UPDATE: '/api/comments/:id',
    DELETE: '/api/comments/:id',
    STATS: '/api/comments/stats',
  },
  
  FAVORITES: {
    CREATE: '/api/favorites',
    BY_ID: '/api/favorites/:id',
    BY_USER: '/api/users/:userId/favorites',
    SEARCH: '/api/favorites/search',
    STATS: '/api/favorites/stats',
    UPDATE: '/api/favorites/:bookId',
    DELETE: '/api/favorites/:bookId',
  },
  
  SEARCH: {
    ALL: '/api/search',
    BOOKS: '/api/search/books',
    REVIEWS: '/api/search/reviews',
    USERS: '/api/search/users',
    SUGGESTIONS: '/api/search/suggestions',
    POPULAR: '/api/search/popular',
    TRENDING: '/api/search/trending',
    ANALYTICS: '/api/search/analytics',
    EXPORT: '/api/search/export',
  },
  
  // Epic 6: Social Features & Community
  SOCIAL: {
    POSTS: '/api/social/posts',
    POSTS_BY_ID: '/api/social/posts/:id',
    LIKE_POST: '/api/social/posts/:id/like',
    BOOKMARK_POST: '/api/social/posts/:id/bookmark',
    SHARE_POST: '/api/social/posts/:id/share',
    ACTIVITY_FEED: '/api/social/activity-feed',
    PERSONALIZED_FEED: '/api/social/users/:id/feed',
    TRENDING_POSTS: '/api/social/posts/trending',
    TRENDING_TAGS: '/api/social/tags/trending',
    POSTS_BY_TAG: '/api/social/tags/:tag/posts',
    STATS: '/api/social/stats',
    USER_STATS: '/api/social/users/:id/stats',
    PRIVACY_SETTINGS: '/api/social/users/:id/privacy',
    SEARCH_USERS: '/api/social/search/users',
    SEARCH_POSTS: '/api/social/search/posts',
    NOTIFICATIONS: '/api/social/users/:id/notifications',
    MARK_NOTIFICATION_READ: '/api/social/notifications/:id/read',
    EXPORT_DATA: '/api/social/users/:id/export',
    INSIGHTS: '/api/social/users/:id/insights',
  },
  
  // Epic 5: Content Management & Publishing
  CONTENT: {
    ALL: '/api/content',
    BY_ID: '/api/content/:id',
    CREATE: '/api/content',
    UPDATE: '/api/content/:id',
    DELETE: '/api/content/:id',
    PUBLISH: '/api/content/:id/publish',
    UNPUBLISH: '/api/content/:id/unpublish',
    DRAFT: '/api/content/:id/draft',
    VERSIONS: '/api/content/:id/versions',
    RESTORE: '/api/content/:id/versions/:versionId/restore',
    MODERATE: '/api/content/:id/moderate',
    APPROVE: '/api/content/:id/approve',
    REJECT: '/api/content/:id/reject',
    FLAG: '/api/content/:id/flag',
    STATS: '/api/content/stats',
    ANALYTICS: '/api/content/:id/analytics',
    SEO: '/api/content/:id/seo',
    EXPORT: '/api/content/export',
  },
  
  MEDIA: {
    ALL: '/api/media',
    BY_ID: '/api/media/:id',
    UPLOAD: '/api/media/upload',
    UPLOAD_MULTIPLE: '/api/media/upload-multiple',
    UPDATE: '/api/media/:id',
    DELETE: '/api/media/:id',
    PROCESS: '/api/media/:id/process',
    OPTIMIZE: '/api/media/:id/optimize',
    RESIZE: '/api/media/:id/resize',
    CROP: '/api/media/:id/crop',
    FILTERS: '/api/media/:id/filters',
    METADATA: '/api/media/:id/metadata',
    STORAGE: '/api/media/storage',
    QUOTA: '/api/media/quota',
    ANALYTICS: '/api/media/analytics',
  },
  
  PUBLISHING: {
    WORKFLOWS: '/api/publishing/workflows',
    WORKFLOW_BY_ID: '/api/publishing/workflows/:id',
    CREATE_WORKFLOW: '/api/publishing/workflows',
    UPDATE_WORKFLOW: '/api/publishing/workflows/:id',
    DELETE_WORKFLOW: '/api/publishing/workflows/:id',
    STAGES: '/api/publishing/workflows/:id/stages',
    TRANSITIONS: '/api/publishing/workflows/:id/transitions',
    APPROVALS: '/api/publishing/approvals',
    APPROVAL_BY_ID: '/api/publishing/approvals/:id',
    APPROVE: '/api/publishing/approvals/:id/approve',
    REJECT: '/api/publishing/approvals/:id/reject',
    SCHEDULE: '/api/publishing/schedule',
    SCHEDULED: '/api/publishing/scheduled',
    CANCEL_SCHEDULE: '/api/publishing/schedule/:id/cancel',
    TEMPLATES: '/api/publishing/templates',
    TEMPLATE_BY_ID: '/api/publishing/templates/:id',
    CREATE_TEMPLATE: '/api/publishing/templates',
    UPDATE_TEMPLATE: '/api/publishing/templates/:id',
    DELETE_TEMPLATE: '/api/publishing/templates/:id',
  },
  
  MODERATION: {
    QUEUE: '/api/moderation/queue',
    ITEM_BY_ID: '/api/moderation/queue/:id',
    APPROVE: '/api/moderation/queue/:id/approve',
    REJECT: '/api/moderation/queue/:id/reject',
    FLAG: '/api/moderation/queue/:id/flag',
    ESCALATE: '/api/moderation/queue/:id/escalate',
    ASSIGN: '/api/moderation/queue/:id/assign',
    UNASSIGN: '/api/moderation/queue/:id/unassign',
    BATCH_ACTIONS: '/api/moderation/batch',
    RULES: '/api/moderation/rules',
    RULE_BY_ID: '/api/moderation/rules/:id',
    CREATE_RULE: '/api/moderation/rules',
    UPDATE_RULE: '/api/moderation/rules/:id',
    DELETE_RULE: '/api/moderation/rules/:id',
    REPORTS: '/api/moderation/reports',
    REPORT_BY_ID: '/api/moderation/reports/:id',
    RESOLVE_REPORT: '/api/moderation/reports/:id/resolve',
    ANALYTICS: '/api/moderation/analytics',
  },
  
  SEO: {
    METADATA: '/api/seo/metadata',
    METADATA_BY_ID: '/api/seo/metadata/:id',
    UPDATE_METADATA: '/api/seo/metadata/:id',
    KEYWORDS: '/api/seo/keywords',
    KEYWORD_BY_ID: '/api/seo/keywords/:id',
    CREATE_KEYWORD: '/api/seo/keywords',
    UPDATE_KEYWORD: '/api/seo/keywords/:id',
    DELETE_KEYWORD: '/api/seo/keywords/:id',
    SITEMAP: '/api/seo/sitemap',
    GENERATE_SITEMAP: '/api/seo/sitemap/generate',
    ROBOTS: '/api/seo/robots',
    UPDATE_ROBOTS: '/api/seo/robots',
    ANALYTICS: '/api/seo/analytics',
    RANKINGS: '/api/seo/rankings',
    COMPETITION: '/api/seo/competition',
    RECOMMENDATIONS: '/api/seo/recommendations',
  },
  
  // Epic 6: Security & Compliance
  SECURITY: {
    THREATS: '/api/security/threats',
    IP_BLACKLIST: '/api/security/ip-blacklist',
    RISK_SCORES: '/api/security/risk-scores',
    EVENTS: '/api/security/events',
  },
  
  COMPLIANCE: {
    FRAMEWORKS: '/api/compliance/frameworks',
    REQUIREMENTS: '/api/compliance/requirements',
    ASSESSMENTS: '/api/compliance/assessments',
    REPORTS: '/api/compliance/reports',
  },
  
  AUDIT: {
    LOGS: '/api/audit/logs',
    EVENTS: '/api/audit/events',
    USER_TRAIL: '/api/audit/users/:userId',
  },
  
  ENCRYPTION: {
    KEYS: '/api/encryption/keys',
    STATUS: '/api/encryption/status',
  },
  
  // Epic 7: Production Deployment & DevOps
  CICD: {
    PIPELINES: '/api/cicd/pipelines',
    DEPLOYMENTS: '/api/cicd/deployments',
    ENVIRONMENTS: '/api/cicd/environments',
  },
  
  ORCHESTRATION: {
    CLUSTERS: '/api/orchestration/clusters',
    PODS: '/api/orchestration/pods',
    SERVICES: '/api/orchestration/services',
  },
  
  MONITORING: {
    METRICS: '/api/monitoring/metrics',
    ALERTS: '/api/monitoring/alerts',
    HEALTH: '/api/monitoring/health',
  },
  
  INFRASTRUCTURE: {
    STACKS: '/api/infrastructure/stacks',
    RESOURCES: '/api/infrastructure/resources',
  },
  
  // Epic 8: Advanced Features & Enterprise
  MICROSERVICES: {
    ALL: '/api/microservices',
    BY_ID: '/api/microservices/:id',
    HEALTH: '/api/microservices/:id/health',
    METRICS: '/api/microservices/:id/metrics',
  },
  
  EVENTS: {
    STREAMS: '/api/events/streams',
    TOPICS: '/api/events/topics',
    PUBLISH: '/api/events/publish',
    CONSUMERS: '/api/events/consumers',
  },
  
  GATEWAY: {
    ROUTES: '/api/gateway/routes',
    POLICIES: '/api/gateway/policies',
    ANALYTICS: '/api/gateway/analytics',
  },
  
  CACHE: {
    STATUS: '/api/cache/status',
    INVALIDATE: '/api/cache/invalidate',
    ANALYTICS: '/api/cache/analytics',
  },
  
  REALTIME: {
    CHANNELS: '/api/realtime/channels',
    SESSIONS: '/api/realtime/sessions',
    BROADCAST: '/api/realtime/broadcast',
  },
  
  ADVANCED_SEARCH: {
    SEMANTIC: '/api/advanced-search/semantic',
    VECTOR: '/api/advanced-search/vector',
    RECOMMENDATIONS: '/api/advanced-search/recommendations',
  },
  
  // Epic 9: Advanced AI & Machine Learning
  AI: {
    MODELS: '/api/ai/models',
    MODEL_BY_ID: '/api/ai/models/:id',
    TRAIN: '/api/ai/models/:id/train',
    PREDICT: '/api/ai/models/:id/predict',
  },
  
  ML: {
    PIPELINES: '/api/ml/pipelines',
    DATASETS: '/api/ml/datasets',
    EXPERIMENTS: '/api/ml/experiments',
  },
  
  NLP: {
    ANALYZE: '/api/nlp/analyze',
    SENTIMENT: '/api/nlp/sentiment',
    ENTITIES: '/api/nlp/entities',
    SUMMARIZE: '/api/nlp/summarize',
  },
  
  VISION: {
    ANALYZE: '/api/vision/analyze',
    OBJECTS: '/api/vision/objects',
    FACES: '/api/vision/faces',
    OCR: '/api/vision/ocr',
  },
  
  PREDICTIVE: {
    FORECAST: '/api/predictive/forecast',
    ANOMALY: '/api/predictive/anomaly',
    MODELS: '/api/predictive/models',
  },
  
  AI_ETHICS: {
    FRAMEWORKS: '/api/ai-ethics/frameworks',
    BIAS_DETECTION: '/api/ai-ethics/bias-detection',
    FAIRNESS: '/api/ai-ethics/fairness',
  },
  
  // Epic 10: Advanced Integration & API Ecosystem
  INTEGRATIONS: {
    SERVICES: '/api/integrations/services',
    SERVICE_BY_ID: '/api/integrations/services/:id',
    ALL: '/api/integrations',
    BY_ID: '/api/integrations/:id',
    HEALTH: '/api/integrations/health',
  },
  
  MARKETPLACE: {
    PRODUCTS: '/api/integrations/marketplace/products',
    PRODUCT_BY_ID: '/api/integrations/marketplace/products/:id',
    SUBSCRIPTIONS: '/api/integrations/marketplace/subscriptions',
    PORTAL: '/api/integrations/marketplace/portal',
  },
  
  SYNC: {
    JOBS: '/api/integrations/sync/jobs',
    JOB_BY_ID: '/api/integrations/sync/jobs/:id',
    SOURCES: '/api/integrations/sync/sources',
  },
  
  WEBHOOKS: {
    GOODREADS: '/api/integrations/webhooks/goodreads',
    STRIPE: '/api/integrations/webhooks/stripe',
  },
  
  // Epic 11: Advanced Data Management & Analytics
  DATA_WAREHOUSE: {
    ALL: '/api/data/warehouse',
    BY_ID: '/api/data/warehouse/:id',
    SCHEMA: '/api/data/warehouse/:id/schema',
    PERFORMANCE: '/api/data/warehouse/:id/performance',
    ETL_PROCESSES: '/api/data/warehouse/etl/processes',
    ETL_PROCESS_BY_ID: '/api/data/warehouse/etl/processes/:id',
  },
  
  BI: {
    DASHBOARDS: '/api/data/bi/dashboards',
    DASHBOARD_BY_ID: '/api/data/bi/dashboards/:id',
    WIDGETS: '/api/data/bi/dashboards/:id/widgets',
    REPORTS: '/api/data/bi/reports',
    REPORT_BY_ID: '/api/data/bi/reports/:id',
    KPIS: '/api/data/bi/kpis',
    KPI_BY_ID: '/api/data/bi/kpis/:id',
  },
  
  GOVERNANCE: {
    CATALOG: '/api/data/governance/catalog',
    CATALOG_BY_ID: '/api/data/governance/catalog/:id',
    SCHEMA: '/api/data/governance/catalog/:id/schema',
    LINEAGE: '/api/data/governance/catalog/:id/lineage',
    QUALITY: '/api/data/governance/catalog/:id/quality',
    POLICIES: '/api/data/governance/policies',
    POLICY_BY_ID: '/api/data/governance/policies/:id',
  },
  
  ANALYTICS: {
    QUERY: '/api/data/analytics/query',
    METRICS: '/api/data/analytics/metrics',
  },
  
  DATA_HEALTH: '/api/data/health',
};

// Utility function to replace path parameters
export const buildUrl = (endpoint: string, params: Record<string, string | number> = {}): string => {
  let url = endpoint;
  Object.entries(params).forEach(([key, value]) => {
    url = url.replace(`:${key}`, String(value));
  });
  return url;
};

export default api;
