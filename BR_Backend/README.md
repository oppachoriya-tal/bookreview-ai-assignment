# Book Review Platform - Backend API

A robust, scalable backend API for the Book Review Platform built with Node.js, TypeScript, Express.js, and modern software engineering practices.

## 🚀 Features

- **Authentication & Authorization**: JWT-based authentication with role-based access control
- **Database Management**: PostgreSQL with Prisma ORM for type-safe database operations
- **Caching**: Redis integration for session management and caching
- **API Documentation**: Swagger/OpenAPI documentation
- **Health Monitoring**: Comprehensive health checks and metrics
- **Security**: Helmet, CORS, rate limiting, and input validation
- **Logging**: Winston-based logging with multiple transports
- **Testing**: Jest testing framework with comprehensive test coverage
- **Docker Support**: Containerized deployment with Docker and Docker Compose
- **AI Integration**: OpenAI API integration for intelligent book recommendations
- **Advanced AI & ML**: Machine learning pipelines, NLP, computer vision, and predictive analytics
- **Security & Compliance**: Advanced security, compliance management, audit logging, and data encryption
- **DevOps & Production**: CI/CD pipelines, container orchestration, monitoring, and infrastructure as code
- **Enterprise Features**: Microservices, event-driven architecture, API gateway, and real-time capabilities
- **Integration & API Ecosystem**: Third-party integrations, API marketplace, and data synchronization
- **Data Management & Analytics**: Data warehousing, business intelligence, and data governance

## 🏗️ Architecture

```
src/
├── config/          # Configuration management
├── middleware/      # Express middleware
├── routes/          # API route definitions
├── services/        # Business logic
├── types/           # TypeScript type definitions
├── utils/           # Utility functions
└── __tests__/       # Test files
```

## 🎯 Services Overview

### Core Business Services
- **User Service**: User management, authentication, and profiles
- **Book Service**: Book catalog, metadata, and information
- **Review Service**: Book reviews, ratings, and comments
- **Comment Service**: Nested comments and discussions
- **Favorite Service**: User favorites and bookmarks
- **Analytics Service**: User behavior and platform analytics
- **Recommendation Service**: AI-powered book recommendations
- **Notification Service**: Multi-channel notifications
- **Search Service**: Advanced search and filtering
- **File Upload Service**: File management and processing

### Advanced AI & Machine Learning (Epic 9)
- **Advanced AI Service**: AI model management, training, and workflows
- **Machine Learning Service**: ML pipelines, models, datasets, and experiments
- **NLP Service**: Natural language processing and text analysis
- **Computer Vision Service**: Image analysis and object detection
- **Predictive Analytics Service**: Forecasting and trend analysis
- **AI Ethics & Governance Service**: Bias detection and fairness monitoring

### Security & Compliance (Epic 6)
- **Advanced Security Service**: Threat detection, IP blocking, and risk scoring
- **Compliance Management Service**: GDPR, SOC2, ISO27001 compliance
- **Audit Logging Service**: Comprehensive audit trails and monitoring
- **Data Encryption Service**: Encryption, key management, and compliance

### Production Deployment & DevOps (Epic 7)
- **CI/CD Service**: Automated build, test, and deployment pipelines
- **Container Orchestration Service**: Kubernetes cluster management
- **Production Monitoring Service**: System and application monitoring
- **Infrastructure as Code Service**: Terraform and cloud infrastructure

### Advanced Features & Enterprise (Epic 8)
- **Microservices Service**: Service decomposition and communication
- **Event-Driven Service**: Event streaming and asynchronous processing
- **API Gateway Service**: Centralized API management and routing
- **Advanced Caching Service**: Multi-layer caching and CDN integration
- **Real-Time Service**: WebSocket management and collaborative features
- **Advanced Search Service**: AI-powered search and recommendations

### Integration & API Ecosystem (Epic 10)
- **Third-Party Integration Service**: External API integrations and webhooks
- **API Marketplace Service**: API monetization and developer portal
- **Data Synchronization Service**: Multi-system data synchronization

### Data Management & Analytics (Epic 11)
- **Data Warehouse Service**: Enterprise data warehousing and ETL
- **Business Intelligence Service**: Dashboards, reports, and KPIs
- **Data Governance Service**: Data quality, lineage, and governance

## 🛠️ Tech Stack

- **Runtime**: Node.js 18+
- **Language**: TypeScript 5.3+
- **Framework**: Express.js 4.18+
- **Database**: PostgreSQL 15+
- **ORM**: Prisma 5.7+
- **Cache**: Redis 7+
- **Authentication**: JWT
- **Validation**: Joi
- **Logging**: Winston
- **Testing**: Jest
- **Containerization**: Docker & Docker Compose
- **AI & ML**: OpenAI GPT-4, Claude 3, TensorFlow, scikit-learn
- **Security**: Advanced threat detection, encryption, compliance frameworks
- **DevOps**: CI/CD pipelines, Kubernetes, monitoring, infrastructure as code
- **Enterprise**: Microservices, event streaming, API gateway, real-time features

## 📋 Prerequisites

- Node.js 18+ and npm 8+
- PostgreSQL 15+
- Redis 7+
- Docker & Docker Compose (optional)

## 🚀 Quick Start

### 1. Clone and Install

```bash
git clone <repository-url>
cd BR_Backend
npm install
```

### 2. Environment Setup

Copy the environment template and configure:

```bash
cp env.development .env
# Edit .env with your configuration
```

### 3. Database Setup

```bash
# Generate Prisma client
npm run db:generate

# Run database migrations
npm run db:migrate

# Seed the database
npm run db:seed
```

### 4. Start Development Server

```bash
npm run dev
```

The API will be available at `http://localhost:3000`

## 🐳 Docker Setup

### Using Docker Compose (Recommended)

```bash
# Start all services
npm run docker:compose

# View logs
npm run docker:compose:logs

# Stop services
npm run docker:compose:down
```

### Manual Docker Build

```bash
# Build image
npm run docker:build

# Run container
npm run docker:run
```

## 🧪 Testing

### Run All Tests

```bash
npm test
```

### Run Specific Test Categories

```bash
# Unit tests
npm run test:unit

# Integration tests
npm run test:integration

# Middleware tests
npm run test:middleware

# Service tests
npm run test:services

# Route tests
npm run test:routes
```

### Test Coverage

```bash
npm run test:coverage
```

### Watch Mode

```bash
npm run test:watch
```

## 📚 API Documentation

### Health Checks

- `GET /health` - Basic health status
- `GET /health/detailed` - Detailed health with service status
- `GET /health/ready` - Kubernetes readiness probe
- `GET /health/live` - Kubernetes liveness probe
- `GET /metrics` - System metrics

### Authentication

- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/refresh` - Refresh token
- `POST /api/auth/logout` - User logout
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/profile` - Update user profile
- `PUT /api/auth/change-password` - Change password

### Books

- `GET /api/books` - Get all books (paginated)
- `GET /api/books/:id` - Get book by ID
- `POST /api/books` - Create new book (Admin)
- `PUT /api/books/:id` - Update book (Admin)
- `DELETE /api/books/:id` - Delete book (Admin)
- `POST /api/books/search` - Search books
- `GET /api/books/category/:category` - Get books by category
- `GET /api/books/author/:author` - Get books by author

### Reviews

- `GET /api/reviews` - Get all reviews (paginated)
- `GET /api/reviews/:id` - Get review by ID
- `POST /api/reviews` - Create new review
- `PUT /api/reviews/:id` - Update review
- `DELETE /api/reviews/:id` - Delete review
- `GET /api/reviews/book/:bookId` - Get reviews by book
- `GET /api/reviews/user/:userId` - Get reviews by user
- `POST /api/reviews/search` - Search reviews
- `POST /api/reviews/:id/helpful` - Mark review as helpful
- `DELETE /api/reviews/:id/helpful` - Remove helpful mark

### Comments

- `GET /api/reviews/:reviewId/comments` - Get comments by review
- `POST /api/reviews/:reviewId/comments` - Create comment
- `PUT /api/comments/:id` - Update comment
- `DELETE /api/comments/:id` - Delete comment

### Favorites

- `GET /api/favorites` - Get user favorites
- `POST /api/favorites/:bookId` - Add book to favorites
- `DELETE /api/favorites/:bookId` - Remove book from favorites
- `GET /api/favorites/:bookId/check` - Check if book is favorite

### AI Recommendations

- `POST /api/ai/recommendations` - Get personalized recommendations
- `POST /api/ai/similar` - Get similar books

### Analytics

- `GET /api/analytics/user/:userId/stats` - User reading statistics
- `GET /api/analytics/books/popular` - Popular books
- `GET /api/analytics/books/top-rated` - Top rated books

### File Uploads

- `POST /api/upload/book-cover` - Upload book cover
- `POST /api/upload/avatar` - Upload user avatar

## 🔧 Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `NODE_ENV` | Environment (development/production/test) | `development` |
| `PORT` | Server port | `3000` |
| `HOST` | Server host | `localhost` |
| `DATABASE_URL` | PostgreSQL connection string | Required |
| `REDIS_HOST` | Redis host | `localhost` |
| `REDIS_PORT` | Redis port | `6379` |
| `JWT_SECRET` | JWT signing secret | Required |
| `OPENAI_API_KEY` | OpenAI API key | Optional |
| `AWS_ACCESS_KEY_ID` | AWS access key | Optional |
| `AWS_SECRET_ACCESS_KEY` | AWS secret key | Optional |

### Feature Flags

| Flag | Description | Default |
|------|-------------|---------|
| `ENABLE_AI_RECOMMENDATIONS` | Enable AI-powered recommendations | `true` |
| `ENABLE_FILE_UPLOADS` | Enable file upload functionality | `false` |
| `ENABLE_ANALYTICS` | Enable analytics endpoints | `true` |
| `ENABLE_NOTIFICATIONS` | Enable notification system | `true` |

## 🧪 Testing Strategy

### Test Structure

- **Unit Tests**: Test individual functions and modules
- **Integration Tests**: Test API endpoints and database interactions
- **Middleware Tests**: Test custom middleware functions
- **Service Tests**: Test business logic services
- **Route Tests**: Test API route handlers

### Test Coverage

- **Target**: 70% minimum coverage
- **Reports**: HTML, LCOV, and console output
- **Setup**: Comprehensive test environment with mocks

### Running Tests

```bash
# All tests
npm test

# Specific test files
npm test -- --testPathPattern=auth

# Coverage report
npm run test:coverage

# Watch mode
npm run test:watch
```

## 🚀 Deployment

### Production Build

```bash
npm run build
npm start
```

### Docker Production

```bash
# Build production image
docker build -t book-review-backend:prod .

# Run with environment variables
docker run -d \
  -p 3000:3000 \
  -e NODE_ENV=production \
  -e DATABASE_URL=your-db-url \
  book-review-backend:prod
```

### Environment-Specific Configs

- `env.development` - Development environment
- `env.production` - Production environment
- `env.test` - Test environment

## 📊 Monitoring & Health Checks

### Health Endpoints

- **Basic Health**: `/health` - Quick status check
- **Detailed Health**: `/health/detailed` - Service status with response times
- **Readiness**: `/health/ready` - Kubernetes readiness probe
- **Liveness**: `/health/live` - Kubernetes liveness probe
- **Metrics**: `/metrics` - System and process metrics

### Logging

- **Console**: Development-friendly colored output
- **File**: Production logging to files
- **Levels**: Error, Warn, Info, HTTP, Debug
- **Format**: Structured JSON logging

## 🔒 Security Features

- **Authentication**: JWT-based token authentication
- **Authorization**: Role-based access control (RBAC)
- **Input Validation**: Joi schema validation
- **Rate Limiting**: Configurable rate limiting per IP
- **Security Headers**: Helmet for security headers
- **CORS**: Configurable cross-origin resource sharing
- **Request Sanitization**: Input sanitization and validation

## 📈 Performance Features

- **Caching**: Redis-based caching for frequently accessed data
- **Compression**: Gzip compression for responses
- **Database Optimization**: Prisma query optimization
- **Connection Pooling**: Database connection management
- **Async Operations**: Non-blocking I/O operations

## 🛠️ Development Tools

### Code Quality

```bash
# Linting
npm run lint

# Formatting
npm run format

# Type checking
npm run type-check
```

### Database Tools

```bash
# Prisma Studio
npm run db:studio

# Database migrations
npm run db:migrate

# Reset database
npm run db:reset
```

### Docker Tools

```bash
# Start services
npm run docker:compose

# View logs
npm run docker:compose:logs

# Restart services
npm run docker:compose:restart
```

## 📝 API Testing

### Postman Collection

Import the `Book_Review_API.postman_collection.json` file into Postman for comprehensive API testing.

### Environment Variables

Set up Postman environment variables:
- `baseUrl`: API base URL
- `authToken`: JWT authentication token
- `userId`: Current user ID
- `bookId`: Test book ID
- `reviewId`: Test review ID

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Ensure all tests pass
6. Submit a pull request

### Development Guidelines

- Follow TypeScript best practices
- Write comprehensive tests
- Use meaningful commit messages
- Follow the established code style
- Update documentation as needed

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

For support and questions:
- Create an issue in the repository
- Check the documentation
- Review the test examples
- Consult the API documentation

## 🔄 Changelog

### Version 1.0.0
- Initial release
- Complete authentication system
- Book and review management
- AI-powered recommendations
- Comprehensive testing suite
- Docker support
- Health monitoring
- Security features

---

**Happy Coding! 📚✨**
