# Complete Postman Collection Endpoints - Epic 1 to Epic 11

## Overview
This document lists ALL endpoints that should be included in the comprehensive Postman collection for the Book Review Platform, covering Epic 1 through Epic 11.

## 📊 Total Endpoints: 120+

## 🏗️ Collection Structure

### 1. System & Health Checks (7 endpoints)
- `GET /` - API root information
- `GET /health` - Basic health check
- `GET /health/detailed` - Detailed health check
- `GET /health/ready` - Readiness probe
- `GET /health/live` - Liveness probe
- `GET /metrics` - Prometheus metrics
- `GET /docs` - API documentation

### 2. Epic 1-5: Core Business Services (40+ endpoints)

#### 2.1 Authentication & User Management (12 endpoints)
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/refresh` - Refresh token
- `POST /api/auth/logout` - User logout
- `GET /api/auth/me` - Get current user info
- `GET /api/auth/profile` - Get current user profile
- `PUT /api/auth/profile` - Update user profile
- `PUT /api/auth/change-password` - Change password
- `DELETE /api/auth/profile` - Delete user account
- `GET /api/auth/verify-email/:token` - Verify email
- `POST /api/auth/forgot-password` - Forgot password
- `POST /api/auth/reset-password/:token` - Reset password

#### 2.2 User Management (2 endpoints)
- `GET /api/users` - Get all users (Admin only)
- `GET /api/users/:id` - Get user by ID (Public)

#### 2.3 Book Management (14 endpoints)
- `POST /api/books` - Create book (Admin/Moderator)
- `GET /api/books` - Get all books with filtering
- `GET /api/books/search` - Search books
- `GET /api/books/top-rated` - Get top rated books
- `GET /api/books/recent` - Get recently added books
- `GET /api/books/genres` - Get all genres
- `GET /api/books/languages` - Get all languages
- `GET /api/books/formats` - Get all formats
- `GET /api/books/genre/:genre` - Get books by genre
- `GET /api/books/author/:author` - Get books by author
- `GET /api/books/:id` - Get book by ID
- `GET /api/books/:id/stats` - Get book statistics
- `PUT /api/books/:id` - Update book (Admin/Moderator)
- `DELETE /api/books/:id` - Delete book (Admin/Moderator)

#### 2.4 Review Management (14 endpoints)
- `POST /api/books/:bookId/reviews` - Create review
- `GET /api/reviews` - Get all reviews with filtering
- `GET /api/reviews/:id` - Get review by ID
- `GET /api/books/:bookId/reviews` - Get book reviews
- `GET /api/users/:userId/reviews` - Get user reviews
- `GET /api/books/:bookId/reviews/stats` - Get book review stats
- `GET /api/users/:userId/reviews/stats` - Get user review stats
- `GET /api/books/:bookId/reviews/helpful` - Get helpful reviews
- `PUT /api/reviews/:id` - Update review (Owner)
- `DELETE /api/reviews/:id` - Delete review (Owner/Admin)
- `POST /api/reviews/:id/like` - Like review
- `DELETE /api/reviews/:id/like` - Unlike review
- `GET /api/reviews/trending` - Get trending reviews
- `GET /api/reviews/featured` - Get featured reviews

#### 2.5 Comment Management (13 endpoints)
- `POST /api/reviews/:reviewId/comments` - Create comment
- `POST /api/comments/:commentId/replies` - Create reply
- `GET /api/comments` - Get all comments with filtering
- `GET /api/comments/:id` - Get comment by ID
- `GET /api/reviews/:reviewId/comments` - Get review comments
- `GET /api/users/:userId/comments` - Get user comments
- `GET /api/comments/:id/replies` - Get comment replies
- `GET /api/comments/:id/thread` - Get comment thread
- `GET /api/comments/recent` - Get recent comments
- `GET /api/comments/search` - Search comments
- `PUT /api/comments/:id` - Update comment (Owner)
- `DELETE /api/comments/:id` - Delete comment (Owner/Admin)
- `GET /api/comments/stats` - Get comment statistics

#### 2.6 Favorite Management (7 endpoints)
- `POST /api/favorites` - Add book to favorites
- `DELETE /api/favorites/:bookId` - Remove from favorites
- `PUT /api/favorites/:bookId` - Update favorite
- `GET /api/favorites/:id` - Get favorite by ID
- `GET /api/users/:userId/favorites` - Get user favorites
- `GET /api/favorites/search` - Search favorites
- `GET /api/favorites/stats` - Get favorite statistics

#### 2.7 Search & Discovery (9 endpoints)
- `GET /api/search` - Search across all content
- `GET /api/search/books` - Search books
- `GET /api/search/reviews` - Search reviews
- `GET /api/search/users` - Search users
- `GET /api/search/suggestions` - Get autocomplete suggestions
- `GET /api/search/popular` - Get popular search terms
- `GET /api/search/trending` - Get trending searches
- `GET /api/search/analytics` - Get search analytics (Admin)
- `GET /api/search/export` - Export search data (Admin)

### 3. Epic 6: Security & Compliance (15+ endpoints)

#### 3.1 Advanced Security (7 endpoints)
- `GET /api/security/threats` - Get security threats
- `POST /api/security/threats` - Report security threat
- `GET /api/security/ip-blacklist` - Get IP blacklist
- `POST /api/security/ip-blacklist` - Add IP to blacklist
- `DELETE /api/security/ip-blacklist/:ip` - Remove IP from blacklist
- `GET /api/security/risk-scores` - Get user risk scores
- `GET /api/security/events` - Get security events

#### 3.2 Compliance Management (5 endpoints)
- `GET /api/compliance/frameworks` - Get compliance frameworks
- `GET /api/compliance/requirements` - Get compliance requirements
- `GET /api/compliance/assessments` - Get compliance assessments
- `POST /api/compliance/assessments` - Create compliance assessment
- `GET /api/compliance/reports` - Get compliance reports

#### 3.3 Audit Logging (3 endpoints)
- `GET /api/audit/logs` - Get audit logs
- `GET /api/audit/events` - Get audit events
- `GET /api/audit/users/:userId` - Get user audit trail

#### 3.4 Data Encryption (3 endpoints)
- `GET /api/encryption/keys` - Get encryption keys
- `POST /api/encryption/keys` - Generate new key
- `GET /api/encryption/status` - Get encryption status

### 4. Epic 7: Production Deployment & DevOps (10+ endpoints)

#### 4.1 CI/CD Management (4 endpoints)
- `GET /api/cicd/pipelines` - Get CI/CD pipelines
- `POST /api/cicd/pipelines` - Trigger pipeline
- `GET /api/cicd/deployments` - Get deployments
- `GET /api/cicd/environments` - Get environments

#### 4.2 Container Orchestration (3 endpoints)
- `GET /api/orchestration/clusters` - Get Kubernetes clusters
- `GET /api/orchestration/pods` - Get pod status
- `GET /api/orchestration/services` - Get service status

#### 4.3 Production Monitoring (3 endpoints)
- `GET /api/monitoring/metrics` - Get system metrics
- `GET /api/monitoring/alerts` - Get active alerts
- `GET /api/monitoring/health` - Get service health

#### 4.4 Infrastructure as Code (2 endpoints)
- `GET /api/infrastructure/stacks` - Get infrastructure stacks
- `GET /api/infrastructure/resources` - Get resource status

### 5. Epic 8: Advanced Features & Enterprise (20+ endpoints)

#### 5.1 Microservices (4 endpoints)
- `GET /api/microservices` - Get all microservices
- `GET /api/microservices/:id` - Get service details
- `GET /api/microservices/:id/health` - Get service health
- `GET /api/microservices/:id/metrics` - Get service metrics

#### 5.2 Event-Driven Architecture (4 endpoints)
- `GET /api/events/streams` - Get event streams
- `GET /api/events/topics` - Get event topics
- `POST /api/events/publish` - Publish event
- `GET /api/events/consumers` - Get event consumers

#### 5.3 API Gateway (3 endpoints)
- `GET /api/gateway/routes` - Get API routes
- `GET /api/gateway/policies` - Get gateway policies
- `GET /api/gateway/analytics` - Get gateway analytics

#### 5.4 Advanced Caching (3 endpoints)
- `GET /api/cache/status` - Get cache status
- `POST /api/cache/invalidate` - Invalidate cache
- `GET /api/cache/analytics` - Get cache analytics

#### 5.5 Real-Time Features (3 endpoints)
- `GET /api/realtime/channels` - Get real-time channels
- `GET /api/realtime/sessions` - Get active sessions
- `POST /api/realtime/broadcast` - Broadcast message

#### 5.6 Advanced Search (3 endpoints)
- `POST /api/advanced-search/semantic` - Semantic search
- `POST /api/advanced-search/vector` - Vector search
- `GET /api/advanced-search/recommendations` - Get recommendations

### 6. Epic 9: Advanced AI & Machine Learning (15+ endpoints)

#### 6.1 Advanced AI Service (7 endpoints)
- `GET /api/ai/models` - Get AI models
- `GET /api/ai/models/:id` - Get model details
- `POST /api/ai/models` - Create AI model
- `PUT /api/ai/models/:id` - Update AI model
- `DELETE /api/ai/models/:id` - Delete AI model
- `POST /api/ai/models/:id/train` - Train model
- `POST /api/ai/models/:id/predict` - Make prediction

#### 6.2 Machine Learning (4 endpoints)
- `GET /api/ml/pipelines` - Get ML pipelines
- `GET /api/ml/datasets` - Get ML datasets
- `GET /api/ml/experiments` - Get ML experiments
- `POST /api/ml/experiments` - Create experiment

#### 6.3 Natural Language Processing (4 endpoints)
- `POST /api/nlp/analyze` - Analyze text
- `POST /api/nlp/sentiment` - Sentiment analysis
- `POST /api/nlp/entities` - Entity recognition
- `POST /api/nlp/summarize` - Text summarization

#### 6.4 Computer Vision (4 endpoints)
- `POST /api/vision/analyze` - Analyze image
- `POST /api/vision/objects` - Object detection
- `POST /api/vision/faces` - Face recognition
- `POST /api/vision/ocr` - Text recognition

#### 6.5 Predictive Analytics (3 endpoints)
- `POST /api/predictive/forecast` - Generate forecast
- `POST /api/predictive/anomaly` - Detect anomalies
- `GET /api/predictive/models` - Get predictive models

#### 6.6 AI Ethics & Governance (3 endpoints)
- `GET /api/ai-ethics/frameworks` - Get ethics frameworks
- `POST /api/ai-ethics/bias-detection` - Detect bias
- `GET /api/ai-ethics/fairness` - Monitor fairness

### 7. Epic 10: Advanced Integration & API Ecosystem (25+ endpoints)

#### 7.1 Third-Party Integration Services (4 endpoints)
- `GET /api/integrations/services` - Get all third-party services
- `GET /api/integrations/services/:id` - Get specific service
- `GET /api/integrations` - Get all integrations
- `GET /api/integrations/:id` - Get specific integration

#### 7.2 API Marketplace (4 endpoints)
- `GET /api/integrations/marketplace/products` - Get all API products
- `GET /api/integrations/marketplace/products/:id` - Get specific product
- `GET /api/integrations/marketplace/subscriptions` - Get user subscriptions
- `GET /api/integrations/marketplace/portal` - Get developer portal info

#### 7.3 Data Synchronization (3 endpoints)
- `GET /api/integrations/sync/jobs` - Get all sync jobs
- `GET /api/integrations/sync/jobs/:id` - Get specific sync job
- `GET /api/integrations/sync/sources` - Get all data sources

#### 7.4 Webhooks (2 endpoints)
- `POST /api/integrations/webhooks/goodreads` - Goodreads webhook
- `POST /api/integrations/webhooks/stripe` - Stripe webhook

#### 7.5 Integration Health (1 endpoint)
- `GET /api/integrations/health` - Check integration services health

### 8. Epic 11: Advanced Data Management & Analytics (30+ endpoints)

#### 8.1 Data Warehouse (6 endpoints)
- `GET /api/data/warehouse` - Get all data warehouses
- `GET /api/data/warehouse/:id` - Get specific warehouse
- `GET /api/data/warehouse/:id/schema` - Get warehouse schema
- `GET /api/data/warehouse/:id/performance` - Get performance metrics
- `GET /api/data/warehouse/etl/processes` - Get all ETL processes
- `GET /api/data/warehouse/etl/processes/:id` - Get specific ETL process

#### 8.2 Business Intelligence (7 endpoints)
- `GET /api/data/bi/dashboards` - Get all dashboards
- `GET /api/data/bi/dashboards/:id` - Get specific dashboard
- `GET /api/data/bi/dashboards/:id/widgets` - Get dashboard widgets
- `GET /api/data/bi/reports` - Get all reports
- `GET /api/data/bi/reports/:id` - Get specific report
- `GET /api/data/bi/kpis` - Get all KPIs
- `GET /api/data/bi/kpis/:id` - Get specific KPI

#### 8.3 Data Governance (7 endpoints)
- `GET /api/data/governance/catalog` - Get all data catalogs
- `GET /api/data/governance/catalog/:id` - Get specific catalog
- `GET /api/data/governance/catalog/:id/schema` - Get catalog schema
- `GET /api/data/governance/catalog/:id/lineage` - Get data lineage
- `GET /api/data/governance/catalog/:id/quality` - Get data quality
- `GET /api/data/governance/policies` - Get all governance policies
- `GET /api/data/governance/policies/:id` - Get specific policy

#### 8.4 Analytics & Queries (2 endpoints)
- `POST /api/data/analytics/query` - Execute analytics query
- `GET /api/data/analytics/metrics` - Get analytics metrics

#### 8.5 Data Management Health (1 endpoint)
- `GET /api/data/health` - Check data management services health

## 🔐 Authentication & Authorization

### Public Endpoints (No Authentication Required)
- Health checks
- Book browsing and search
- Public user profiles
- Public reviews and comments
- API marketplace products
- Developer portal information

### Authenticated Endpoints (JWT Token Required)
- User profile management
- Creating/updating reviews and comments
- Managing favorites
- User-specific data access

### Role-Protected Endpoints
- **Admin Role**: Full system access
- **Moderator Role**: Content moderation
- **Developer Role**: Integration services
- **Data Engineer Role**: Data management
- **Analyst Role**: Business intelligence
- **Data Steward Role**: Data governance

## 📊 Postman Collection Variables

### Environment Variables
```json
{
  "baseUrl": "http://localhost:3000",
  "authToken": "",
  "adminToken": "",
  "userId": "",
  "bookId": "",
  "reviewId": "",
  "commentId": "",
  "favoriteId": ""
}
```

### Collection Variables
- `{{baseUrl}}` - Base URL for the API
- `{{authToken}}` - JWT token for authenticated user
- `{{adminToken}}` - JWT token for admin user
- `{{userId}}` - User ID for testing
- `{{bookId}}` - Book ID for testing
- `{{reviewId}}` - Review ID for testing
- `{{commentId}}` - Comment ID for testing
- `{{favoriteId}}` - Favorite ID for testing

## 🚀 Collection Organization

### Folder Structure
1. **System & Health Checks** - Basic system endpoints
2. **Epic 1-5: Core Business Services** - Core application features
3. **Epic 6: Security & Compliance** - Security and compliance features
4. **Epic 7: Production Deployment & DevOps** - DevOps and monitoring
5. **Epic 8: Advanced Features & Enterprise** - Enterprise features
6. **Epic 9: Advanced AI & Machine Learning** - AI/ML capabilities
7. **Epic 10: Advanced Integration & API Ecosystem** - Integrations and marketplace
8. **Epic 11: Advanced Data Management & Analytics** - Data management and BI

### Request Organization
- **GET requests** for data retrieval
- **POST requests** for data creation
- **PUT requests** for data updates
- **DELETE requests** for data deletion
- **Proper authentication** headers where required
- **Example request bodies** for POST/PUT requests
- **Query parameters** for filtering and pagination
- **Path parameters** for resource identification

## 📚 Usage Instructions

### 1. Import Collection
- Import the Postman collection file
- Set up environment variables
- Configure base URL for your environment

### 2. Authentication Setup
- Use the login endpoint to get JWT token
- Set the `authToken` variable
- Use admin login for admin-only endpoints

### 3. Testing Workflow
- Start with health checks
- Test authentication endpoints
- Test core business services
- Test advanced features based on your needs

### 4. Environment Switching
- Create different environments for dev/staging/prod
- Update base URL and tokens accordingly
- Use environment-specific variables

## 🎯 Success Metrics

### Collection Coverage
- **Total Endpoints**: 120+ API endpoints
- **Epic Coverage**: All 11 epics included
- **Authentication**: Proper auth setup for all protected endpoints
- **Examples**: Request bodies and query parameters for all endpoints

### Testing Capabilities
- **Functional Testing**: Test all API functionality
- **Authentication Testing**: Test role-based access control
- **Error Handling**: Test various error scenarios
- **Performance Testing**: Monitor response times

This comprehensive Postman collection provides complete coverage of the Book Review Platform API, enabling developers and testers to thoroughly test all functionality from basic user operations to advanced enterprise features.
