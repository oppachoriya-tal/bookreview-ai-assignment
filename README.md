# 📚 Book Review Platform

A modern, full-stack book review and recommendation platform built with React, Node.js, and PostgreSQL.

## 🚀 Quick Start

### Prerequisites
- Docker and Docker Compose
- Node.js 18+ (for local development)
- Git

### 1. Clone the Repository
```bash
git clone <repository-url>
cd BOOK_Review
```

### 2. Set Up Environment
```bash
# Copy environment template
cp env.template .env

# Edit .env with your configuration
nano .env
```

### 3. Start the Application
```bash
# Start development environment
./scripts/start-app.sh

# Or start production environment
./scripts/start-app.sh prod
```

### 4. Access the Application
- **Frontend**: http://localhost:5173 (dev) or http://localhost:80 (prod)
- **Backend API**: http://localhost:3000
- **Database**: localhost:5432
- **pgAdmin**: http://localhost:5050
- **Redis Commander**: http://localhost:8081

## 🏗️ Architecture

### Frontend (BR_Frontend/)
- **Framework**: React 18 + TypeScript + Vite
- **Styling**: Tailwind CSS
- **State Management**: Zustand
- **Testing**: Jest + Testing Library
- **Build Tool**: Vite

### Backend (BR_Backend/)
- **Runtime**: Node.js + TypeScript
- **Framework**: Express.js
- **Database**: PostgreSQL + Prisma ORM
- **Cache**: Redis
- **Authentication**: JWT
- **Testing**: Jest + Supertest

### Infrastructure
- **Containerization**: Docker + Docker Compose
- **Infrastructure as Code**: Terraform + AWS
- **CI/CD**: GitHub Actions

## 🐳 Docker Commands

### Development
```bash
# Navigate to docker directory
cd docker

# Start all services
docker-compose up -d

# Start specific services
docker-compose up -d postgres redis backend

# View logs
docker-compose logs -f [service-name]

# Stop services
docker-compose down
```

### Production
```bash
# Navigate to docker directory
cd docker

# Start production environment
docker-compose -f docker-compose.prod.yml up -d

# View production logs
docker-compose -f docker-compose.prod.yml logs -f

# Stop production services
docker-compose -f docker-compose.prod.yml down
```

## 🚀 Application Startup Script

The `scripts/start-app.sh` script provides easy management of the application:

```bash
# Start development environment (default)
./scripts/start-app.sh

# Start production environment
./scripts/start-app.sh prod

# Stop all services
./scripts/start-app.sh stop

# Show service status
./scripts/start-app.sh status

# View logs
./scripts/start-app.sh logs [service-name]

# Clean up Docker resources
./scripts/start-app.sh cleanup

# Show help
./scripts/start-app.sh help
```

## 🗄️ Database Setup

### Initial Setup
The application automatically:
1. Creates the PostgreSQL database
2. Runs Prisma migrations
3. Seeds initial data

### Manual Database Operations
```bash
# Access PostgreSQL
docker exec -it book-review-postgres psql -U postgres -d book_review

# Run migrations manually
docker exec book-review-backend npm run prisma:migrate:deploy

# Seed database manually
docker exec book-review-backend npm run prisma:seed

# Reset database
docker exec book-review-backend npm run prisma:migrate:reset
```

### Seed Data
The platform comes with sample data:
- **Users**: 5 sample users with different roles
- **Categories**: 5 book categories (Fiction, Non-Fiction, Sci-Fi, Mystery, Biography)
- **Books**: 3 classic books with reviews
- **Reviews**: Sample reviews and ratings

## 🔧 Development

### Local Development Setup
```bash
# Backend
cd BR_Backend
npm install
npm run dev

# Frontend
cd BR_Frontend
npm install
npm run dev
```

### Testing
```bash
# Backend tests
cd BR_Backend
npm run test
npm run test:coverage

# Frontend tests
cd BR_Frontend
npm run test
npm run test:coverage
```

### Code Quality
```bash
# Backend
cd BR_Backend
npm run lint
npm run format

# Frontend
cd BR_Frontend
npm run lint
npm run format
```

## 🚀 Deployment

### Infrastructure Deployment
```bash
cd infrastructure/terraform

# Initialize Terraform
terraform init

# Plan deployment
terraform plan

# Apply infrastructure
terraform apply
```

### Application Deployment
The application automatically deploys via GitHub Actions when code is pushed to the main branch.

### Environment Variables
Key environment variables for production:
- `NODE_ENV=production`
- `DATABASE_URL` - Production PostgreSQL connection
- `REDIS_PASSWORD` - Redis authentication
- `JWT_SECRET` - Secure JWT signing key
- `CORS_ORIGIN` - Allowed frontend origins

## 📊 Monitoring & Observability

### Built-in Monitoring
- **Health Checks**: Service health endpoints
- **Logging**: Structured logging with rotation
- **Metrics**: Prometheus metrics collection
- **Dashboard**: Grafana dashboards

### Access Monitoring
- **Prometheus**: http://localhost:9090
- **Grafana**: http://localhost:3001 (admin/admin)

## 🔒 Security Features

- **Authentication**: JWT-based authentication
- **Authorization**: Role-based access control
- **Input Validation**: Comprehensive request validation
- **Rate Limiting**: API rate limiting
- **CORS**: Configurable cross-origin policies
- **HTTPS**: SSL/TLS support in production
- **Security Headers**: Security-focused HTTP headers

## 🧪 Testing Strategy

### Test Coverage
- **Unit Tests**: Individual component testing
- **Integration Tests**: API endpoint testing
- **E2E Tests**: Full user journey testing
- **Performance Tests**: Load and stress testing

### Test Commands
```bash
# Run all tests
npm run test

# Run tests with coverage
npm run test:coverage

# Run tests in watch mode
npm run test:watch

# Run specific test file
npm run test -- --testNamePattern="User API"
```

## 📚 API Documentation

### Authentication Endpoints
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/refresh` - Token refresh
- `POST /api/auth/logout` - User logout

### Book Endpoints
- `GET /api/books` - List books with filtering
- `GET /api/books/:id` - Get book details
- `POST /api/books` - Create new book (admin)
- `PUT /api/books/:id` - Update book (admin)
- `DELETE /api/books/:id` - Delete book (admin)

### Review Endpoints
- `GET /api/books/:id/reviews` - Get book reviews
- `POST /api/books/:id/reviews` - Create review
- `PUT /api/reviews/:id` - Update review
- `DELETE /api/reviews/:id` - Delete review

### User Endpoints
- `GET /api/users/profile` - Get user profile
- `PUT /api/users/profile` - Update profile
- `GET /api/users/:id` - Get public user info

## 🐛 Troubleshooting

### Common Issues

#### Database Connection Failed
```bash
# Check PostgreSQL status
docker exec book-review-postgres pg_isready -U postgres

# Check logs
cd docker
docker-compose logs postgres
```

#### Backend Service Unhealthy
```bash
# Check backend health
curl http://localhost:3000/health

# View backend logs
cd docker
docker-compose logs backend
```

#### Frontend Not Loading
```bash
# Check frontend container
cd docker
docker-compose ps frontend

# View frontend logs
docker-compose logs frontend
```

### Reset Everything
```bash
# Stop all services
./scripts/start-app.sh stop

# Remove all containers and volumes
cd docker
docker-compose down -v

# Clean up Docker resources
cd ..
./scripts/start-app.sh cleanup

# Start fresh
./scripts/start-app.sh
```

## 🤝 Contributing

### Development Workflow
1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Ensure all tests pass
6. Submit a pull request

### Code Standards
- Follow TypeScript best practices
- Use ESLint and Prettier
- Write comprehensive tests
- Document new features
- Follow conventional commit messages

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

### Getting Help
- **Issues**: Create GitHub issues for bugs or feature requests
- **Documentation**: Check the `docs/` directory for detailed guides
- **Discussions**: Use GitHub Discussions for questions

### Useful Commands
```bash
# Show all running services
./scripts/start-app.sh status

# View real-time logs
./scripts/start-app.sh logs

# Check service health
curl http://localhost:3000/health

# Access database
docker exec -it book-review-postgres psql -U postgres -d book_review

# Verify infrastructure
./scripts/verify-infrastructure.sh
```

---

**Happy Reading and Reviewing! 📖✨**
