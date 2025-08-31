import request from 'supertest';
import app from '../index';

describe('Data Management Routes', () => {
  let authToken: string;
  let adminToken: string;

  beforeAll(async () => {
    // Mock authentication tokens for testing
    authToken = 'mock-auth-token';
    adminToken = 'mock-admin-token';
  });

  describe('GET /api/data/warehouse', () => {
    it('should return 401 without authentication', async () => {
      const response = await request(app)
        .get('/api/data/warehouse')
        .expect(401);
      
      expect(response.body.success).toBe(false);
    });

    it('should return 403 without proper role', async () => {
      const response = await request(app)
        .get('/api/data/warehouse')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(403);
      
      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /api/data/bi/dashboards', () => {
    it('should return 401 without authentication', async () => {
      const response = await request(app)
        .get('/api/data/bi/dashboards')
        .expect(401);
      
      expect(response.body.success).toBe(false);
    });

    it('should return dashboards for authenticated user', async () => {
      const response = await request(app)
        .get('/api/data/bi/dashboards')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);
      
      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data)).toBe(true);
    });
  });

  describe('GET /api/data/governance/catalog', () => {
    it('should return 401 without authentication', async () => {
      const response = await request(app)
        .get('/api/data/governance/catalog')
        .expect(401);
      
      expect(response.body.success).toBe(false);
    });

    it('should return 403 without proper role', async () => {
      const response = await request(app)
        .get('/api/data/governance/catalog')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(403);
      
      expect(response.body.success).toBe(false);
    });
  });

  describe('POST /api/data/analytics/query', () => {
    it('should return 401 without authentication', async () => {
      const response = await request(app)
        .post('/api/data/analytics/query')
        .send({ query: 'SELECT * FROM users' })
        .expect(401);
      
      expect(response.body.success).toBe(false);
    });

    it('should execute analytics query for analyst', async () => {
      const queryData = {
        query: 'SELECT COUNT(*) FROM users',
        parameters: {},
        limit: 100
      };

      const response = await request(app)
        .post('/api/data/analytics/query')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(queryData)
        .expect(200);
      
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('query');
      expect(response.body.data).toHaveProperty('executionTime');
    });
  });

  describe('GET /api/data/analytics/metrics', () => {
    it('should return 401 without authentication', async () => {
      const response = await request(app)
        .get('/api/data/analytics/metrics')
        .expect(401);
      
      expect(response.body.success).toBe(false);
    });

    it('should return analytics metrics for analyst', async () => {
      const response = await request(app)
        .get('/api/data/analytics/metrics')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
      
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('totalUsers');
      expect(response.body.data).toHaveProperty('totalBooks');
      expect(response.body.data).toHaveProperty('totalReviews');
    });
  });

  describe('GET /api/data/health', () => {
    it('should return 401 without authentication', async () => {
      const response = await request(app)
        .get('/api/data/health')
        .expect(401);
      
      expect(response.body.success).toBe(false);
    });

    it('should return 403 without admin role', async () => {
      const response = await request(app)
        .get('/api/data/health')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(403);
      
      expect(response.body.success).toBe(false);
    });

    it('should return data management services health for admin', async () => {
      const response = await request(app)
        .get('/api/data/health')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
      
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('dataWarehouse');
      expect(response.body.data).toHaveProperty('businessIntelligence');
      expect(response.body.data).toHaveProperty('dataGovernance');
      expect(response.body.data).toHaveProperty('timestamp');
    });
  });
});
