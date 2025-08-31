import { Router } from 'express';
import authRoutes from './authRoutes';
import userRoutes from './userRoutes';
import bookRoutes from './bookRoutes';
import reviewRoutes from './reviewRoutes';
import commentRoutes from './commentRoutes';
import favoriteRoutes from './favoriteRoutes';
import searchRoutes from './searchRoutes';
import integrationRoutes from './integrationRoutes';
import dataManagementRoutes from './dataManagementRoutes';

const router = Router();

// API version prefix
const API_PREFIX = '/api';

// Mount routes
router.use(`${API_PREFIX}/auth`, authRoutes);
router.use(`${API_PREFIX}/users`, userRoutes);
router.use(`${API_PREFIX}/books`, bookRoutes);
router.use(`${API_PREFIX}/reviews`, reviewRoutes);
router.use(`${API_PREFIX}/comments`, commentRoutes);
router.use(`${API_PREFIX}/favorites`, favoriteRoutes);
router.use(`${API_PREFIX}/search`, searchRoutes);
router.use(`${API_PREFIX}/integrations`, integrationRoutes);
router.use(`${API_PREFIX}/data`, dataManagementRoutes);

// Health check route
router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'Book Review API is running',
    timestamp: new Date().toISOString(),
    version: process.env.npm_package_version || '1.0.0'
  });
});

// API documentation route
router.get('/docs', (req, res) => {
  res.json({
    success: true,
    message: 'Book Review API Documentation',
    endpoints: {
      auth: `${API_PREFIX}/auth`,
      users: `${API_PREFIX}/users`,
      books: `${API_PREFIX}/books`,
      reviews: `${API_PREFIX}/reviews`,
      comments: `${API_PREFIX}/comments`,
      favorites: `${API_PREFIX}/favorites`,
      search: `${API_PREFIX}/search`,
      integrations: `${API_PREFIX}/integrations`,
      data: `${API_PREFIX}/data`
    },
    documentation: '/api-docs'
  });
});

// 404 handler for unmatched routes
router.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`,
    availableRoutes: [
      '/health',
      '/docs',
      `${API_PREFIX}/auth`,
      `${API_PREFIX}/users`,
      `${API_PREFIX}/books`,
      `${API_PREFIX}/reviews`,
      `${API_PREFIX}/comments`,
      `${API_PREFIX}/favorites`,
      `${API_PREFIX}/search`,
      `${API_PREFIX}/integrations`,
      `${API_PREFIX}/data`
    ]
  });
});

export default router;
