# Book Review Platform - Docker Setup Guide

## 🐳 **Consolidated Docker Configuration**

This directory contains the **centralized Docker setup** for the Book Review Platform, eliminating duplicate configurations across subdirectories.

## 📁 **File Structure**

```
docker/
├── docker-compose.yml          # Production configuration
├── docker-compose.dev.yml      # Development configuration  
├── docker-compose.test.yml     # Test configuration
├── README.md                   # This guide
└── DOCKER_SETUP_GUIDE.md      # Detailed setup instructions
```

## 🚀 **Quick Start**

### **Production Environment**
```bash
# Start all services
docker-compose -f docker/docker-compose.yml up -d

# View logs
docker-compose -f docker/docker-compose.yml logs -f

# Stop services
docker-compose -f docker/docker-compose.yml down
```

### **Development Environment**
```bash
# Start development services
docker-compose -f docker/docker-compose.dev.yml up -d

# Start with production base + dev overrides
docker-compose -f docker/docker-compose.yml -f docker/docker-compose.dev.yml up -d
```

### **Test Environment**
```bash
# Run tests in isolated containers
docker-compose -f docker/docker-compose.test.yml up --abort-on-container-exit
```

## 🏗️ **Service Architecture**

### **Core Services**
- **PostgreSQL**: Database (port 5432)
- **Redis**: Cache (port 6379)
- **Backend**: API server (port 8000)
- **Frontend**: React app (port 3000)

### **Infrastructure Services**
- **Nginx**: Reverse proxy (port 80/443)
- **Prometheus**: Monitoring (port 9090)
- **Grafana**: Dashboards (port 3001)

### **Development Tools** (dev only)
- **pgAdmin**: Database management (port 5050)
- **Redis Commander**: Redis management (port 8081)

## 🔧 **Environment Variables**

### **Production**
- `NODE_ENV=production`
- `DATABASE_URL=postgresql://postgres:password@postgres:5432/book_review_db`
- `REDIS_URL=redis://redis:6379`

### **Development**
- `NODE_ENV=development`
- `DATABASE_URL=postgresql://postgres:password@postgres:5432/book_review_dev`
- `VITE_ENABLE_DEBUG=true`

### **Test**
- `NODE_ENV=test`
- `DATABASE_URL=postgresql://postgres:password@postgres-test:5432/book_review_test`
- `CI=true`

## 📊 **Port Mapping**

| Service | Production | Development | Test |
|---------|------------|-------------|------|
| Frontend | 3000 | 5173 | - |
| Backend | 8000 | 8000 | - |
| PostgreSQL | 5432 | 5432 | 5433 |
| Redis | 6379 | 6379 | 6380 |
| Nginx | 80/443 | - | - |
| Prometheus | 9090 | - | - |
| Grafana | 3001 | - | - |
| pgAdmin | - | 5050 | - |
| Redis Commander | - | 8081 | - |

## 🧹 **Cleanup Commands**

```bash
# Remove all containers and volumes
docker-compose -f docker/docker-compose.yml down -v

# Remove all images
docker system prune -a

# Remove specific volumes
docker volume rm book-review-postgres_data book-review-redis_data
```

## 🔍 **Troubleshooting**

### **Port Conflicts**
If ports are already in use, check:
```bash
# Check what's using a port
lsof -i :5432

# Kill process using port
kill -9 <PID>
```

### **Database Connection Issues**
```bash
# Check PostgreSQL logs
docker-compose -f docker/docker-compose.yml logs postgres

# Connect to database
docker exec -it book-review-postgres psql -U postgres -d book_review_db
```

### **Build Issues**
```bash
# Rebuild without cache
docker-compose -f docker/docker-compose.yml build --no-cache

# Check Dockerfile syntax
docker build -t test-image .
```

## 📈 **Monitoring**

### **Prometheus**
- URL: http://localhost:9090
- Configuration: `monitoring/prometheus.yml`
- Metrics endpoints: All services expose `/metrics`

### **Grafana**
- URL: http://localhost:3001
- Default credentials: `admin/admin`
- Dashboards: `monitoring/grafana/dashboards/`

## 🔐 **Security Notes**

- **JWT Secrets**: Change in production
- **Database Passwords**: Use strong passwords in production
- **Port Exposure**: Only expose necessary ports
- **SSL**: Configure SSL certificates for production

## 📚 **Additional Resources**

- [Docker Compose Documentation](https://docs.docker.com/compose/)
- [Prometheus Configuration](https://prometheus.io/docs/prometheus/latest/configuration/)
- [Grafana Setup](https://grafana.com/docs/grafana/latest/setup-grafana/)
- [PostgreSQL Docker](https://hub.docker.com/_/postgres)
- [Redis Docker](https://hub.docker.com/_/redis)
