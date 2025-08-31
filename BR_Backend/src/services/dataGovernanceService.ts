import { PrismaClient } from '@prisma/client';
import { redisManager } from '../config/redis';
import { logger } from '../config/logger';
import { config } from '../config/environment';
import { EventEmitter } from 'events';
import { v4 as uuidv4 } from 'uuid';

const prisma = new PrismaClient();

export interface DataCatalog {
  id: string;
  name: string;
  description: string;
  status: 'active' | 'draft' | 'archived' | 'maintenance';
  organization: string;
  steward: string;
  classification: DataClassification;
  metadata: CatalogMetadata;
  schema: DataSchema;
  lineage: DataLineage;
  quality: DataQuality;
  access: AccessControl;
  createdAt: Date;
  updatedAt: Date;
  lastUpdated: Date;
}

export interface DataClassification {
  sensitivity: 'public' | 'internal' | 'confidential' | 'restricted' | 'secret';
  category: 'personal' | 'financial' | 'operational' | 'strategic' | 'regulatory';
  compliance: string[];
  retention: RetentionPolicy;
  encryption: EncryptionPolicy;
}

export interface RetentionPolicy {
  period: number; // days
  action: 'delete' | 'archive' | 'anonymize' | 'retain';
  legalHold: boolean;
  autoEnforcement: boolean;
  notificationPeriod: number; // days
}

export interface EncryptionPolicy {
  atRest: boolean;
  inTransit: boolean;
  algorithm: string;
  keyRotation: number; // days
  compliance: string[];
}

export interface CatalogMetadata {
  version: string;
  tags: string[];
  description: string;
  businessGlossary: BusinessTerm[];
  technicalMetadata: TechnicalMetadata;
  operationalMetadata: OperationalMetadata;
}

export interface BusinessTerm {
  id: string;
  name: string;
  definition: string;
  synonyms: string[];
  relatedTerms: string[];
  businessOwner: string;
  dataSteward: string;
  status: 'approved' | 'draft' | 'deprecated';
}

export interface TechnicalMetadata {
  dataType: string;
  size: number;
  format: string;
  encoding: string;
  compression: string;
  constraints: string[];
  indexes: string[];
}

export interface OperationalMetadata {
  sourceSystem: string;
  updateFrequency: string;
  lastUpdate: Date;
  dataFreshness: number; // hours
  availability: string;
  performance: string;
}

export interface DataSchema {
  tables: SchemaTable[];
  relationships: SchemaRelationship[];
  constraints: SchemaConstraint[];
  indexes: SchemaIndex[];
  views: SchemaView[];
}

export interface SchemaTable {
  id: string;
  name: string;
  description: string;
  columns: SchemaColumn[];
  primaryKey: string[];
  foreignKeys: SchemaForeignKey[];
  partitions: SchemaPartition[];
  statistics: TableStatistics;
}

export interface SchemaColumn {
  id: string;
  name: string;
  description: string;
  dataType: string;
  nullable: boolean;
  defaultValue?: any;
  constraints: string[];
  businessRules: string[];
  dataQuality: ColumnQuality;
}

export interface ColumnQuality {
  completeness: number; // percentage
  accuracy: number; // percentage
  consistency: number; // percentage
  timeliness: number; // percentage
  validity: number; // percentage
  lastAssessment: Date;
}

export interface SchemaForeignKey {
  id: string;
  sourceColumn: string;
  targetTable: string;
  targetColumn: string;
  relationship: 'one_to_one' | 'one_to_many' | 'many_to_many';
  cascade: boolean;
  validation: boolean;
}

export interface SchemaPartition {
  id: string;
  name: string;
  strategy: string;
  key: string;
  value: any;
  size: number;
  rowCount: number;
}

export interface TableStatistics {
  rowCount: number;
  size: number; // MB
  lastAnalyzed: Date;
  cardinality: Record<string, number>;
  nullCount: Record<string, number>;
  distinctCount: Record<string, number>;
  minValue: Record<string, any>;
  maxValue: Record<string, any>;
}

export interface SchemaRelationship {
  id: string;
  name: string;
  sourceTable: string;
  sourceColumn: string;
  targetTable: string;
  targetColumn: string;
  type: 'direct' | 'indirect' | 'derived';
  strength: 'strong' | 'weak' | 'optional';
  documentation: string;
}

export interface SchemaConstraint {
  id: string;
  name: string;
  table: string;
  type: 'check' | 'unique' | 'not_null' | 'foreign_key' | 'custom';
  definition: string;
  status: 'active' | 'disabled' | 'error';
  validation: boolean;
}

export interface SchemaIndex {
  id: string;
  name: string;
  table: string;
  columns: string[];
  type: 'btree' | 'hash' | 'gin' | 'gist' | 'brin';
  unique: boolean;
  size: number;
  usage: number;
  lastUsed: Date;
}

export interface SchemaView {
  id: string;
  name: string;
  description: string;
  definition: string;
  materialized: boolean;
  refreshSchedule?: string;
  lastRefresh?: Date;
  dependencies: string[];
}

export interface DataLineage {
  id: string;
  sourceId: string;
  targetId: string;
  type: 'table' | 'column' | 'field' | 'file';
  lineage: LineageNode[];
  impact: ImpactAnalysis;
  documentation: string;
  lastUpdated: Date;
}

export interface LineageNode {
  id: string;
  name: string;
  type: 'source' | 'transformation' | 'target';
  description: string;
  operation: string;
  parameters: Record<string, any>;
  dependencies: string[];
  metadata: Record<string, any>;
}

export interface ImpactAnalysis {
  upstream: string[];
  downstream: string[];
  criticality: 'low' | 'medium' | 'high' | 'critical';
  risk: 'low' | 'medium' | 'high' | 'critical';
  businessImpact: string;
  technicalImpact: string;
}

export interface DataQuality {
  id: string;
  datasetId: string;
  assessment: QualityAssessment;
  rules: QualityRule[];
  metrics: QualityMetric[];
  issues: QualityIssue[];
  lastAssessment: Date;
  nextAssessment: Date;
}

export interface QualityAssessment {
  overallScore: number; // 0-100
  completeness: number;
  accuracy: number;
  consistency: number;
  timeliness: number;
  validity: number;
  uniqueness: number;
  integrity: number;
  status: 'good' | 'warning' | 'poor' | 'critical';
}

export interface QualityRule {
  id: string;
  name: string;
  description: string;
  type: 'completeness' | 'accuracy' | 'consistency' | 'timeliness' | 'validity' | 'uniqueness' | 'integrity' | 'custom';
  condition: string;
  threshold: number;
  severity: 'low' | 'medium' | 'high' | 'critical';
  status: 'active' | 'disabled' | 'error';
  lastExecution: Date;
  executionCount: number;
  failureCount: number;
}

export interface QualityMetric {
  id: string;
  name: string;
  description: string;
  value: number;
  unit: string;
  threshold: number;
  status: 'pass' | 'fail' | 'warning';
  trend: 'improving' | 'stable' | 'declining';
  lastUpdated: Date;
}

export interface QualityIssue {
  id: string;
  name: string;
  description: string;
  type: 'data_quality' | 'business_rule' | 'technical' | 'compliance';
  severity: 'low' | 'medium' | 'high' | 'critical';
  status: 'open' | 'investigating' | 'resolved' | 'closed';
  priority: 'low' | 'medium' | 'high' | 'critical';
  assignedTo: string;
  createdAt: Date;
  updatedAt: Date;
  resolvedAt?: Date;
  resolution?: string;
}

export interface AccessControl {
  id: string;
  datasetId: string;
  policies: AccessPolicy[];
  roles: AccessRole[];
  permissions: AccessPermission[];
  audit: AccessAudit;
}

export interface AccessPolicy {
  id: string;
  name: string;
  description: string;
  type: 'row_level' | 'column_level' | 'object_level' | 'field_level';
  condition: string;
  effect: 'allow' | 'deny';
  priority: number;
  status: 'active' | 'disabled' | 'expired';
  validFrom: Date;
  validTo?: Date;
}

export interface AccessRole {
  id: string;
  name: string;
  description: string;
  permissions: string[];
  users: string[];
  groups: string[];
  status: 'active' | 'disabled' | 'expired';
  createdAt: Date;
  updatedAt: Date;
}

export interface AccessPermission {
  id: string;
  name: string;
  description: string;
  resource: string;
  action: 'read' | 'write' | 'delete' | 'admin';
  conditions: string[];
  grantedTo: string[];
  grantedBy: string;
  grantedAt: Date;
  expiresAt?: Date;
}

export interface AccessAudit {
  id: string;
  userId: string;
  action: string;
  resource: string;
  timestamp: Date;
  ipAddress: string;
  userAgent: string;
  success: boolean;
  details: Record<string, any>;
}

export interface GovernancePolicy {
  id: string;
  name: string;
  description: string;
  category: 'data_quality' | 'privacy' | 'security' | 'compliance' | 'retention';
  scope: 'global' | 'department' | 'project' | 'dataset';
  status: 'active' | 'draft' | 'review' | 'deprecated';
  rules: PolicyRule[];
  enforcement: PolicyEnforcement;
  monitoring: PolicyMonitoring;
  metadata: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
  effectiveDate: Date;
  expiryDate?: Date;
}

export interface PolicyRule {
  id: string;
  name: string;
  description: string;
  condition: string;
  action: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  priority: number;
  automated: boolean;
  notification: boolean;
}

export interface PolicyEnforcement {
  mode: 'automatic' | 'manual' | 'hybrid';
  actions: string[];
  escalation: EscalationPolicy;
  remediation: RemediationPolicy;
  exceptions: ExceptionPolicy;
}

export interface EscalationPolicy {
  enabled: boolean;
  levels: EscalationLevel[];
  timeout: number; // hours
  notificationChannels: string[];
}

export interface EscalationLevel {
  level: number;
  role: string;
  timeout: number; // hours
  actions: string[];
  notificationChannels: string[];
}

export interface RemediationPolicy {
  enabled: boolean;
  actions: string[];
  timeframe: number; // hours
  approval: boolean;
  notification: boolean;
}

export interface ExceptionPolicy {
  enabled: boolean;
  approvalWorkflow: string;
  maxDuration: number; // days
  documentation: boolean;
  review: boolean;
}

export interface PolicyMonitoring {
  enabled: boolean;
  metrics: string[];
  alerts: AlertConfig[];
  reporting: ReportingConfig;
  dashboard: DashboardConfig;
}

export interface AlertConfig {
  id: string;
  name: string;
  condition: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  channels: string[];
  recipients: string[];
  frequency: 'immediate' | 'hourly' | 'daily' | 'weekly';
}

export interface ReportingConfig {
  frequency: 'daily' | 'weekly' | 'monthly' | 'quarterly';
  recipients: string[];
  format: 'pdf' | 'excel' | 'html' | 'csv';
  includeCharts: boolean;
  includeDetails: boolean;
}

export interface DashboardConfig {
  enabled: boolean;
  refreshInterval: number; // minutes
  widgets: string[];
  filters: string[];
  export: boolean;
}

export interface GovernanceConfig {
  enabled: boolean;
  dataCatalog: boolean;
  dataLineage: boolean;
  dataQuality: boolean;
  accessControl: boolean;
  policyManagement: boolean;
}

export class DataGovernanceService extends EventEmitter {
  private readonly CACHE_TTL = 1800;
  private readonly GOVERNANCE_CACHE_PREFIX = 'governance:';
  private config: GovernanceConfig;
  private dataCatalogs: Map<string, DataCatalog>;
  private governancePolicies: Map<string, GovernancePolicy>;

  constructor() {
    super();
    this.config = this.getDefaultConfig();
    this.dataCatalogs = new Map();
    this.governancePolicies = new Map();
    
    this.initializeDefaultDataCatalogs();
    this.initializeDefaultGovernancePolicies();
  }

  private getDefaultConfig(): GovernanceConfig {
    return {
      enabled: true,
      dataCatalog: true,
      dataLineage: true,
      dataQuality: true,
      accessControl: true,
      policyManagement: true,
    };
  }

  private initializeDefaultDataCatalogs(): void {
    const defaultDataCatalogs: DataCatalog[] = [
      {
        id: 'book-review-catalog',
        name: 'Book Review Data Catalog',
        description: 'Comprehensive catalog of book review platform data assets',
        status: 'active',
        organization: 'Book Review Platform',
        steward: 'Data Governance Team',
        classification: {
          sensitivity: 'internal',
          category: 'operational',
          compliance: ['GDPR', 'CCPA'],
          retention: {
            period: 2555, // 7 years
            action: 'archive',
            legalHold: false,
            autoEnforcement: true,
            notificationPeriod: 30,
          },
          encryption: {
            atRest: true,
            inTransit: true,
            algorithm: 'AES-256',
            keyRotation: 90,
            compliance: ['SOC2', 'ISO27001'],
          },
        },
        metadata: {
          version: '1.0.0',
          tags: ['books', 'reviews', 'users', 'analytics'],
          description: 'Centralized catalog for all book review platform data assets',
          businessGlossary: [
            {
              id: 'book-term',
              name: 'Book',
              definition: 'A published work of literature or information',
              synonyms: ['publication', 'title', 'volume'],
              relatedTerms: ['author', 'genre', 'publisher'],
              businessOwner: 'Product Team',
              dataSteward: 'Data Engineering Team',
              status: 'approved',
            },
          ],
          technicalMetadata: {
            dataType: 'structured',
            size: 1000,
            format: 'relational',
            encoding: 'UTF-8',
            compression: 'gzip',
            constraints: ['not_null', 'unique', 'foreign_key'],
            indexes: ['primary_key', 'btree', 'hash'],
          },
          operationalMetadata: {
            sourceSystem: 'operational_database',
            updateFrequency: 'real_time',
            lastUpdate: new Date(),
            dataFreshness: 1,
            availability: '99.9%',
            performance: 'sub_second',
          },
        },
        schema: {
          tables: [
            {
              id: 'books-table',
              name: 'books',
              description: 'Book information and metadata',
              columns: [
                {
                  id: 'book-id',
                  name: 'book_id',
                  description: 'Unique book identifier',
                  dataType: 'integer',
                  nullable: false,
                  constraints: ['primary_key'],
                  businessRules: ['must be positive integer', 'must be unique'],
                  dataQuality: {
                    completeness: 100,
                    accuracy: 98,
                    consistency: 95,
                    timeliness: 99,
                    validity: 97,
                    lastAssessment: new Date(),
                  },
                },
                {
                  id: 'title',
                  name: 'title',
                  description: 'Book title',
                  dataType: 'varchar(255)',
                  nullable: false,
                  constraints: ['not_null'],
                  businessRules: ['must not be empty', 'must be less than 255 characters'],
                  dataQuality: {
                    completeness: 100,
                    accuracy: 99,
                    consistency: 98,
                    timeliness: 99,
                    validity: 99,
                    lastAssessment: new Date(),
                  },
                },
              ],
              primaryKey: ['book_id'],
              foreignKeys: [],
              partitions: [
                {
                  id: 'partition-1',
                  name: 'current_books',
                  strategy: 'range',
                  key: 'created_date',
                  value: '2024-01-01',
                  size: 50,
                  rowCount: 10000,
                },
              ],
              statistics: {
                rowCount: 100000,
                size: 100,
                lastAnalyzed: new Date(),
                cardinality: { book_id: 100000, title: 100000 },
                nullCount: { subtitle: 30000, isbn: 5000 },
                distinctCount: { book_id: 100000, title: 100000 },
                minValue: { book_id: 1, title: 'A' },
                maxValue: { book_id: 100000, title: 'Z' },
              },
            },
          ],
          relationships: [
            {
              id: 'books-reviews-relationship',
              name: 'Books to Reviews',
              sourceTable: 'books',
              sourceColumn: 'book_id',
              targetTable: 'reviews',
              targetColumn: 'book_id',
              type: 'direct',
              strength: 'strong',
              documentation: 'One book can have many reviews',
            },
          ],
          constraints: [
            {
              id: 'books-pk',
              name: 'books_pkey',
              table: 'books',
              type: 'primary_key',
              definition: 'PRIMARY KEY (book_id)',
              status: 'active',
              validation: true,
            },
          ],
          indexes: [
            {
              id: 'books-title-idx',
              name: 'idx_books_title',
              table: 'books',
              columns: ['title'],
              type: 'btree',
              unique: false,
              size: 25,
              usage: 75,
            },
          ],
          views: [
            {
              id: 'books-summary-view',
              name: 'books_summary',
              description: 'Summary view of books with review counts',
              definition: 'SELECT b.*, COUNT(r.review_id) as review_count FROM books b LEFT JOIN reviews r ON b.book_id = r.book_id GROUP BY b.book_id',
              materialized: false,
              refreshSchedule: undefined,
              lastRefresh: undefined,
              dependencies: ['books', 'reviews'],
            },
          ],
        },
        lineage: {
          id: 'books-lineage',
          sourceId: 'operational-database',
          targetId: 'data-warehouse',
          type: 'table',
          lineage: [
            {
              id: 'extract-books',
              name: 'Extract Books',
              type: 'source',
              description: 'Extract books data from operational database',
              operation: 'SELECT',
              parameters: { table: 'books', columns: '*' },
              dependencies: [],
              metadata: { frequency: 'daily', batch_size: 10000 },
            },
            {
              id: 'transform-books',
              name: 'Transform Books',
              type: 'transformation',
              description: 'Clean and transform books data',
              operation: 'CLEAN_AND_TRANSFORM',
              parameters: { cleaning_rules: ['remove_duplicates', 'validate_isbn'] },
              dependencies: ['extract-books'],
              metadata: { quality_checks: true, validation_rules: true },
            },
            {
              id: 'load-books',
              name: 'Load Books',
              type: 'target',
              description: 'Load transformed books data to warehouse',
              operation: 'INSERT',
              parameters: { target_table: 'dim_books', mode: 'incremental' },
              dependencies: ['transform-books'],
              metadata: { load_strategy: 'upsert', error_handling: 'continue' },
            },
          ],
          impact: {
            upstream: ['operational-database'],
            downstream: ['analytics-dashboard', 'reporting-system'],
            criticality: 'high',
            risk: 'medium',
            businessImpact: 'High impact on book analytics and reporting',
            technicalImpact: 'Affects data warehouse refresh and downstream systems',
          },
          documentation: 'Daily ETL process for books data from operational system to data warehouse',
          lastUpdated: new Date(),
        },
        quality: {
          id: 'books-quality',
          datasetId: 'books-table',
          assessment: {
            overallScore: 95,
            completeness: 100,
            accuracy: 98,
            consistency: 95,
            timeliness: 99,
            validity: 97,
            uniqueness: 100,
            integrity: 96,
            status: 'good',
          },
          rules: [
            {
              id: 'completeness-rule',
              name: 'Book Title Completeness',
              description: 'Ensure book titles are not null or empty',
              type: 'completeness',
              condition: 'title IS NOT NULL AND LENGTH(TRIM(title)) > 0',
              threshold: 100,
              severity: 'high',
              status: 'active',
              lastExecution: new Date(),
              executionCount: 30,
              failureCount: 0,
            },
          ],
          metrics: [
            {
              id: 'completeness-metric',
              name: 'Completeness Score',
              description: 'Percentage of complete records',
              value: 100,
              unit: '%',
              threshold: 95,
              status: 'pass',
              trend: 'stable',
              lastUpdated: new Date(),
            },
          ],
          issues: [],
          lastAssessment: new Date(),
          nextAssessment: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        },
        access: {
          id: 'books-access',
          datasetId: 'books-table',
          policies: [
            {
              id: 'books-read-policy',
              name: 'Books Read Access',
              description: 'Allow read access to books data for authenticated users',
              type: 'object_level',
              condition: 'user.is_authenticated = true',
              effect: 'allow',
              priority: 1,
              status: 'active',
              validFrom: new Date('2024-01-01'),
            },
          ],
          roles: [
            {
              id: 'data-analyst-role',
              name: 'Data Analyst',
              description: 'Role for data analysts to access and analyze data',
              permissions: ['read', 'export'],
              users: ['analyst1', 'analyst2'],
              groups: ['data-team'],
              status: 'active',
              createdAt: new Date('2024-01-01'),
              updatedAt: new Date(),
            },
          ],
          permissions: [
            {
              id: 'books-read-permission',
              name: 'Read Books Data',
              description: 'Permission to read books data',
              resource: 'books',
              action: 'read',
              conditions: ['user.role IN ("analyst", "admin")'],
              grantedTo: ['data-analyst-role'],
              grantedBy: 'admin',
              grantedAt: new Date('2024-01-01'),
            },
          ],
          audit: {
            id: 'books-access-audit',
            userId: 'analyst1',
            action: 'read',
            resource: 'books',
            timestamp: new Date(),
            ipAddress: '192.168.1.100',
            userAgent: 'Mozilla/5.0...',
            success: true,
            details: { rows_returned: 100, query_time: 150 },
          },
        },
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date(),
        lastUpdated: new Date(),
      },
    ];

    defaultDataCatalogs.forEach(catalog => {
      this.dataCatalogs.set(catalog.id, catalog);
    });
  }

  private initializeDefaultGovernancePolicies(): void {
    const defaultPolicies: GovernancePolicy[] = [
      {
        id: 'data-quality-policy',
        name: 'Data Quality Policy',
        description: 'Ensure high data quality standards across all datasets',
        category: 'data_quality',
        scope: 'global',
        status: 'active',
        rules: [
          {
            id: 'completeness-rule',
            name: 'Data Completeness',
            description: 'Ensure required fields are not null or empty',
            condition: 'required_fields_completeness >= 95%',
            action: 'flag_for_review',
            severity: 'high',
            priority: 1,
            automated: true,
            notification: true,
          },
        ],
        enforcement: {
          mode: 'automatic',
          actions: ['flag', 'notify', 'escalate'],
          escalation: {
            enabled: true,
            levels: [
              {
                level: 1,
                role: 'data_steward',
                timeout: 24,
                actions: ['review', 'notify'],
                notificationChannels: ['email', 'slack'],
              },
            ],
            timeout: 48,
            notificationChannels: ['email', 'slack', 'pagerduty'],
          },
          remediation: {
            enabled: true,
            actions: ['clean_data', 'update_source', 'document_issue'],
            timeframe: 72,
            approval: false,
            notification: true,
          },
          exceptions: {
            enabled: true,
            approvalWorkflow: 'data_governance_team',
            maxDuration: 30,
            documentation: true,
            review: true,
          },
        },
        monitoring: {
          enabled: true,
          metrics: ['completeness', 'accuracy', 'consistency', 'timeliness'],
          alerts: [
            {
              id: 'quality-alert',
              name: 'Data Quality Alert',
              condition: 'overall_quality_score < 90%',
              severity: 'high',
              channels: ['email', 'slack'],
              recipients: ['data_team', 'stewards'],
              frequency: 'immediate',
            },
          ],
          reporting: {
            frequency: 'weekly',
            recipients: ['data_governance_team', 'executives'],
            format: 'pdf',
            includeCharts: true,
            includeDetails: true,
          },
          dashboard: {
            enabled: true,
            refreshInterval: 60,
            widgets: ['quality_score', 'issue_summary', 'trend_analysis'],
            filters: ['dataset', 'time_range', 'severity'],
            export: true,
          },
        },
        metadata: { owner: 'Data Governance Team', version: '1.0.0' },
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date(),
        effectiveDate: new Date('2024-01-01'),
      },
    ];

    defaultPolicies.forEach(policy => {
      this.governancePolicies.set(policy.id, policy);
    });
  }

  async getDataCatalog(catalogId: string): Promise<DataCatalog | null> {
    try {
      const catalog = this.dataCatalogs.get(catalogId);
      return catalog || null;
    } catch (error) {
      logger.error('Error getting data catalog:', error);
      return null;
    }
  }

  async getAllDataCatalogs(): Promise<DataCatalog[]> {
    try {
      return Array.from(this.dataCatalogs.values());
    } catch (error) {
      logger.error('Error getting all data catalogs:', error);
      return [];
    }
  }

  async getGovernancePolicy(policyId: string): Promise<GovernancePolicy | null> {
    try {
      const policy = this.governancePolicies.get(policyId);
      return policy || null;
    } catch (error) {
      logger.error('Error getting governance policy:', error);
      return null;
    }
  }

  async getAllGovernancePolicies(): Promise<GovernancePolicy[]> {
    try {
      return Array.from(this.governancePolicies.values());
    } catch (error) {
      logger.error('Error getting all governance policies:', error);
      return [];
    }
  }

  async clearCache(): Promise<void> {
    try {
      const keys = await redisManager.keys(`${this.GOVERNANCE_CACHE_PREFIX}*`);
      if (keys.length > 0) {
        await Promise.all(keys.map(key => redisManager.del(key)));
        logger.info(`Cleared ${keys.length} data governance service cache keys`);
      }
    } catch (error) {
      logger.error('Error clearing data governance service cache:', error);
    }
  }
}

export const dataGovernanceService = new DataGovernanceService();
export default dataGovernanceService;
