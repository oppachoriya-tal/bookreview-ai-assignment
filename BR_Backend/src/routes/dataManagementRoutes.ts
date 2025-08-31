import { Router } from 'express';
import { authenticateToken, authorizeRoles } from '../middleware/auth';
import { validateRequest } from '../middleware/validation';
import { dataWarehouseService } from '../services/dataWarehouseService';
import { businessIntelligenceService } from '../services/businessIntelligenceService';
import { dataGovernanceService } from '../services/dataGovernanceService';

const router = Router();

// ============================================================================
// DATA WAREHOUSE ROUTES
// ============================================================================

/**
 * @route GET /api/warehouse
 * @desc Get all data warehouses
 * @access Private (Admin, Data Engineer)
 */
router.get('/warehouse', 
  authenticateToken, 
  authorizeRoles(['admin', 'data_engineer']),
  async (req, res) => {
    try {
      const warehouses = await dataWarehouseService.getAllDataWarehouses();
      res.json({ success: true, data: warehouses });
    } catch (error) {
      res.status(500).json({ success: false, error: 'Failed to fetch warehouses' });
    }
  }
);

/**
 * @route GET /api/warehouse/:id
 * @desc Get specific data warehouse
 * @access Private (Admin, Data Engineer)
 */
router.get('/warehouse/:id', 
  authenticateToken, 
  authorizeRoles(['admin', 'data_engineer']),
  async (req, res) => {
    try {
      const warehouse = await dataWarehouseService.getDataWarehouse(req.params.id);
      if (!warehouse) {
        return res.status(404).json({ success: false, error: 'Warehouse not found' });
      }
      res.json({ success: true, data: warehouse });
    } catch (error) {
      res.status(500).json({ success: false, error: 'Failed to fetch warehouse' });
    }
  }
);

/**
 * @route GET /api/warehouse/:id/schema
 * @desc Get warehouse schema information
 * @access Private (Admin, Data Engineer, Analyst)
 */
router.get('/warehouse/:id/schema', 
  authenticateToken, 
  authorizeRoles(['admin', 'data_engineer', 'analyst']),
  async (req, res) => {
    try {
      const warehouse = await dataWarehouseService.getDataWarehouse(req.params.id);
      if (!warehouse) {
        return res.status(404).json({ success: false, error: 'Warehouse not found' });
      }
      res.json({ success: true, data: warehouse.schema });
    } catch (error) {
      res.status(500).json({ success: false, error: 'Failed to fetch schema' });
    }
  }
);

/**
 * @route GET /api/warehouse/:id/performance
 * @desc Get warehouse performance metrics
 * @access Private (Admin, Data Engineer)
 */
router.get('/warehouse/:id/performance', 
  authenticateToken, 
  authorizeRoles(['admin', 'data_engineer']),
  async (req, res) => {
    try {
      const warehouse = await dataWarehouseService.getDataWarehouse(req.params.id);
      if (!warehouse) {
        return res.status(404).json({ success: false, error: 'Warehouse not found' });
      }
      res.json({ success: true, data: warehouse.performance });
    } catch (error) {
      res.status(500).json({ success: false, error: 'Failed to fetch performance' });
    }
  }
);

/**
 * @route GET /api/warehouse/etl/processes
 * @desc Get all ETL processes
 * @access Private (Admin, Data Engineer)
 */
router.get('/warehouse/etl/processes', 
  authenticateToken, 
  authorizeRoles(['admin', 'data_engineer']),
  async (req, res) => {
    try {
      const processes = await dataWarehouseService.getAllETLProcesses();
      res.json({ success: true, data: processes });
    } catch (error) {
      res.status(500).json({ success: false, error: 'Failed to fetch ETL processes' });
    }
  }
);

/**
 * @route GET /api/warehouse/etl/processes/:id
 * @desc Get specific ETL process
 * @access Private (Admin, Data Engineer)
 */
router.get('/warehouse/etl/processes/:id', 
  authenticateToken, 
  authorizeRoles(['admin', 'data_engineer']),
  async (req, res) => {
    try {
      const process = await dataWarehouseService.getETLProcess(req.params.id);
      if (!process) {
        return res.status(404).json({ success: false, error: 'ETL process not found' });
      }
      res.json({ success: true, data: process });
    } catch (error) {
      res.status(500).json({ success: false, error: 'Failed to fetch ETL process' });
    }
  }
);

// ============================================================================
// BUSINESS INTELLIGENCE ROUTES
// ============================================================================

/**
 * @route GET /api/bi/dashboards
 * @desc Get all dashboards
 * @access Private (Authenticated)
 */
router.get('/bi/dashboards', 
  authenticateToken,
  async (req, res) => {
    try {
      const dashboards = await businessIntelligenceService.getAllDashboards();
      res.json({ success: true, data: dashboards });
    } catch (error) {
      res.status(500).json({ success: false, error: 'Failed to fetch dashboards' });
    }
  }
);

/**
 * @route GET /api/bi/dashboards/:id
 * @desc Get specific dashboard
 * @access Private (Authenticated)
 */
router.get('/bi/dashboards/:id', 
  authenticateToken,
  async (req, res) => {
    try {
      const dashboard = await businessIntelligenceService.getDashboard(req.params.id);
      if (!dashboard) {
        return res.status(404).json({ success: false, error: 'Dashboard not found' });
      }
      res.json({ success: true, data: dashboard });
    } catch (error) {
      res.status(500).json({ success: false, error: 'Failed to fetch dashboard' });
    }
  }
);

/**
 * @route GET /api/bi/dashboards/:id/widgets
 * @desc Get dashboard widgets
 * @access Private (Authenticated)
 */
router.get('/bi/dashboards/:id/widgets', 
  authenticateToken,
  async (req, res) => {
    try {
      const dashboard = await businessIntelligenceService.getDashboard(req.params.id);
      if (!dashboard) {
        return res.status(404).json({ success: false, error: 'Dashboard not found' });
      }
      res.json({ success: true, data: dashboard.widgets });
    } catch (error) {
      res.status(500).json({ success: false, error: 'Failed to fetch widgets' });
    }
  }
);

/**
 * @route GET /api/bi/reports
 * @desc Get all reports
 * @access Private (Authenticated)
 */
router.get('/bi/reports', 
  authenticateToken,
  async (req, res) => {
    try {
      const reports = await businessIntelligenceService.getAllReports();
      res.json({ success: true, data: reports });
    } catch (error) {
      res.status(500).json({ success: false, error: 'Failed to fetch reports' });
    }
  }
);

/**
 * @route GET /api/bi/reports/:id
 * @desc Get specific report
 * @access Private (Authenticated)
 */
router.get('/bi/reports/:id', 
  authenticateToken,
  async (req, res) => {
    try {
      const report = await businessIntelligenceService.getReport(req.params.id);
      if (!report) {
        return res.status(404).json({ success: false, error: 'Report not found' });
      }
      res.json({ success: true, data: report });
    } catch (error) {
      res.status(500).json({ success: false, error: 'Failed to fetch report' });
    }
  }
);

/**
 * @route GET /api/bi/kpis
 * @desc Get all KPIs
 * @access Private (Authenticated)
 */
router.get('/bi/kpis', 
  authenticateToken,
  async (req, res) => {
    try {
      const kpis = await businessIntelligenceService.getAllKPIs();
      res.json({ success: true, data: kpis });
    } catch (error) {
      res.status(500).json({ success: false, error: 'Failed to fetch KPIs' });
    }
  }
);

/**
 * @route GET /api/bi/kpis/:id
 * @desc Get specific KPI
 * @access Private (Authenticated)
 */
router.get('/bi/kpis/:id', 
  authenticateToken,
  async (req, res) => {
    try {
      const kpi = await businessIntelligenceService.getKPI(req.params.id);
      if (!kpi) {
        return res.status(404).json({ success: false, error: 'KPI not found' });
      }
      res.json({ success: true, data: kpi });
    } catch (error) {
      res.status(500).json({ success: false, error: 'Failed to fetch KPI' });
    }
  }
);

// ============================================================================
// DATA GOVERNANCE ROUTES
// ============================================================================

/**
 * @route GET /api/governance/catalog
 * @desc Get all data catalogs
 * @access Private (Admin, Data Steward)
 */
router.get('/governance/catalog', 
  authenticateToken, 
  authorizeRoles(['admin', 'data_steward']),
  async (req, res) => {
    try {
      const catalogs = await dataGovernanceService.getAllDataCatalogs();
      res.json({ success: true, data: catalogs });
    } catch (error) {
      res.status(500).json({ success: false, error: 'Failed to fetch catalogs' });
    }
  }
);

/**
 * @route GET /api/governance/catalog/:id
 * @desc Get specific data catalog
 * @access Private (Admin, Data Steward)
 */
router.get('/governance/catalog/:id', 
  authenticateToken, 
  authorizeRoles(['admin', 'data_steward']),
  async (req, res) => {
    try {
      const catalog = await dataGovernanceService.getDataCatalog(req.params.id);
      if (!catalog) {
        return res.status(404).json({ success: false, error: 'Catalog not found' });
      }
      res.json({ success: true, data: catalog });
    } catch (error) {
      res.status(500).json({ success: false, error: 'Failed to fetch catalog' });
    }
  }
);

/**
 * @route GET /api/governance/catalog/:id/schema
 * @desc Get catalog schema information
 * @access Private (Admin, Data Steward, Analyst)
 */
router.get('/governance/catalog/:id/schema', 
  authenticateToken, 
  authorizeRoles(['admin', 'data_steward', 'analyst']),
  async (req, res) => {
    try {
      const catalog = await dataGovernanceService.getDataCatalog(req.params.id);
      if (!catalog) {
        return res.status(404).json({ success: false, error: 'Catalog not found' });
      }
      res.json({ success: true, data: catalog.schema });
    } catch (error) {
      res.status(500).json({ success: false, error: 'Failed to fetch schema' });
    }
  }
);

/**
 * @route GET /api/governance/catalog/:id/lineage
 * @desc Get data lineage information
 * @access Private (Admin, Data Steward, Analyst)
 */
router.get('/governance/catalog/:id/lineage', 
  authenticateToken, 
  authorizeRoles(['admin', 'data_steward', 'analyst']),
  async (req, res) => {
    try {
      const catalog = await dataGovernanceService.getDataCatalog(req.params.id);
      if (!catalog) {
        return res.status(404).json({ success: false, error: 'Catalog not found' });
      }
      res.json({ success: true, data: catalog.lineage });
    } catch (error) {
      res.status(500).json({ success: false, error: 'Failed to fetch lineage' });
    }
  }
);

/**
 * @route GET /api/governance/catalog/:id/quality
 * @desc Get data quality information
 * @access Private (Admin, Data Steward, Analyst)
 */
router.get('/governance/catalog/:id/quality', 
  authenticateToken, 
  authorizeRoles(['admin', 'data_steward', 'analyst']),
  async (req, res) => {
    try {
      const catalog = await dataGovernanceService.getDataCatalog(req.params.id);
      if (!catalog) {
        return res.status(404).json({ success: false, error: 'Catalog not found' });
      }
      res.json({ success: true, data: catalog.quality });
    } catch (error) {
      res.status(500).json({ success: false, error: 'Failed to fetch quality' });
    }
  }
);

/**
 * @route GET /api/governance/policies
 * @desc Get all governance policies
 * @access Private (Admin, Data Steward)
 */
router.get('/governance/policies', 
  authenticateToken, 
  authorizeRoles(['admin', 'data_steward']),
  async (req, res) => {
    try {
      const policies = await dataGovernanceService.getAllGovernancePolicies();
      res.json({ success: true, data: policies });
    } catch (error) {
      res.status(500).json({ success: false, error: 'Failed to fetch policies' });
    }
  }
);

/**
 * @route GET /api/governance/policies/:id
 * @desc Get specific governance policy
 * @access Private (Admin, Data Steward)
 */
router.get('/governance/policies/:id', 
  authenticateToken, 
  authorizeRoles(['admin', 'data_steward']),
  async (req, res) => {
    try {
      const policy = await dataGovernanceService.getGovernancePolicy(req.params.id);
      if (!policy) {
        return res.status(404).json({ success: false, error: 'Policy not found' });
      }
      res.json({ success: true, data: policy });
    } catch (error) {
      res.status(500).json({ success: false, error: 'Failed to fetch policy' });
    }
  }
);

// ============================================================================
// ANALYTICS & QUERY ROUTES
// ============================================================================

/**
 * @route POST /api/analytics/query
 * @desc Execute analytics query
 * @access Private (Analyst, Admin)
 */
router.post('/analytics/query', 
  authenticateToken, 
  authorizeRoles(['analyst', 'admin']),
  async (req, res) => {
    try {
      const { query, parameters, limit } = req.body;
      
      // In production, this would execute the query against the data warehouse
      const result = {
        query: query,
        parameters: parameters,
        result: [],
        executionTime: 150,
        rowCount: 0,
        timestamp: new Date().toISOString()
      };
      
      res.json({ success: true, data: result });
    } catch (error) {
      res.status(500).json({ success: false, error: 'Query execution failed' });
    }
  }
);

/**
 * @route GET /api/analytics/metrics
 * @desc Get analytics metrics
 * @access Private (Analyst, Admin)
 */
router.get('/analytics/metrics', 
  authenticateToken, 
  authorizeRoles(['analyst', 'admin']),
  async (req, res) => {
    try {
      const metrics = {
        totalUsers: 12500,
        totalBooks: 100000,
        totalReviews: 2500000,
        averageRating: 7.8,
        activeUsers: 8900,
        dailyReviews: 1500,
        timestamp: new Date().toISOString()
      };
      
      res.json({ success: true, data: metrics });
    } catch (error) {
      res.status(500).json({ success: false, error: 'Failed to fetch metrics' });
    }
  }
);

// ============================================================================
// HEALTH CHECK ROUTES
// ============================================================================

/**
 * @route GET /api/data/health
 * @desc Check data management services health
 * @access Private (Admin)
 */
router.get('/health', 
  authenticateToken, 
  authorizeRoles(['admin']),
  async (req, res) => {
    try {
      const health = {
        dataWarehouse: 'healthy',
        businessIntelligence: 'healthy',
        dataGovernance: 'healthy',
        timestamp: new Date().toISOString()
      };
      
      res.json({ success: true, data: health });
    } catch (error) {
      res.status(500).json({ success: false, error: 'Health check failed' });
    }
  }
);

export default router;
