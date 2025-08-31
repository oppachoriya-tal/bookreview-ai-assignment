// Core Business Logic Services
export { default as userService } from './userService';
export { default as bookService } from './bookService';
export { default as reviewService } from './reviewService';
export { default as commentService } from './commentService';
export { default as favoriteService } from './favoriteService';

// Advanced Feature Services
export { default as analyticsService } from './analyticsService';
export { default as recommendationService } from './recommendationService';
export { default as notificationService } from './notificationService';
export { default as searchService } from './searchService';
export { default as fileUploadService } from './fileUploadService';

// Epic 4: Advanced Features & Integrations
export { default as aiService } from './aiService';
export { default as enhancedFileUploadService } from './enhancedFileUploadService';
export { default as enhancedNotificationService } from './enhancedNotificationService';

// Epic 5: Analytics & Business Intelligence
export { default as businessIntelligenceService } from './businessIntelligenceService';
export { default as abTestingService } from './abTestingService';
export { default as performanceMonitoringService } from './performanceMonitoringService';

// Epic 6: Security & Compliance
export { default as advancedSecurityService } from './advancedSecurityService';
export { default as complianceManagementService } from './complianceManagementService';
export { default as auditLoggingService } from './auditLoggingService';
export { default as dataEncryptionService } from './dataEncryptionService';

// Epic 7: Production Deployment & DevOps
export { default as ciCdService } from './ciCdService';
export { default as containerOrchestrationService } from './containerOrchestrationService';
export { default as productionMonitoringService } from './productionMonitoringService';
export { default as infrastructureAsCodeService } from './infrastructureAsCodeService';

// Epic 8: Advanced Features & Enterprise Capabilities
export { default as microservicesService } from './microservicesService';
export { default as eventDrivenService } from './eventDrivenService';
export { default as apiGatewayService } from './apiGatewayService';
export { default as advancedCachingService } from './advancedCachingService';
export { default as realTimeService } from './realTimeService';
export { default as advancedSearchService } from './advancedSearchService';

// Epic 9: Advanced AI & Machine Learning Capabilities
export { default as advancedAiService } from './advancedAiService';
export { default as machineLearningService } from './machineLearningService';
export { default as nlpService } from './nlpService';
export { default as computerVisionService } from './computerVisionService';
export { default as predictiveAnalyticsService } from './predictiveAnalyticsService';
export { default as aiEthicsGovernanceService } from './aiEthicsGovernanceService';

// Epic 10: Advanced Integration & API Ecosystem
export { default as thirdPartyIntegrationService } from './thirdPartyIntegrationService';
export { default as apiMarketplaceService } from './apiMarketplaceService';
export { default as dataSynchronizationService } from './dataSynchronizationService';

// Epic 11: Advanced Data Management & Analytics Platform
export { default as dataWarehouseService } from './dataWarehouseService';
export { default as businessIntelligenceService } from './businessIntelligenceService';
export { default as dataGovernanceService } from './dataGovernanceService';

// Service Types and Interfaces
export type {
  IUser,
  IUserCreate,
  IUserUpdate,
  IAuthToken,
  IUserProfile
} from './userService';

export type {
  IBook,
  IBookCreate,
  IBookUpdate,
  IBookWithStats,
  IBookSearchParams
} from './bookService';

export type {
  IReview,
  IReviewCreate,
  IReviewUpdate,
  IReviewWithUser,
  IReviewSearchParams,
  IPagination
} from './reviewService';

export type {
  CreateCommentData,
  UpdateCommentData,
  CommentWithDetails,
  CommentFilters,
  CommentSearchOptions
} from './commentService';

export type {
  CreateFavoriteData,
  UpdateFavoriteData,
  FavoriteWithDetails,
  FavoriteFilters,
  FavoriteSearchOptions
} from './favoriteService';

export type {
  AnalyticsFilters,
  TimeRange,
  UserAnalytics,
  BookAnalytics,
  SystemAnalytics
} from './analyticsService';

export type {
  RecommendationFilters,
  BookRecommendation,
  UserPreferences,
  RecommendationEngine
} from './recommendationService';

export type {
  CreateNotificationData,
  NotificationFilters,
  NotificationPreferences,
  NotificationTemplate
} from './notificationService';

export type {
  SearchQuery,
  SearchFilters,
  SearchResult,
  SearchResponse,
  SearchFacets,
  SearchSuggestion,
  SearchAnalytics
} from './searchService';

export type {
  FileUploadConfig,
  UploadedFile,
  FileUploadOptions,
  FileValidationResult
} from './fileUploadService';

export type {
  SecurityThreat,
  SecurityEvent,
  SecurityPolicy,
  SecurityRule,
  ComplianceRequirement,
  SecurityAudit,
  SecurityFinding,
  SecurityMetrics,
  SecurityConfig
} from './advancedSecurityService';

export type {
  ComplianceFramework,
  ComplianceRequirement as ComplianceFrameworkRequirement,
  ComplianceControl,
  ComplianceEvidence,
  ComplianceAssessment,
  ComplianceFinding,
  ControlTestResult,
  ComplianceReport,
  ComplianceConfig
} from './complianceManagementService';

export type {
  AuditLog,
  AuditEvent,
  AuditQuery,
  AuditReport,
  AuditPolicy,
  AuditRule,
  AuditConfig
} from './auditLoggingService';

export type {
  EncryptionKey,
  EncryptionConfig,
  EncryptedData,
  EncryptionRequest,
  DecryptionRequest,
  KeyRotationRequest,
  EncryptionMetrics
} from './dataEncryptionService';

export type {
  BuildPipeline,
  BuildTrigger,
  BuildStage,
  BuildEnvironment,
  Deployment,
  QualityGate,
  PipelineMetrics,
  CiCdConfig
} from './ciCdService';

export type {
  KubernetesCluster,
  ClusterNode,
  ClusterResources,
  ClusterNetworking,
  ClusterSecurity,
  NodeCondition,
  KubernetesDeployment,
  DeploymentResources,
  HealthCheck,
  ScalingPolicy,
  ScalingPolicyRule,
  DeploymentNetworking,
  Port,
  IngressRule,
  NetworkPolicy,
  NetworkPolicyRule,
  NetworkPolicyPeer,
  Service,
  ConfigMap,
  Secret,
  ClusterMetrics,
  NodeMetrics,
  PodMetrics,
  ResourceUsage,
  PerformanceMetrics,
  OrchestrationConfig
} from './containerOrchestrationService';

export type {
  MonitoringAlert,
  MonitoringMetric,
  SystemMetrics,
  ApplicationMetrics,
  DatabaseMetrics,
  CacheMetrics,
  ExternalServiceMetrics,
  MonitoringDashboard,
  DashboardWidget,
  MonitoringConfig
} from './productionMonitoringService';

export type {
  InfrastructureStack,
  InfrastructureResource,
  TerraformConfiguration,
  TerraformBackend,
  TerraformProvider,
  TerraformModule,
  TerraformOutput,
  DeploymentPlan,
  ResourceChange,
  CloudResource,
  ResourceMetrics,
  CostAnalysis,
  InfrastructureConfig
} from './infrastructureAsCodeService';

export type {
  Microservice,
  ServiceEndpoint,
  ServiceConfiguration,
  ServiceMetrics,
  ServiceDiscovery,
  InterServiceCommunication,
  CircuitBreakerConfig,
  CommunicationMetrics,
  ServiceMesh,
  MeshConfiguration,
  RetryPolicy,
  TimeoutPolicy,
  ServiceRegistry,
  HealthCheck,
  MicroservicesConfig
} from './microservicesService';

export type {
  EventStream,
  StreamConfiguration,
  EventTopic,
  EventConsumer,
  ConsumerConfiguration,
  ConsumerMetrics,
  EventProducer,
  ProducerConfiguration,
  ProducerMetrics,
  EventMessage,
  EventSchema,
  EventProcessor,
  ProcessorConfiguration,
  ProcessorMetrics,
  RetryPolicy as EventRetryPolicy,
  StreamMetrics,
  EventWorkflow,
  WorkflowStep,
  WorkflowTrigger,
  WorkflowConfiguration,
  WorkflowMetrics,
  EventDrivenConfig
} from './eventDrivenService';

export type {
  ApiGateway,
  GatewayConfiguration,
  ApiRoute,
  RateLimitConfig,
  CacheConfig,
  TransformationConfig,
  GatewayPolicy,
  PolicyCondition,
  PolicyAction,
  GatewayMetrics,
  ApiKey,
  ApiPlan,
  ApiSubscription,
  ApiDocumentation,
  ApiExample,
  GatewayConfig
} from './apiGatewayService';

export type {
  CacheLayer,
  CacheConfiguration,
  CacheMetrics,
  CacheKey,
  CacheTag,
  InvalidationRule,
  CDNEdge,
  CDNConfiguration,
  CDNMetrics,
  CacheStrategy,
  StrategyConfiguration,
  CacheRule,
  CacheCondition,
  CacheWarmup,
  WarmupConfiguration,
  WarmupResult,
  CacheAnalytics,
  AnalyticsMetrics,
  AnalyticsInsight,
  AnalyticsRecommendation,
  AdvancedCachingConfig
} from './advancedCachingService';

export type {
  WebSocketConnection,
  ConnectionMetadata,
  RealTimeChannel,
  ChannelConfiguration,
  ChannelMetrics,
  RealTimeMessage,
  MessageMetadata,
  Attachment,
  Reaction,
  RealTimeNotification,
  NotificationAction,
  LiveUpdate,
  CollaborativeSession,
  CollaborativeParticipant,
  CollaborativeDocument,
  DocumentChange,
  CollaborationConfiguration,
  CollaborationMetrics,
  RealTimeEvent,
  EventSubscription,
  RealTimeConfig
} from './realTimeService';

export type {
  SearchIndex,
  IndexConfiguration,
  IndexStatistics,
  SearchQuery,
  SearchFilters,
  SearchOptions,
  SearchResult,
  QueryMetadata,
  QueryPerformance,
  SearchSuggestion,
  SearchAnalytics,
  SearchMetrics,
  SearchTrend,
  SearchInsight,
  SearchRecommendation,
  RecommendationEngine,
  RecommendationConfiguration,
  RecommendationPerformance,
  UserRecommendation,
  RecommendedItem,
  RecommendationContext,
  ContentDiscovery,
  DiscoveryStrategy,
  DiscoveryConfiguration,
  DiscoveryMetrics,
  AdvancedSearchConfig
} from './advancedSearchService';

export type {
  AIModel,
  ModelConfiguration,
  ModelPerformance,
  AIRequest,
  RequestParameters,
  AIResponse,
  RequestMetadata,
  RequestPerformance,
  AIModelVersion,
  AIModelTraining,
  TrainingConfiguration,
  TrainingProgress,
  TrainingResults,
  TrainingResources,
  AIWorkflow,
  WorkflowStep,
  WorkflowConfiguration,
  WorkflowMetrics,
  AdvancedAIConfig
} from './advancedAiService';

export type {
  MLPipeline,
  PipelineConfiguration,
  PipelineStage,
  PipelineMetrics,
  MLModel,
  ModelConfiguration as MLModelConfiguration,
  ModelPerformance as MLModelPerformance,
  ModelDeployment,
  Dataset,
  DatasetSchema,
  DatasetColumn,
  DatasetConstraint,
  DatasetRelationship,
  DatasetTransformation,
  DatasetQuality,
  Experiment,
  ExperimentConfiguration,
  ExperimentTrial,
  ExperimentResults,
  MLConfig
} from './machineLearningService';

export type {
  NLPModel,
  NLPModelConfiguration,
  NLPModelPerformance,
  TextAnalysis,
  SentimentAnalysis,
  AspectSentiment,
  EmotionAnalysis,
  NamedEntity,
  Keyword,
  TextClassification,
  NLPTask,
  NLPService as NLPServiceType,
  ServiceMetrics as NLPServiceMetrics,
  NLPConfig
} from './nlpService';

export type {
  VisionModel,
  VisionModelConfiguration,
  VisionModelPerformance,
  ImageAnalysis,
  DetectedObject,
  BoundingBox,
  DetectedFace,
  FaceLandmarks,
  FaceAttributes,
  DetectedText,
  ImageLabel,
  ColorAnalysis,
  Color,
  ImageMetadata,
  VisionTask,
  VisionService as VisionServiceType,
  ServiceMetrics as VisionServiceMetrics,
  VisionConfig
} from './computerVisionService';

export type {
  PredictiveModel,
  PredictiveModelConfiguration,
  ValidationConfig,
  DeploymentConfig,
  PredictiveModelPerformance,
  Forecast,
  PredictionPoint,
  ConfidenceInterval,
  TrendAnalysis,
  Trend,
  Seasonality,
  AnomalyDetection,
  Anomaly,
  PredictiveTask,
  PredictiveService as PredictiveServiceType,
  ServiceMetrics as PredictiveServiceMetrics,
  PredictiveConfig
} from './predictiveAnalyticsService';

export type {
  EthicsFramework,
  EthicalPrinciple,
  Guideline,
  ComplianceRequirement,
  BiasDetection,
  BiasAnalysis,
  ProtectedAttribute,
  FairnessMetric,
  BiasIndicator,
  BiasAssessment,
  BiasRecommendation,
  FairnessMonitoring,
  MonitoringSchedule,
  FairnessAlert,
  FairnessReport,
  FairnessSummary,
  FairnessDetail,
  GovernancePolicy,
  GovernanceRule,
  ApprovalWorkflow,
  ApprovalStep,
  EscalationPolicy,
  EthicsConfig
} from './aiEthicsGovernanceService';

export type {
  ThirdPartyService,
  ServiceConfiguration,
  RateLimitConfig,
  RetryPolicy,
  WebhookConfig,
  ServiceCredentials,
  Integration,
  IntegrationConfiguration,
  DataMapping,
  DataFilter,
  DataTransformation,
  SyncSchedule,
  DataSync,
  WebhookEvent,
  IntegrationMetrics,
  IntegrationConfig
} from './thirdPartyIntegrationService';

export type {
  APIProduct,
  PricingModel,
  PricingTier,
  TierLimits,
  FreeTier,
  ProductFeature,
  Documentation,
  CodeExample,
  Tutorial,
  TutorialStep,
  ChangelogEntry,
  APISubscription,
  SubscriptionPeriod,
  UsageMetrics,
  BillingInfo,
  DeveloperPortal,
  PortalConfiguration,
  PortalTheme,
  PortalFeature,
  PortalIntegration,
  PortalAnalytics,
  MarketplaceMetrics,
  MarketplaceConfig
} from './apiMarketplaceService';

export type {
  SyncJob,
  SyncSchedule,
  SyncConfiguration,
  RetryPolicy as SyncRetryPolicy,
  ConflictResolution,
  DataMapping as SyncDataMapping,
  DataFilter as SyncDataFilter,
  DataTransformation as SyncDataTransformation,
  ValidationRules,
  ValidationConstraint,
  SyncProgress,
  SyncError,
  DataSource,
  ConnectionConfig as SyncConnectionConfig,
  DataSchema as SyncDataSchema,
  TableSchema as SyncTableSchema,
  ColumnSchema as SyncColumnSchema,
  Relationship as SyncRelationship,
  Index as SyncIndex,
  Constraint as SyncConstraint,
  AuthenticationConfig as SyncAuthenticationConfig,
  SyncMetrics,
  SyncConfig
} from './dataSynchronizationService';

export type {
  DataWarehouse,
  WarehouseConfiguration,
  DatabaseConfig,
  StorageConfig,
  RetentionPolicy as WarehouseRetentionPolicy,
  PartitioningConfig,
  IndexingConfig,
  CompressionConfig,
  BackupConfig,
  WarehouseSchema,
  FactTable,
  Measure,
  ForeignKey as WarehouseForeignKey,
  PartitioningInfo,
  IndexInfo as WarehouseIndexInfo,
  TableStatistics as WarehouseTableStatistics,
  DimensionTable,
  DimensionAttribute,
  Hierarchy,
  HierarchyLevel,
  SlowlyChangingDimension,
  StagingTable,
  DataView,
  MaterializedView,
  WarehousePerformance,
  PerformanceMetric as WarehousePerformanceMetric,
  ETLProcess,
  ETLSchedule,
  ETLConfiguration,
  ConnectionConfig as ETLConnectionConfig,
  TransformationRule,
  ValidationRule as ETLValidationRule,
  ErrorHandlingConfig,
  PerformanceConfig as ETLPerformanceConfig,
  ETLProgress,
  ETLError,
  WarehouseConfig
} from './dataWarehouseService';

export type {
  Dashboard,
  DashboardLayout,
  DashboardWidget,
  WidgetPosition,
  WidgetSize,
  WidgetConfiguration,
  DataSourceConfig as BIDataSourceConfig,
  QueryParameter as BIQueryParameter,
  DashboardFilter,
  FilterConfiguration,
  FilterOption,
  DashboardPermission,
  DashboardSchedule,
  Report,
  ReportTemplate,
  ReportLayout,
  Margins,
  ReportSection,
  SectionContent,
  SectionLayout,
  SectionStyling,
  ReportHeader,
  ReportFooter,
  ReportParameter,
  ParameterOption,
  ReportSchedule,
  ReportDelivery,
  KPI,
  KPIDefinition,
  KPITarget,
  KPICalculation,
  KPIFilter,
  KPITransformation,
  KPIVisualization,
  KPIColors,
  KPIThreshold,
  BIConfig
} from './businessIntelligenceService';

export type {
  DataCatalog,
  DataClassification,
  RetentionPolicy as GovernanceRetentionPolicy,
  EncryptionPolicy,
  CatalogMetadata,
  BusinessTerm,
  TechnicalMetadata,
  OperationalMetadata,
  DataSchema as GovernanceDataSchema,
  SchemaTable,
  SchemaColumn,
  ColumnQuality,
  SchemaForeignKey,
  SchemaPartition,
  TableStatistics as GovernanceTableStatistics,
  SchemaRelationship,
  SchemaConstraint,
  SchemaIndex,
  SchemaView,
  DataLineage,
  LineageNode,
  ImpactAnalysis,
  DataQuality,
  QualityAssessment,
  QualityRule,
  QualityMetric,
  QualityIssue,
  AccessControl,
  AccessPolicy,
  AccessRole,
  AccessPermission,
  AccessAudit,
  GovernancePolicy,
  PolicyRule,
  PolicyEnforcement,
  EscalationPolicy,
  EscalationLevel,
  RemediationPolicy,
  ExceptionPolicy,
  PolicyMonitoring,
  AlertConfig,
  ReportingConfig,
  DashboardConfig as GovernanceDashboardConfig,
  GovernanceConfig
} from './dataGovernanceService';

// Service Instances
export { userService } from './userService';
export { bookService } from './bookService';
export { reviewService } from './reviewService';
export { commentService } from './commentService';
export { favoriteService } from './favoriteService';
export { analyticsService } from './analyticsService';
export { recommendationService } from './recommendationService';
export { notificationService } from './notificationService';
export { searchService } from './searchService';
export { fileUploadService } from './fileUploadService';
export { advancedSecurityService } from './advancedSecurityService';
export { complianceManagementService } from './complianceManagementService';
export { auditLoggingService } from './auditLoggingService';
export { dataEncryptionService } from './dataEncryptionService';
export { ciCdService } from './ciCdService';
export { containerOrchestrationService } from './containerOrchestrationService';
export { productionMonitoringService } from './productionMonitoringService';
export { infrastructureAsCodeService } from './infrastructureAsCodeService';

// Epic 8: Advanced Features & Enterprise Capabilities
export { microservicesService } from './microservicesService';
export { eventDrivenService } from './eventDrivenService';
export { apiGatewayService } from './apiGatewayService';
export { advancedCachingService } from './advancedCachingService';
export { realTimeService } from './realTimeService';
export { advancedSearchService } from './advancedSearchService';

// Epic 9: Advanced AI & Machine Learning Capabilities
export { advancedAiService } from './advancedAiService';
export { machineLearningService } from './machineLearningService';
export { nlpService } from './nlpService';
export { computerVisionService } from './computerVisionService';
export { predictiveAnalyticsService } from './predictiveAnalyticsService';
export { aiEthicsGovernanceService } from './aiEthicsGovernanceService';

// Epic 10: Advanced Integration & API Ecosystem
export { thirdPartyIntegrationService } from './thirdPartyIntegrationService';
export { apiMarketplaceService } from './apiMarketplaceService';
export { dataSynchronizationService } from './dataSynchronizationService';

// Epic 11: Advanced Data Management & Analytics Platform
export { dataWarehouseService } from './dataWarehouseService';
export { businessIntelligenceService } from './businessIntelligenceService';
export { dataGovernanceService } from './dataGovernanceService';
