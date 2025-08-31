# Book Review Platform - Setup and Deployment Guide

## 🚀 Overview

This guide provides comprehensive instructions for setting up and deploying the Book Review Platform using the infrastructure and deployment pipelines we've created.

## 📋 Prerequisites

### Required Tools
- **Terraform** (v1.5.0+)
- **AWS CLI** (v2.0.0+)
- **Docker** (v20.0.0+)
- **Docker Compose** (v2.0.0+)
- **Node.js** (v18.0.0+)
- **npm** (v8.0.0+)

### AWS Requirements
- AWS Account with appropriate permissions
- IAM user with programmatic access
- Access to the following AWS services:
  - ECS (Elastic Container Service)
  - RDS (Relational Database Service)
  - ElastiCache
  - ECR (Elastic Container Registry)
  - S3
  - VPC
  - CloudWatch
  - Application Load Balancer
  - ACM (Certificate Manager)
  - Route53

## 🏗️ Infrastructure Setup

### Step 1: Configure AWS Credentials

```bash
# Configure AWS CLI
aws configure

# Set your AWS credentials
AWS Access Key ID: [YOUR_ACCESS_KEY]
AWS Secret Access Key: [YOUR_SECRET_KEY]
Default region name: us-east-1
Default output format: json

# Verify configuration
aws sts get-caller-identity
```

### Step 2: Set Up GitHub Secrets

Add the following secrets to your GitHub repository:

```bash
# Required secrets
AWS_ACCESS_KEY_ID=your_aws_access_key
AWS_SECRET_ACCESS_KEY=your_aws_secret_key
AWS_ACCOUNT_ID=your_aws_account_id

# Database credentials
TF_VAR_db_username=your_db_username
TF_VAR_db_password=your_db_password
TF_VAR_redis_password=your_redis_password

# Optional secrets
OPENAI_API_KEY=your_openai_api_key
JWT_SECRET=your_jwt_secret
```

### Step 3: Run Infrastructure Pipeline

#### Option A: Manual Trigger (Recommended for first run)
1. Go to GitHub Actions → Infrastructure Pipeline
2. Click "Run workflow"
3. Select:
   - Environment: `dev`
   - Action: `apply`
   - Create additional resources: `true`
4. Click "Run workflow"

#### Option B: Push to Main Branch
```bash
# Push changes to trigger infrastructure deployment
git add .
git commit -m "Trigger infrastructure deployment"
git push origin main
```

### Step 4: Monitor Infrastructure Deployment

The pipeline will:
1. ✅ Create VPC with public/private subnets
2. ✅ Set up ECS Fargate cluster
3. ✅ Provision RDS PostgreSQL instance
4. ✅ Create ElastiCache Redis cluster
5. ✅ Deploy Application Load Balancer
6. ✅ Set up CloudWatch monitoring
7. ✅ Create ECR repositories
8. ✅ Configure AWS Secrets Manager
9. ✅ Set up S3 bucket for assets

### Step 5: Verify Infrastructure

Check the pipeline output for:
- ✅ All resources created successfully
- 📍 ECS Cluster name
- 🌐 ALB DNS name
- 🗄️ Database endpoint
- 🔴 Redis endpoint

## 🚀 Application Deployment

### Step 1: Configure Application Environment

#### Backend Configuration
```bash
cd BR_Backend

# For local development
cp env.development .env
# Edit .env with your local settings

# For production deployment
# Environment variables are set via ECS task definition
```

#### Frontend Configuration
```bash
cd BR_Frontend

# For local development
cp env.development .env
# Edit .env with your local settings

# For production deployment
# Environment variables are set via build process
```

### Step 2: Run Application Deployment Pipeline

#### Option A: Manual Trigger
1. Go to GitHub Actions → Application Deployment Pipeline
2. Click "Run workflow"
3. Select:
   - Environment: `dev`
   - Service: `both`
   - Force deploy: `false`
4. Click "Run workflow"

#### Option B: Push Code Changes
```bash
# Push changes to trigger deployment
git add .
git commit -m "Update application code"
git push origin main
```

### Step 3: Monitor Application Deployment

The pipeline will:
1. ✅ Build and test backend
2. ✅ Build and test frontend
3. ✅ Build Docker images
4. ✅ Push images to ECR
5. ✅ Deploy to ECS
6. ✅ Perform health checks
7. ✅ Verify deployment success

## 🏠 Local Development Setup

### Option 1: Full Local Stack

#### Start Local Services
```bash
cd BR_Backend

# Start PostgreSQL and Redis
npm run docker:dev

# Run database migrations
npm run db:migrate

# Seed database (optional)
npm run db:seed

# Start backend in development mode
npm run dev:local
```

```bash
cd BR_Frontend

# Start frontend in development mode
npm run dev:local
```

#### Access Local Services
- **Backend API**: http://localhost:3000
- **Frontend**: http://localhost:5173
- **Database**: localhost:5432
- **Redis**: localhost:6379
- **pgAdmin**: http://localhost:8080
- **Redis Commander**: http://localhost:8081

### Option 2: Hybrid Development (Local Frontend + Cloud Backend)

```bash
cd BR_Frontend

# Configure frontend to use cloud backend
# Edit env.development
VITE_API_BASE_URL=https://your-alb-dns-name/api

# Start frontend
npm run dev:local
```

```bash
cd BR_Backend

# Start backend with cloud database
npm run dev:docker
```

### Option 3: Docker Compose (Full Stack)

```bash
# Start all services
docker-compose -f docker-compose.dev.yml up -d

# View logs
docker-compose -f docker-compose.dev.yml logs -f

# Stop services
docker-compose -f docker-compose.dev.yml down
```

## 🔧 Environment-Specific Configurations

### Development Mode
- **Database**: Local PostgreSQL
- **Redis**: Local Redis
- **Storage**: Local file system
- **Logging**: Console output
- **Debug**: Enabled
- **Mock Data**: Available

### Production Mode
- **Database**: AWS RDS
- **Redis**: AWS ElastiCache
- **Storage**: AWS S3
- **Logging**: CloudWatch
- **Debug**: Disabled
- **Mock Data**: Disabled

### Test Mode
- **Database**: Test PostgreSQL instance
- **Redis**: Test Redis instance
- **Storage**: Local test folder
- **Logging**: Error only
- **Debug**: Disabled
- **Mock Data**: Available

## 📊 Monitoring and Health Checks

### Health Check Endpoints
- **Backend**: `GET /health`
- **Frontend**: `GET /`

### CloudWatch Monitoring
- ECS service metrics
- RDS performance metrics
- ElastiCache metrics
- ALB access logs
- Custom application metrics

### Logs
- **ECS Logs**: CloudWatch Log Groups
- **Application Logs**: Structured JSON logging
- **Access Logs**: ALB access logs in S3

## 🚨 Troubleshooting

### Common Issues

#### Infrastructure Deployment Fails
1. Check AWS credentials and permissions
2. Verify AWS service quotas
3. Check CloudWatch logs for errors
4. Ensure VPC CIDR ranges don't conflict

#### Application Deployment Fails
1. Verify infrastructure is deployed
2. Check ECR repository access
3. Verify ECS service configuration
4. Check application logs in CloudWatch

#### Local Development Issues
1. Ensure Docker services are running
2. Check port conflicts
3. Verify environment file configuration
4. Check database connection settings

### Debug Commands

```bash
# Check infrastructure status
aws ecs describe-services --cluster dev-book-review-cluster --services dev-book-review-backend

# Check ECS logs
aws logs tail /ecs/dev-book-review-backend --follow

# Check RDS status
aws rds describe-db-instances --db-instance-identifier dev-book-review-db

# Check Redis status
aws elasticache describe-replication-groups --replication-group-id dev-book-review-redis
```

## 🔄 CI/CD Pipeline Management

### Pipeline Triggers

#### Infrastructure Pipeline
- **Automatic**: Push to `infrastructure/**` paths
- **Manual**: Workflow dispatch with parameters
- **PR**: Pull request to main branch

#### Application Pipeline
- **Automatic**: Push to `BR_Backend/**` or `BR_Frontend/**` paths
- **Manual**: Workflow dispatch with parameters
- **PR**: Pull request to main branch

### Pipeline Parameters

#### Infrastructure Pipeline
- `environment`: dev/staging/prod
- `action`: plan/apply/destroy
- `create_resources`: true/false

#### Application Pipeline
- `environment`: dev/staging/prod
- `service`: backend/frontend/both
- `force_deploy`: true/false

## 📈 Scaling and Performance

### Auto-scaling Configuration
- ECS services auto-scale based on CPU/memory
- RDS instance scaling based on performance insights
- ElastiCache scaling based on memory usage

### Performance Optimization
- CDN for static assets
- Redis caching for frequently accessed data
- Database query optimization
- Image compression and optimization

## 🔒 Security Considerations

### Network Security
- VPC with private subnets for databases
- Security groups with minimal required access
- NAT Gateway for private subnet internet access

### Data Security
- RDS encryption at rest
- ElastiCache encryption in transit
- S3 bucket encryption
- Secrets stored in AWS Secrets Manager

### Application Security
- JWT token validation
- Rate limiting
- Input validation and sanitization
- CORS configuration

## 💰 Cost Optimization

### Resource Sizing
- Start with minimal instance sizes
- Use auto-scaling for dynamic workloads
- Monitor CloudWatch metrics for optimization

### Reserved Instances
- Consider RDS reserved instances for production
- Use Spot instances for non-critical workloads

### Cost Monitoring
- Set up CloudWatch billing alarms
- Use AWS Cost Explorer for analysis
- Monitor resource utilization

## 📚 Additional Resources

### Documentation
- [Terraform Documentation](https://www.terraform.io/docs)
- [AWS ECS Documentation](https://docs.aws.amazon.com/ecs/)
- [GitHub Actions Documentation](https://docs.github.com/en/actions)

### Support
- Check CloudWatch logs for detailed error information
- Review GitHub Actions logs for pipeline issues
- Use AWS CloudTrail for API call history

## 🎯 Next Steps

After successful deployment:

1. **Verify Application**: Test all features and endpoints
2. **Set Up Monitoring**: Configure CloudWatch alarms and dashboards
3. **Performance Testing**: Run load tests to validate performance
4. **Security Review**: Conduct security assessment
5. **Documentation**: Update team documentation
6. **Training**: Train team on deployment and monitoring

## 📞 Support

For additional support or questions:
- Check the troubleshooting section above
- Review CloudWatch logs and metrics
- Create an issue in the repository
- Contact the development team

---

**Happy Deploying! 🚀**
