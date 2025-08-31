import { PrismaClient } from '@prisma/client';
import { redisManager } from '../config/redis';
import { logger } from '../config/logger';
import { config } from '../config/environment';
import { EventEmitter } from 'events';
import { v4 as uuidv4 } from 'uuid';

const prisma = new PrismaClient();

export interface Dashboard {
  id: string;
  name: string;
  description: string;
  category: 'executive' | 'operational' | 'analytical' | 'tactical';
  status: 'active' | 'draft' | 'archived' | 'maintenance';
  layout: DashboardLayout;
  widgets: DashboardWidget[];
  filters: DashboardFilter[];
  permissions: DashboardPermission[];
  schedule: DashboardSchedule;
  metadata: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
  lastViewed: Date;
  viewCount: number;
}

export interface DashboardLayout {
  type: 'grid' | 'flexible' | 'responsive';
  columns: number;
  rows: number;
  gridGap: number;
  padding: number;
  background: string;
  theme: 'light' | 'dark' | 'custom';
}

export interface DashboardWidget {
  id: string;
  name: string;
  type: 'chart' | 'table' | 'metric' | 'gauge' | 'map' | 'text' | 'custom';
  position: WidgetPosition;
  size: WidgetSize;
  configuration: WidgetConfiguration;
  dataSource: DataSourceConfig;
  refreshInterval: number; // seconds
  lastRefresh: Date;
  status: 'active' | 'error' | 'loading' | 'disabled';
}

export interface WidgetPosition {
  x: number;
  y: number;
  z: number;
}

export interface WidgetSize {
  width: number;
  height: number;
  minWidth: number;
  minHeight: number;
  resizable: boolean;
}

export interface WidgetConfiguration {
  title: string;
  subtitle?: string;
  showLegend: boolean;
  showGrid: boolean;
  colors: string[];
  fontFamily: string;
  fontSize: number;
  customSettings: Record<string, any>;
}

export interface DataSourceConfig {
  type: 'query' | 'api' | 'file' | 'stream';
  connection: string;
  query?: string;
  parameters: QueryParameter[];
  cache: boolean;
  cacheTTL: number;
}

export interface QueryParameter {
  id: string;
  name: string;
  type: 'string' | 'number' | 'date' | 'boolean' | 'list';
  defaultValue?: any;
  required: boolean;
  validation?: string;
}

export interface DashboardFilter {
  id: string;
  name: string;
  type: 'date_range' | 'dropdown' | 'text' | 'number_range' | 'multi_select';
  dataSource: string;
  defaultValue?: any;
  required: boolean;
  affects: string[]; // widget IDs
  configuration: FilterConfiguration;
}

export interface FilterConfiguration {
  placeholder?: string;
  minValue?: number;
  maxValue?: number;
  step?: number;
  format?: string;
  options?: FilterOption[];
}

export interface FilterOption {
  value: any;
  label: string;
  description?: string;
}

export interface DashboardPermission {
  id: string;
  userId: string;
  role: 'viewer' | 'editor' | 'admin' | 'owner';
  permissions: string[];
  grantedAt: Date;
  grantedBy: string;
  expiresAt?: Date;
}

export interface DashboardSchedule {
  enabled: boolean;
  frequency: 'hourly' | 'daily' | 'weekly' | 'monthly';
  time: string;
  timezone: string;
  recipients: string[];
  format: 'pdf' | 'excel' | 'html' | 'image';
  lastSent?: Date;
  nextSend?: Date;
}

export interface Report {
  id: string;
  name: string;
  description: string;
  type: 'scheduled' | 'on_demand' | 'real_time' | 'interactive';
  category: 'operational' | 'analytical' | 'regulatory' | 'executive';
  status: 'active' | 'draft' | 'archived' | 'error';
  template: ReportTemplate;
  dataSource: DataSourceConfig;
  parameters: ReportParameter[];
  schedule: ReportSchedule;
  delivery: ReportDelivery;
  metadata: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
  lastGenerated?: Date;
  generationCount: number;
}

export interface ReportTemplate {
  id: string;
  name: string;
  description: string;
  format: 'pdf' | 'excel' | 'html' | 'csv' | 'json';
  layout: ReportLayout;
  sections: ReportSection[];
  styling: ReportStyling;
  header: ReportHeader;
  footer: ReportFooter;
}

export interface ReportLayout {
  orientation: 'portrait' | 'landscape';
  pageSize: 'a4' | 'letter' | 'legal' | 'custom';
  margins: Margins;
  columns: number;
  spacing: number;
}

export interface Margins {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

export interface ReportSection {
  id: string;
  name: string;
  type: 'header' | 'content' | 'footer' | 'page_break';
  content: SectionContent[];
  layout: SectionLayout;
  styling: SectionStyling;
}

export interface SectionContent {
  id: string;
  type: 'text' | 'image' | 'chart' | 'table' | 'metric' | 'custom';
  data: any;
  configuration: Record<string, any>;
}

export interface SectionLayout {
  width: number;
  height: number;
  position: 'left' | 'center' | 'right';
  alignment: 'top' | 'middle' | 'bottom';
  padding: number;
}

export interface SectionStyling {
  backgroundColor: string;
  borderColor: string;
  borderWidth: number;
  borderRadius: number;
  fontFamily: string;
  fontSize: number;
  fontWeight: string;
  color: string;
}

export interface ReportHeader {
  title: string;
  subtitle?: string;
  logo?: string;
  date: boolean;
  pageNumber: boolean;
  customFields: Record<string, any>;
}

export interface ReportFooter {
  text?: string;
  pageNumber: boolean;
  totalPages: boolean;
  customFields: Record<string, any>;
}

export interface ReportParameter {
  id: string;
  name: string;
  type: 'string' | 'number' | 'date' | 'boolean' | 'list' | 'multi_select';
  defaultValue?: any;
  required: boolean;
  validation?: string;
  options?: ParameterOption[];
}

export interface ParameterOption {
  value: any;
  label: string;
  description?: string;
}

export interface ReportSchedule {
  enabled: boolean;
  frequency: 'hourly' | 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly';
  cronExpression?: string;
  time: string;
  timezone: string;
  startDate: Date;
  endDate?: Date;
  lastRun?: Date;
  nextRun?: Date;
}

export interface ReportDelivery {
  method: 'email' | 'ftp' | 's3' | 'webhook' | 'print';
  recipients: string[];
  subject?: string;
  message?: string;
  attachments: boolean;
  compression: boolean;
  encryption: boolean;
}

export interface KPI {
  id: string;
  name: string;
  description: string;
  category: 'financial' | 'operational' | 'customer' | 'process' | 'growth';
  type: 'metric' | 'ratio' | 'percentage' | 'currency' | 'count';
  status: 'active' | 'draft' | 'archived' | 'deprecated';
  definition: KPIDefinition;
  targets: KPITarget[];
  calculation: KPICalculation;
  visualization: KPIVisualization;
  metadata: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
  lastCalculated: Date;
  currentValue: number;
  previousValue: number;
  trend: 'improving' | 'stable' | 'declining';
}

export interface KPIDefinition {
  formula: string;
  unit: string;
  precision: number;
  direction: 'higher_is_better' | 'lower_is_better' | 'target_range';
  description: string;
  businessContext: string;
}

export interface KPITarget {
  id: string;
  name: string;
  value: number;
  type: 'minimum' | 'target' | 'stretch' | 'threshold';
  period: 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly';
  status: 'on_track' | 'at_risk' | 'off_track' | 'achieved';
  startDate: Date;
  endDate: Date;
}

export interface KPICalculation {
  dataSource: string;
  query: string;
  refreshInterval: number; // seconds
  aggregation: 'sum' | 'avg' | 'count' | 'min' | 'max' | 'custom';
  filters: KPIFilter[];
  transformations: KPITransformation[];
}

export interface KPIFilter {
  field: string;
  operator: 'equals' | 'not_equals' | 'greater_than' | 'less_than' | 'contains' | 'in';
  value: any;
  logicalOperator: 'and' | 'or';
}

export interface KPITransformation {
  type: 'calculate' | 'format' | 'validate' | 'enrich';
  configuration: Record<string, any>;
}

export interface KPIVisualization {
  type: 'gauge' | 'trend' | 'comparison' | 'status';
  colors: KPIColors;
  thresholds: KPIThreshold[];
  chartType?: string;
  configuration: Record<string, any>;
}

export interface KPIColors {
  good: string;
  warning: string;
  critical: string;
  neutral: string;
}

export interface KPIThreshold {
  value: number;
  color: string;
  label: string;
  status: 'good' | 'warning' | 'critical';
}

export interface BIConfig {
  enabled: boolean;
  dashboards: boolean;
  reports: boolean;
  kpis: boolean;
  realTime: boolean;
  mobile: boolean;
}

export class BusinessIntelligenceService extends EventEmitter {
  private readonly CACHE_TTL = 1800;
  private readonly BI_CACHE_PREFIX = 'bi:';
  private config: BIConfig;
  private dashboards: Map<string, Dashboard>;
  private reports: Map<string, Report>;
  private kpis: Map<string, KPI>;

  constructor() {
    super();
    this.config = this.getDefaultConfig();
    this.dashboards = new Map();
    this.reports = new Map();
    this.kpis = new Map();
    
    this.initializeDefaultDashboards();
    this.initializeDefaultReports();
    this.initializeDefaultKPIs();
  }

  private getDefaultConfig(): BIConfig {
    return {
      enabled: true,
      dashboards: true,
      reports: true,
      kpis: true,
      realTime: true,
      mobile: true,
    };
  }

  private initializeDefaultDashboards(): void {
    const defaultDashboards: Dashboard[] = [
      {
        id: 'executive-dashboard',
        name: 'Executive Dashboard',
        description: 'High-level overview of book review platform performance',
        category: 'executive',
        status: 'active',
        layout: {
          type: 'grid',
          columns: 4,
          rows: 3,
          gridGap: 16,
          padding: 20,
          background: '#f8fafc',
          theme: 'light',
        },
        widgets: [
          {
            id: 'total-users-widget',
            name: 'Total Users',
            type: 'metric',
            position: { x: 0, y: 0, z: 1 },
            size: { width: 1, height: 1, minWidth: 1, minHeight: 1, resizable: true },
            configuration: {
              title: 'Total Users',
              subtitle: 'Registered users',
              showLegend: false,
              showGrid: false,
              colors: ['#3b82f6'],
              fontFamily: 'Inter',
              fontSize: 14,
              customSettings: {},
            },
            dataSource: {
              type: 'query',
              connection: 'warehouse',
              query: 'SELECT COUNT(DISTINCT user_id) as total_users FROM dim_users',
              parameters: [],
              cache: true,
              cacheTTL: 3600,
            },
            refreshInterval: 3600,
            lastRefresh: new Date(),
            status: 'active',
          },
          {
            id: 'book-reviews-chart',
            name: 'Book Reviews Trend',
            type: 'chart',
            position: { x: 1, y: 0, z: 1 },
            size: { width: 2, height: 2, minWidth: 1, minHeight: 1, resizable: true },
            configuration: {
              title: 'Book Reviews Trend',
              subtitle: 'Monthly review count',
              showLegend: true,
              showGrid: true,
              colors: ['#10b981', '#3b82f6', '#f59e0b'],
              fontFamily: 'Inter',
              fontSize: 12,
              customSettings: { chartType: 'line' },
            },
            dataSource: {
              type: 'query',
              connection: 'warehouse',
              query: 'SELECT DATE_TRUNC(\'month\', created_date) as month, COUNT(*) as review_count FROM book_reviews_fact GROUP BY month ORDER BY month',
              parameters: [],
              cache: true,
              cacheTTL: 86400,
            },
            refreshInterval: 86400,
            lastRefresh: new Date(),
            status: 'active',
          },
        ],
        filters: [
          {
            id: 'date-filter',
            name: 'Date Range',
            type: 'date_range',
            dataSource: 'warehouse',
            defaultValue: { start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), end: new Date() },
            required: true,
            affects: ['total-users-widget', 'book-reviews-chart'],
            configuration: {
              format: 'YYYY-MM-DD',
            },
          },
        ],
        permissions: [
          {
            id: 'exec-permission',
            userId: 'executive-user',
            role: 'viewer',
            permissions: ['view', 'export'],
            grantedAt: new Date('2024-01-01'),
            grantedBy: 'admin',
          },
        ],
        schedule: {
          enabled: true,
          frequency: 'daily',
          time: '08:00',
          timezone: 'UTC',
          recipients: ['executives@bookreview.com'],
          format: 'pdf',
          lastSent: new Date(),
          nextSend: new Date(Date.now() + 24 * 60 * 60 * 1000),
        },
        metadata: { owner: 'BI Team', version: '1.0.0' },
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date(),
        lastViewed: new Date(),
        viewCount: 1250,
      },
    ];

    defaultDashboards.forEach(dashboard => {
      this.dashboards.set(dashboard.id, dashboard);
    });
  }

  private initializeDefaultReports(): void {
    const defaultReports: Report[] = [
      {
        id: 'monthly-review-report',
        name: 'Monthly Review Report',
        description: 'Comprehensive monthly report on book reviews and ratings',
        type: 'scheduled',
        category: 'operational',
        status: 'active',
        template: {
          id: 'monthly-template',
          name: 'Monthly Report Template',
          description: 'Standard template for monthly reports',
          format: 'pdf',
          layout: {
            orientation: 'portrait',
            pageSize: 'a4',
            margins: { top: 20, bottom: 20, left: 20, right: 20 },
            columns: 1,
            spacing: 10,
          },
          sections: [
            {
              id: 'header-section',
              name: 'Header',
              type: 'header',
              content: [
                {
                  id: 'title-content',
                  type: 'text',
                  data: 'Monthly Review Report',
                  configuration: { fontSize: 24, fontWeight: 'bold' },
                },
              ],
              layout: { width: 100, height: 50, position: 'center', alignment: 'top', padding: 10 },
              styling: { backgroundColor: '#f8fafc', borderColor: '#e2e8f0', borderWidth: 1, borderRadius: 5, fontFamily: 'Inter', fontSize: 16, fontWeight: 'normal', color: '#1e293b' },
            },
          ],
          styling: { backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderWidth: 0, borderRadius: 0, fontFamily: 'Inter', fontSize: 12, fontWeight: 'normal', color: '#1e293b' },
          header: { title: 'Monthly Review Report', subtitle: 'Book Review Platform', date: true, pageNumber: true, customFields: {} },
          footer: { text: 'Generated by Book Review Platform', pageNumber: true, totalPages: true, customFields: {} },
        },
        dataSource: {
          type: 'query',
          connection: 'warehouse',
          query: 'SELECT * FROM monthly_review_summary WHERE report_date = $1',
          parameters: [
            { id: 'report-date', name: 'Report Date', type: 'date', defaultValue: new Date(), required: true, validation: 'not_null' },
          ],
          cache: false,
          cacheTTL: 0,
        },
        parameters: [
          { id: 'month', name: 'Month', type: 'date', defaultValue: new Date(), required: true, options: [] },
        ],
        schedule: {
          enabled: true,
          frequency: 'monthly',
          time: '01:00',
          timezone: 'UTC',
          startDate: new Date('2024-01-01'),
          lastRun: new Date(),
          nextRun: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        },
        delivery: {
          method: 'email',
          recipients: ['managers@bookreview.com'],
          subject: 'Monthly Review Report - {month}',
          message: 'Please find attached the monthly review report for {month}.',
          attachments: true,
          compression: true,
          encryption: false,
        },
        metadata: { owner: 'Operations Team', version: '1.0.0' },
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date(),
        generationCount: 12,
      },
    ];

    defaultReports.forEach(report => {
      this.reports.set(report.id, report);
    });
  }

  private initializeDefaultKPIs(): void {
    const defaultKPIs: KPI[] = [
      {
        id: 'user-engagement-kpi',
        name: 'User Engagement Rate',
        description: 'Percentage of active users engaging with the platform',
        category: 'customer',
        type: 'percentage',
        status: 'active',
        definition: {
          formula: '(Active Users / Total Users) * 100',
          unit: '%',
          precision: 2,
          direction: 'higher_is_better',
          description: 'Measures user engagement and platform adoption',
          businessContext: 'Key indicator of platform health and user satisfaction',
        },
        targets: [
          {
            id: 'target-1',
            name: 'Minimum Target',
            value: 60,
            type: 'minimum',
            period: 'monthly',
            status: 'on_track',
            startDate: new Date('2024-01-01'),
            endDate: new Date('2024-12-31'),
          },
          {
            id: 'target-2',
            name: 'Stretch Target',
            value: 80,
            type: 'stretch',
            period: 'monthly',
            status: 'at_risk',
            startDate: new Date('2024-01-01'),
            endDate: new Date('2024-12-31'),
          },
        ],
        calculation: {
          dataSource: 'warehouse',
          query: 'SELECT (COUNT(DISTINCT active_user_id) * 100.0 / COUNT(DISTINCT total_user_id)) as engagement_rate FROM user_engagement_summary WHERE date = $1',
          refreshInterval: 3600,
          aggregation: 'custom',
          filters: [
            { field: 'date', operator: 'equals', value: 'current_date', logicalOperator: 'and' },
          ],
          transformations: [],
        },
        visualization: {
          type: 'gauge',
          colors: { good: '#10b981', warning: '#f59e0b', critical: '#ef4444', neutral: '#6b7280' },
          thresholds: [
            { value: 60, color: '#10b981', label: 'Good', status: 'good' },
            { value: 80, color: '#f59e0b', label: 'Excellent', status: 'warning' },
          ],
          chartType: 'gauge',
          configuration: { minValue: 0, maxValue: 100, targetValue: 80 },
        },
        metadata: { owner: 'Product Team', version: '1.0.0' },
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date(),
        lastCalculated: new Date(),
        currentValue: 72.5,
        previousValue: 70.2,
        trend: 'improving',
      },
    ];

    defaultKPIs.forEach(kpi => {
      this.kpis.set(kpi.id, kpi);
    });
  }

  async getDashboard(dashboardId: string): Promise<Dashboard | null> {
    try {
      const dashboard = this.dashboards.get(dashboardId);
      return dashboard || null;
    } catch (error) {
      logger.error('Error getting dashboard:', error);
      return null;
    }
  }

  async getAllDashboards(): Promise<Dashboard[]> {
    try {
      return Array.from(this.dashboards.values());
    } catch (error) {
      logger.error('Error getting all dashboards:', error);
      return [];
    }
  }

  async getReport(reportId: string): Promise<Report | null> {
    try {
      const report = this.reports.get(reportId);
      return report || null;
    } catch (error) {
      logger.error('Error getting report:', error);
      return null;
    }
  }

  async getAllReports(): Promise<Report[]> {
    try {
      return Array.from(this.reports.values());
    } catch (error) {
      logger.error('Error getting all reports:', error);
      return [];
    }
  }

  async getKPI(kpiId: string): Promise<KPI | null> {
    try {
      const kpi = this.kpis.get(kpiId);
      return kpi || null;
    } catch (error) {
      logger.error('Error getting KPI:', error);
      return null;
    }
  }

  async getAllKPIs(): Promise<KPI[]> {
    try {
      return Array.from(this.kpis.values());
    } catch (error) {
      logger.error('Error getting all KPIs:', error);
      return [];
    }
  }

  async clearCache(): Promise<void> {
    try {
      const keys = await redisManager.keys(`${this.BI_CACHE_PREFIX}*`);
      if (keys.length > 0) {
        await Promise.all(keys.map(key => redisManager.del(key)));
        logger.info(`Cleared ${keys.length} business intelligence service cache keys`);
      }
    } catch (error) {
      logger.error('Error clearing business intelligence service cache:', error);
    }
  }
}

export const businessIntelligenceService = new BusinessIntelligenceService();
export default businessIntelligenceService;
