# 🚀 Book Review Platform - Quick Start Guide

Get the Book Review Platform up and running in minutes with this quick start guide.

## ⚡ Quick Start (5 minutes)

### 1. Prerequisites
```bash
# Ensure Docker is running
docker --version
docker-compose --version
```

### 2. Clone and Setup
```bash
# Clone the repository
git clone <repository-url>
cd BOOK_Review

# Copy environment template
cp env.template .env

# Edit environment variables (optional for development)
nano .env
```

### 3. Start the Application
```bash
# Make startup script executable
chmod +x scripts/start-app.sh

# Start development environment
./scripts/start-app.sh
```

### 4. Access the Application
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:3000
- **Database Admin**: http://localhost:5050 (admin@bookreview.com / admin)
- **Redis Manager**: http://localhost:8081

## 🐳 Docker Commands

### Start Services
```bash
# Navigate to docker directory
cd docker

# Start all services
docker-compose up -d

# Start specific services
docker-compose up -d postgres redis backend

# Start frontend in development mode
docker-compose --profile dev up -d frontend-dev
```

### Manage Services
```bash
# View service status
docker-compose ps

# View logs
docker-compose logs -f [service-name]

# Stop services
docker-compose down

# Restart services
docker-compose restart
```

## 🔧 Development Commands

### Backend Development
```bash
cd BR_Backend

# Install dependencies
npm install

# Start development server
npm run dev

# Run tests
npm run test

# Run linting
npm run lint
```

### Frontend Development
```bash
cd BR_Frontend

# Install dependencies
npm install

# Start development server
npm run dev

# Run tests
npm run test

# Build for production
npm run build
```

## 🗄️ Database Operations

### Access Database
```bash
# Connect to PostgreSQL
docker exec -it book-review-postgres psql -U postgres -d book_review

# Run migrations
docker exec book-review-backend npm run prisma:migrate:deploy

# Seed database
docker exec book-review-backend npm run prisma:seed

# Reset database
docker exec book-review-backend npm run prisma:migrate:reset
```

### Database Management
```bash
# Access pgAdmin
# URL: http://localhost:5050
# Email: admin@bookreview.com
# Password: admin

# Access Redis Commander
# URL: http://localhost:8081
```

## 🚀 Production Deployment

### 1. Prepare Production Environment
```bash
# Copy production environment template
cp env.template .env.production

# Edit production variables
nano .env.production
```

### 2. Deploy Infrastructure
```bash
cd infrastructure/terraform

# Initialize Terraform
terraform init

# Plan deployment
terraform plan -var="environment=prod"

# Apply infrastructure
terraform apply -var="environment=prod"
```

### 3. Deploy Application
```bash
# Build and push images
cd ../..
./scripts/start-app.sh prod
```

## 📊 Monitoring

### Access Monitoring Tools
- **Prometheus**: http://localhost:9090
- **Grafana**: http://localhost:3001 (admin/admin)

### Health Checks
```bash
# Backend health
curl http://localhost:3000/health

# Frontend health
curl http://localhost:80

# Database health
docker exec book-review-postgres pg_isready -U postgres
```

## 🐛 Troubleshooting

### Common Issues

#### Services Not Starting
```bash
# Check Docker status
docker info

# Check service logs
cd docker
docker-compose logs [service-name]

# Check service status
docker-compose ps
```

#### Database Connection Issues
```bash
# Check PostgreSQL status
docker exec book-review-postgres pg_isready -U postgres

# Check database logs
cd docker
docker-compose logs postgres
```

#### Port Conflicts
```bash
# Check port usage
lsof -i :3000
lsof -i :5173
lsof -i :5432

# Stop conflicting services
sudo lsof -ti:3000 | xargs kill -9
```

### Reset Everything
```bash
# Stop all services
./scripts/start-app.sh stop

# Remove containers and volumes
cd docker
docker-compose down -v

# Clean up Docker resources
cd ..
./scripts/start-app.sh cleanup

# Start fresh
./scripts/start-app.sh
```

## 📚 Useful Commands

### Application Management
```bash
# Show all available commands
./scripts/start-app.sh help

# Check service status
./scripts/start-app.sh status

# View real-time logs
./scripts/start-app.sh logs

# Clean up resources
./scripts/start-app.sh cleanup
```

### Infrastructure Verification
```bash
# Verify infrastructure setup
./scripts/verify-infrastructure.sh

# Check Docker setup
docker version
docker-compose version

# Check Terraform (if installed)
terraform version
```

### Development Tools
```bash
# Install dependencies
npm install

# Run development servers
npm run dev

# Run tests
npm run test

# Run linting
npm run lint

# Build applications
npm run build
```

## 🔗 Quick Links

- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:3000
- **API Documentation**: http://localhost:3000/api/docs
- **Database Admin**: http://localhost:5050
- **Redis Manager**: http://localhost:8081
- **Monitoring**: http://localhost:9090 (Prometheus), http://localhost:3001 (Grafana)

## 📖 Next Steps

1. **Explore the Application**: Visit the frontend and test the features
2. **Review the API**: Check the backend API endpoints
3. **Customize Configuration**: Modify environment variables as needed
4. **Add Your Data**: Use the seed data as a starting point
5. **Deploy to Production**: Follow the production deployment guide

## 🆘 Need Help?

- **Documentation**: Check the `docs/` directory
- **Issues**: Create GitHub issues for bugs or feature requests
- **Discussions**: Use GitHub Discussions for questions
- **Troubleshooting**: Run `./scripts/start-app.sh help` for command options

---

**Happy Developing! 🎯✨**
