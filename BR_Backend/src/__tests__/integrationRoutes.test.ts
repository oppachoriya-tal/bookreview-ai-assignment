import request from 'supertest';
import app from '../index';

describe('Integration Routes', () => {
  let authToken: string;
  let adminToken: string;

  beforeAll(async () => {
    // Mock authentication tokens for testing
    authToken = 'mock-auth-token';
    adminToken = 'mock-admin-token';
  });

  describe('GET /api/integrations/services', () => {
    it('should return 401 without authentication', async () => {
      const response = await request(app)
        .get('/api/integrations/services')
        .expect(401);
      
      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /api/marketplace/products', () => {
    it('should return all API products (public)', async () => {
      const response = await request(app)
        .get('/api/integrations/marketplace/products')
        .expect(200);
      
      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data)).toBe(true);
    });
  });

  describe('POST /api/webhooks/goodreads', () => {
    it('should process Goodreads webhook', async () => {
      const webhookData = {
        eventType: 'book.updated',
        data: { bookId: '12345', title: 'Updated Book Title' }
      };

      const response = await request(app)
        .post('/api/integrations/webhooks/goodreads')
        .send(webhookData)
        .expect(200);
      
      expect(response.body.success).toBe(true);
    });
  });
});
