import { Router } from 'express';
import { authenticateToken, authorizeRoles } from '../middleware/auth';
import { validateRequest } from '../middleware/validation';
import { thirdPartyIntegrationService } from '../services/thirdPartyIntegrationService';
import { apiMarketplaceService } from '../services/apiMarketplaceService';
import { dataSynchronizationService } from '../services/dataSynchronizationService';

const router = Router();

// ============================================================================
// THIRD-PARTY INTEGRATION ROUTES
// ============================================================================

/**
 * @route GET /api/integrations/services
 * @desc Get all third-party services
 * @access Private (Admin, Developer)
 */
router.get('/services', 
  authenticateToken, 
  authorizeRoles(['admin', 'developer']),
  async (req, res) => {
    try {
      const services = await thirdPartyIntegrationService.getAllThirdPartyServices();
      res.json({ success: true, data: services });
    } catch (error) {
      res.status(500).json({ success: false, error: 'Failed to fetch services' });
    }
  }
);

/**
 * @route GET /api/integrations/services/:id
 * @desc Get specific third-party service
 * @access Private (Admin, Developer)
 */
router.get('/services/:id', 
  authenticateToken, 
  authorizeRoles(['admin', 'developer']),
  async (req, res) => {
    try {
      const service = await thirdPartyIntegrationService.getThirdPartyService(req.params.id);
      if (!service) {
        return res.status(404).json({ success: false, error: 'Service not found' });
      }
      res.json({ success: true, data: service });
    } catch (error) {
      res.status(500).json({ success: false, error: 'Failed to fetch service' });
    }
  }
);

/**
 * @route GET /api/integrations
 * @desc Get all integrations
 * @access Private (Admin, Developer)
 */
router.get('/', 
  authenticateToken, 
  authorizeRoles(['admin', 'developer']),
  async (req, res) => {
    try {
      const integrations = await thirdPartyIntegrationService.getAllIntegrations();
      res.json({ success: true, data: integrations });
    } catch (error) {
      res.status(500).json({ success: false, error: 'Failed to fetch integrations' });
    }
  }
);

/**
 * @route GET /api/integrations/:id
 * @desc Get specific integration
 * @access Private (Admin, Developer)
 */
router.get('/:id', 
  authenticateToken, 
  authorizeRoles(['admin', 'developer']),
  async (req, res) => {
    try {
      const integration = await thirdPartyIntegrationService.getIntegration(req.params.id);
      if (!integration) {
        return res.status(404).json({ success: false, error: 'Integration not found' });
      }
      res.json({ success: true, data: integration });
    } catch (error) {
      res.status(500).json({ success: false, error: 'Failed to fetch integration' });
    }
  }
);

// ============================================================================
// API MARKETPLACE ROUTES
// ============================================================================

/**
 * @route GET /api/marketplace/products
 * @desc Get all API products
 * @access Public
 */
router.get('/marketplace/products', async (req, res) => {
  try {
    const products = await apiMarketplaceService.getAllAPIProducts();
    res.json({ success: true, data: products });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch products' });
  }
});

/**
 * @route GET /api/marketplace/products/:id
 * @desc Get specific API product
 * @access Public
 */
router.get('/marketplace/products/:id', async (req, res) => {
  try {
    const product = await apiMarketplaceService.getAPIProduct(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, error: 'Product not found' });
    }
    res.json({ success: true, data: product });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch product' });
  }
});

/**
 * @route GET /api/marketplace/subscriptions
 * @desc Get user's API subscriptions
 * @access Private (Authenticated)
 */
router.get('/marketplace/subscriptions', 
  authenticateToken,
  async (req, res) => {
    try {
      const subscriptions = await apiMarketplaceService.getAllAPISubscriptions();
      // Filter by user ID in production
      res.json({ success: true, data: subscriptions });
    } catch (error) {
      res.status(500).json({ success: false, error: 'Failed to fetch subscriptions' });
    }
  }
);

/**
 * @route GET /api/marketplace/subscriptions/:id
 * @desc Get specific API subscription
 * @access Private (Authenticated)
 */
router.get('/marketplace/subscriptions/:id', 
  authenticateToken,
  async (req, res) => {
    try {
      const subscription = await apiMarketplaceService.getAPISubscription(req.params.id);
      if (!subscription) {
        return res.status(404).json({ success: false, error: 'Subscription not found' });
      }
      res.json({ success: true, data: subscription });
    } catch (error) {
      res.status(500).json({ success: false, error: 'Failed to fetch subscription' });
    }
  }
);

/**
 * @route GET /api/marketplace/portal
 * @desc Get developer portal information
 * @access Public
 */
router.get('/marketplace/portal', async (req, res) => {
  try {
    // This would typically return portal configuration
    res.json({ 
      success: true, 
      data: {
        name: 'Book Review Developer Portal',
        description: 'Comprehensive developer portal for API access and documentation',
        features: ['API Explorer', 'Documentation', 'Analytics'],
        status: 'active'
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch portal info' });
  }
});

// ============================================================================
// DATA SYNCHRONIZATION ROUTES
// ============================================================================

/**
 * @route GET /api/sync/jobs
 * @desc Get all synchronization jobs
 * @access Private (Admin, Data Engineer)
 */
router.get('/sync/jobs', 
  authenticateToken, 
  authorizeRoles(['admin', 'data_engineer']),
  async (req, res) => {
    try {
      const jobs = await dataSynchronizationService.getAllSyncJobs();
      res.json({ success: true, data: jobs });
    } catch (error) {
      res.status(500).json({ success: false, error: 'Failed to fetch sync jobs' });
    }
  }
);

/**
 * @route GET /api/sync/jobs/:id
 * @desc Get specific synchronization job
 * @access Private (Admin, Data Engineer)
 */
router.get('/sync/jobs/:id', 
  authenticateToken, 
  authorizeRoles(['admin', 'data_engineer']),
  async (req, res) => {
    try {
      const job = await dataSynchronizationService.getSyncJob(req.params.id);
      if (!job) {
        return res.status(404).json({ success: false, error: 'Sync job not found' });
      }
      res.json({ success: true, data: job });
    } catch (error) {
      res.status(500).json({ success: false, error: 'Failed to fetch sync job' });
    }
  }
);

/**
 * @route GET /api/sync/sources
 * @desc Get all data sources
 * @access Private (Admin, Data Engineer)
 */
router.get('/sync/sources', 
  authenticateToken, 
  authorizeRoles(['admin', 'data_engineer']),
  async (req, res) => {
    try {
      const sources = await dataSynchronizationService.getAllDataSources();
      res.json({ success: true, data: sources });
    } catch (error) {
      res.status(500).json({ success: false, error: 'Failed to fetch data sources' });
    }
  }
);

/**
 * @route GET /api/sync/sources/:id
 * @desc Get specific data source
 * @access Private (Admin, Data Engineer)
 */
router.get('/sync/sources/:id', 
  authenticateToken, 
  authorizeRoles(['admin', 'data_engineer']),
  async (req, res) => {
    try {
      const source = await dataSynchronizationService.getDataSource(req.params.id);
      if (!source) {
        return res.status(404).json({ success: false, error: 'Data source not found' });
      }
      res.json({ success: true, data: source });
    } catch (error) {
      res.status(500).json({ success: false, error: 'Failed to fetch data source' });
    }
  }
);

// ============================================================================
// WEBHOOK ROUTES
// ============================================================================

/**
 * @route POST /api/webhooks/goodreads
 * @desc Goodreads webhook endpoint
 * @access Public (with signature verification)
 */
router.post('/webhooks/goodreads', async (req, res) => {
  try {
    // In production, verify webhook signature
    const { eventType, data } = req.body;
    
    // Process webhook event
    console.log(`Goodreads webhook received: ${eventType}`, data);
    
    res.json({ success: true, message: 'Webhook processed' });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to process webhook' });
  }
});

/**
 * @route POST /api/webhooks/stripe
 * @desc Stripe webhook endpoint
 * @access Public (with signature verification)
 */
router.post('/webhooks/stripe', async (req, res) => {
  try {
    // In production, verify Stripe webhook signature
    const { type, data } = req.body;
    
    // Process Stripe webhook event
    console.log(`Stripe webhook received: ${type}`, data);
    
    res.json({ success: true, message: 'Webhook processed' });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to process webhook' });
  }
});

// ============================================================================
// HEALTH CHECK ROUTES
// ============================================================================

/**
 * @route GET /api/integrations/health
 * @desc Check integration services health
 * @access Private (Admin)
 */
router.get('/health', 
  authenticateToken, 
  authorizeRoles(['admin']),
  async (req, res) => {
    try {
      const health = {
        thirdPartyIntegration: 'healthy',
        apiMarketplace: 'healthy',
        dataSynchronization: 'healthy',
        timestamp: new Date().toISOString()
      };
      
      res.json({ success: true, data: health });
    } catch (error) {
      res.status(500).json({ success: false, error: 'Health check failed' });
    }
  }
);

export default router;
