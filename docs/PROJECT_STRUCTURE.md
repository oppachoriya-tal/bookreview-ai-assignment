# Book Review Platform - Project Structure

## 📁 Root Directory Structure

```
BOOK_Review/
├── 📁 BR_Frontend/           # React + TypeScript Frontend Application
├── 📁 BR_Backend/            # Node.js + Express + Prisma Backend API
├── 📁 infrastructure/         # Infrastructure as Code (Terraform + GitHub Actions)
├── 📁 scripts/               # Utility scripts for development and deployment
├── 📁 docs/                  # Project documentation (consolidated)
├── 📁 docker/                # Docker configuration files
├── 📁 monitoring/            # Monitoring and observability configs
├── 📁 .github/               # GitHub workflows and templates
├── 📄 .env.example           # Environment variables template
└── 📄 README.md              # Main project README
```

## 🏗️ Infrastructure Structure

```
infrastructure/
├── 📁 terraform/             # Terraform IaC
│   ├── 📁 modules/           # Reusable Terraform modules
│   │   ├── 📁 vpc/          # VPC and networking
│   │   ├── 📁 security/     # Security groups and IAM
│   │   ├── 📁 database/     # RDS and ElastiCache
│   │   ├── 📁 ecs/          # ECS cluster and services
│   │   ├── 📁 alb/          # Application Load Balancer
│   │   └── 📁 monitoring/   # CloudWatch and monitoring
│   ├── 📄 main.tf           # Main Terraform configuration
│   ├── 📄 variables.tf      # Variable definitions
│   └── 📄 outputs.tf        # Output definitions
├── 📁 .github/               # GitHub Actions workflows
│   └── 📁 workflows/        # CI/CD pipelines
│       ├── 📄 infrastructure-pipeline.yml    # Infrastructure deployment
│       └── 📄 application-deployment.yml     # Application deployment
└── 📁 scripts/               # Infrastructure scripts
```

## 🐳 Docker Configuration Structure

```
docker/
├── 📄 docker-compose.yml     # Development environment
├── 📄 docker-compose.prod.yml # Production environment
└── 📄 DOCKER_SETUP_GUIDE.md  # Docker setup documentation
```

## 📜 Scripts Structure

```
scripts/
├── 📄 start-app.sh           # Application startup and management
├── 📄 troubleshoot.sh        # Troubleshooting utilities
├── 📄 verify-infrastructure.sh # Infrastructure verification
└── 📄 run-backend-tests.sh   # Backend testing automation
```

## 🚀 Application Structure

### Frontend (BR_Frontend/)
```
src/
├── 📁 components/            # Reusable UI components
│   ├── 📁 common/           # Common components (Button, Input, etc.)
│   ├── 📁 layout/           # Layout components (Header, Footer, etc.)
│   ├── 📁 forms/            # Form components
│   └── 📁 ui/               # UI-specific components
├── 📁 pages/                # Page components
├── 📁 services/             # API services and external integrations
├── 📁 stores/               # State management (Zustand)
├── 📁 types/                # TypeScript type definitions
├── 📁 utils/                # Utility functions
├── 📁 config/               # Configuration files
├── 📁 assets/               # Static assets
└── 📁 test/                 # Test setup and utilities
```

### Backend (BR_Backend/)
```
src/
├── 📁 controllers/          # Request handlers
├── 📁 services/             # Business logic
├── 📁 routes/               # API route definitions
├── 📁 middleware/           # Express middleware
├── 📁 schemas/              # Validation schemas
├── 📁 types/                # TypeScript type definitions
├── 📁 utils/                # Utility functions
├── 📁 config/               # Configuration files
└── 📁 test/                 # Test files
```

## 🔧 Development Tools

- **Package Manager**: npm
- **Frontend Framework**: React 18 + TypeScript + Vite
- **Backend Framework**: Node.js + Express + TypeScript
- **Database**: PostgreSQL + Prisma ORM
- **Cache**: Redis
- **Testing**: Jest + Testing Library
- **Linting**: ESLint + Prettier
- **Containerization**: Docker + Docker Compose
- **Infrastructure**: Terraform + AWS
- **CI/CD**: GitHub Actions

## 🚀 Deployment Environments

- **Development**: Local Docker Compose (`docker/docker-compose.yml`)
- **Production**: Production Docker Compose (`docker/docker-compose.prod.yml`)
- **Staging**: AWS ECS + RDS + ElastiCache
- **Production**: AWS ECS + RDS + ElastiCache + CloudFront

## 📚 Key Features

- User authentication and authorization
- Book management and reviews
- Rating and recommendation system
- Search and filtering
- User profiles and social features
- Admin dashboard
- API documentation
- Comprehensive testing
- Monitoring and logging
- Scalable infrastructure

## 🚀 Quick Start Commands

### Start Development Environment
```bash
# From the root directory
./scripts/start-app.sh

# Or navigate to scripts directory
cd scripts
./start-app.sh
```

### Start Production Environment
```bash
# From the root directory
./scripts/start-app.sh prod

# Or navigate to scripts directory
cd scripts
./start-app.sh prod
```

### Docker Commands
```bash
# Development
cd docker
docker-compose up -d

# Production
cd docker
docker-compose -f docker-compose.prod.yml up -d
```

### Infrastructure Verification
```bash
# From the root directory
./scripts/verify-infrastructure.sh

# Or navigate to scripts directory
cd scripts
./verify-infrastructure.sh
```
