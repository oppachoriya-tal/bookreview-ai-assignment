# BookReview Frontend - Deployment Guide

## 🚀 **DEPLOYMENT OVERVIEW**

This guide provides comprehensive instructions for deploying the BookReview Frontend application to various environments, from local development to production deployment.

## 📋 **PREREQUISITES**

### **Required Software**
- **Docker**: Version 20.10+ with Docker Compose
- **Node.js**: Version 18+ (for local development)
- **npm**: Version 8+ (for local development)
- **Git**: For version control

### **Required Services**
- **PostgreSQL**: Database server
- **Redis**: Caching server
- **Backend API**: BookReview backend service

## 🏠 **LOCAL DEVELOPMENT SETUP**

### **Option 1: Docker Development (Recommended)**

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd BOOK_Review/BR_Frontend
   ```

2. **Start development environment**
   ```bash
   docker-compose -f docker-compose.dev.yml up -d
   ```

3. **Access the application**
   - Frontend: http://localhost:3001
   - Backend: http://localhost:3000
   - pgAdmin: http://localhost:5050 (admin@bookreview.com / admin)

### **Option 2: Local Development**

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Set environment variables**
   ```bash
   cp env.example .env.local
   # Edit .env.local with your configuration
   ```

3. **Start development server**
   ```bash
   npm run dev
   ```

4. **Access the application**
   - Frontend: http://localhost:3001
   - Backend: http://localhost:3000

## 🐳 **DOCKER DEPLOYMENT**

### **Production Deployment**

1. **Build and start production services**
   ```bash
   docker-compose up -d
   ```

2. **Access the application**
   - Frontend: http://localhost:80
   - Backend: http://localhost:3000

### **Custom Configuration**

1. **Environment Variables**
   ```bash
   # Copy and edit environment file
   cp env.example .env
   ```

2. **Update docker-compose.yml**
   ```yaml
   environment:
     - NODE_ENV=production
     - DATABASE_URL=your-database-url
     - JWT_SECRET=your-jwt-secret
     - OPENAI_API_KEY=your-openai-key
   ```

3. **Rebuild and restart**
   ```bash
   docker-compose down
   docker-compose up -d --build
   ```

## ☁️ **CLOUD DEPLOYMENT**

### **AWS Deployment**

#### **ECS (Elastic Container Service)**

1. **Create ECR repository**
   ```bash
   aws ecr create-repository --repository-name bookreview-frontend
   ```

2. **Build and push image**
   ```bash
   aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin <account-id>.dkr.ecr.us-east-1.amazonaws.com
   docker build -t bookreview-frontend .
   docker tag bookreview-frontend:latest <account-id>.dkr.ecr.us-east-1.amazonaws.com/bookreview-frontend:latest
   docker push <account-id>.dkr.ecr.us-east-1.amazonaws.com/bookreview-frontend:latest
   ```

3. **Deploy to ECS**
   - Create ECS cluster
   - Create task definition
   - Create service
   - Configure load balancer

#### **S3 + CloudFront (Static Hosting)**

1. **Build the application**
   ```bash
   npm run build
   ```

2. **Upload to S3**
   ```bash
   aws s3 sync dist/ s3://your-bucket-name --delete
   ```

3. **Configure CloudFront**
   - Create CloudFront distribution
   - Set S3 as origin
   - Configure caching and security

### **Google Cloud Platform**

#### **Cloud Run**

1. **Build and push image**
   ```bash
   gcloud builds submit --tag gcr.io/PROJECT_ID/bookreview-frontend
   ```

2. **Deploy to Cloud Run**
   ```bash
   gcloud run deploy bookreview-frontend \
     --image gcr.io/PROJECT_ID/bookreview-frontend \
     --platform managed \
     --region us-central1 \
     --allow-unauthenticated
   ```

### **Azure**

#### **Container Instances**

1. **Build and push to Azure Container Registry**
   ```bash
   az acr build --registry your-registry --image bookreview-frontend .
   ```

2. **Deploy to Container Instances**
   ```bash
   az container create \
     --resource-group your-rg \
     --name bookreview-frontend \
     --image your-registry.azurecr.io/bookreview-frontend:latest \
     --ports 80
   ```

## 🔧 **ENVIRONMENT CONFIGURATION**

### **Environment Variables**

```bash
# Application
NODE_ENV=production
VITE_API_BASE_URL=https://api.yourdomain.com/api
VITE_APP_NAME=Book Review Platform

# Features
VITE_ENABLE_RECOMMENDATIONS=true
VITE_ENABLE_SOCIAL_FEATURES=true
VITE_DEBUG_MODE=false

# Analytics
VITE_ANALYTICS_ID=your-analytics-id
```

### **Backend Configuration**

```bash
# Database
DATABASE_URL=postgresql://user:password@host:port/database

# Authentication
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRES_IN=24h

# External Services
OPENAI_API_KEY=your-openai-api-key
AWS_ACCESS_KEY_ID=your-aws-access-key
AWS_SECRET_ACCESS_KEY=your-aws-secret-key
AWS_REGION=us-east-1
AWS_S3_BUCKET=your-s3-bucket-name
```

## 🔒 **SECURITY CONFIGURATION**

### **SSL/TLS Configuration**

1. **Obtain SSL certificate**
   ```bash
   # Using Let's Encrypt
   certbot certonly --standalone -d yourdomain.com
   ```

2. **Update nginx configuration**
   ```nginx
   server {
       listen 443 ssl http2;
       ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
       ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;
       # ... rest of configuration
   }
   ```

### **Security Headers**

```nginx
# Security headers
add_header X-Frame-Options "SAMEORIGIN" always;
add_header X-XSS-Protection "1; mode=block" always;
add_header X-Content-Type-Options "nosniff" always;
add_header Referrer-Policy "no-referrer-when-downgrade" always;
add_header Content-Security-Policy "default-src 'self' https: data: blob: 'unsafe-inline'" always;
```

## 📊 **MONITORING & LOGGING**

### **Application Monitoring**

1. **Health Checks**
   ```bash
   # Frontend health check
   curl http://yourdomain.com/health
   
   # Backend health check
   curl http://yourdomain.com/api/health
   ```

2. **Log Monitoring**
   ```bash
   # View nginx logs
   docker-compose logs frontend
   
   # View application logs
   docker-compose logs backend
   ```

### **Performance Monitoring**

1. **Lighthouse Audit**
   ```bash
   npm install -g lighthouse
   lighthouse https://yourdomain.com --output html --output-path ./lighthouse-report.html
   ```

2. **Bundle Analysis**
   ```bash
   npm run build
   npm run analyze
   ```

## 🔄 **CI/CD PIPELINE**

### **GitHub Actions**

```yaml
name: Deploy to Production

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Build and test
        run: |
          npm install
          npm run test
          npm run build
      
      - name: Deploy to server
        run: |
          # Add your deployment commands here
```

### **GitLab CI**

```yaml
stages:
  - test
  - build
  - deploy

test:
  stage: test
  script:
    - npm install
    - npm run test

build:
  stage: build
  script:
    - npm install
    - npm run build
  artifacts:
    paths:
      - dist/

deploy:
  stage: deploy
  script:
    - # Add your deployment commands here
```

## 🚨 **TROUBLESHOOTING**

### **Common Issues**

1. **Build Failures**
   ```bash
   # Clear cache and reinstall
   rm -rf node_modules package-lock.json
   npm install
   ```

2. **Docker Issues**
   ```bash
   # Clean up Docker
   docker system prune -a
   docker volume prune
   ```

3. **Database Connection Issues**
   ```bash
   # Check database status
   docker-compose logs postgres
   
   # Test connection
   docker-compose exec postgres psql -U postgres bookreview
   ```

### **Performance Issues**

1. **Bundle Size**
   ```bash
   # Analyze bundle
   npm run analyze
   
   # Check for large dependencies
   npm ls --depth=0
   ```

2. **API Performance**
   ```bash
   # Monitor API response times
   curl -w "@curl-format.txt" -o /dev/null -s "http://yourdomain.com/api/books"
   ```

## 📈 **SCALING CONSIDERATIONS**

### **Horizontal Scaling**

1. **Load Balancer Configuration**
   ```nginx
   upstream frontend {
       server frontend1:80;
       server frontend2:80;
       server frontend3:80;
   }
   ```

2. **Database Scaling**
   - Read replicas for read-heavy operations
   - Connection pooling
   - Query optimization

### **Caching Strategy**

1. **Redis Configuration**
   ```bash
   # Enable Redis persistence
   redis-server --appendonly yes
   ```

2. **CDN Configuration**
   - Static asset caching
   - API response caching
   - Geographic distribution

## 🔄 **BACKUP & RECOVERY**

### **Database Backups**

```bash
# Create backup
docker-compose exec postgres pg_dump -U postgres bookreview > backup.sql

# Restore backup
docker-compose exec -T postgres psql -U postgres bookreview < backup.sql
```

### **Application Backups**

```bash
# Backup configuration files
tar -czf config-backup.tar.gz docker-compose.yml nginx.conf .env

# Backup volumes
docker run --rm -v bookreview_postgres_data:/data -v $(pwd):/backup alpine tar czf /backup/postgres-data-backup.tar.gz -C /data .
```

## 📚 **RESOURCES**

### **Documentation**
- [React Documentation](https://reactjs.org/docs/)
- [Vite Documentation](https://vitejs.dev/guide/)
- [Docker Documentation](https://docs.docker.com/)
- [Nginx Documentation](https://nginx.org/en/docs/)

### **Tools**
- [Docker Compose](https://docs.docker.com/compose/)
- [Lighthouse](https://developers.google.com/web/tools/lighthouse)
- [Postman](https://www.postman.com/) (API testing)
- [pgAdmin](https://www.pgadmin.org/) (Database management)

---

**Deployment Status**: ✅ **READY FOR PRODUCTION**  
**Last Updated**: Current Date  
**Version**: 1.0.0  
**Maintainer**: Development Team
