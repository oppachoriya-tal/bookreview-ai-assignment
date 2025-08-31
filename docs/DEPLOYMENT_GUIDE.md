# 🚀 Book Review Platform - Deployment Guide

This comprehensive guide covers deploying the Book Review Platform to various environments, from local development to production AWS infrastructure.

## 📋 Table of Contents

1. [Prerequisites](#prerequisites)
2. [Local Development Setup](#local-development-setup)
3. [Production Deployment](#production-deployment)
4. [Infrastructure as Code](#infrastructure-as-code)
5. [CI/CD Pipeline](#cicd-pipeline)
6. [Monitoring & Observability](#monitoring--observability)
7. [Security Configuration](#security-configuration)
8. [Troubleshooting](#troubleshooting)

## ✅ Prerequisites

### Required Tools
- **Docker & Docker Compose**: For containerization
- **Terraform**: For infrastructure provisioning
- **AWS CLI**: For AWS service interaction
- **Git**: For version control
- **Node.js 18+**: For local development

### Required Accounts
- **AWS Account**: For cloud infrastructure
- **GitHub Account**: For CI/CD pipelines
- **Docker Hub**: For container registry (optional)

### Required Permissions
- **AWS IAM**: Administrator access or equivalent
- **GitHub**: Repository access and workflow permissions

## 🏠 Local Development Setup

### 1. Clone and Setup
```bash
# Clone the repository
git clone <repository-url>
cd BOOK_Review

# Copy environment template
cp env.template .env

# Edit environment variables
nano .env
```

### 2. Start Development Environment
```bash
# Start all services
./scripts/start-app.sh

# Or start specific environment
./scripts/start-app.sh dev
```

### 3. Verify Setup
```bash
# Check service status
./scripts/start-app.sh status

# View logs
./scripts/start-app.sh logs

# Run infrastructure verification
./scripts/verify-infrastructure.sh
```

### 4. Access Services
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:3000
- **Database**: localhost:5432
- **pgAdmin**: http://localhost:5050
- **Redis Commander**: http://localhost:8081

## 🚀 Production Deployment

### 1. Environment Preparation

#### Create Production Environment File
```bash
# Copy production environment template
cp env.template .env.production

# Edit with production values
nano .env.production
```

#### Key Production Variables
```bash
NODE_ENV=production
POSTGRES_PASSWORD=your_secure_password
REDIS_PASSWORD=your_redis_password
JWT_SECRET=your_super_secret_key
CORS_ORIGIN=https://yourdomain.com
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=your_access_key
AWS_SECRET_ACCESS_KEY=your_secret_key
```

### 2. Infrastructure Deployment

#### Initialize Terraform
```bash
cd infrastructure/terraform

# Initialize Terraform
terraform init

# Configure backend (if using S3)
terraform init -backend-config="bucket=your-terraform-bucket"
```

#### Deploy Infrastructure
```bash
# Plan deployment
terraform plan -var="environment=prod"

# Apply infrastructure
terraform apply -var="environment=prod"

# Verify deployment
terraform output
```

#### Infrastructure Components Created
- **VPC**: Network infrastructure with public/private subnets
- **ECS Cluster**: Container orchestration
- **RDS**: PostgreSQL database
- **ElastiCache**: Redis cluster
- **ALB**: Application load balancer
- **CloudWatch**: Monitoring and logging
- **ECR**: Container image registry

### 3. Application Deployment

#### Build and Push Images
```bash
# Build backend image
cd BR_Backend
docker build -t book-review-backend:latest .

# Build frontend image
cd ../BR_Frontend
docker build -t book-review-frontend:latest .

# Tag and push to ECR
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin $AWS_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com

docker tag book-review-backend:latest $AWS_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/book-review-backend:latest
docker push $AWS_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/book-review-backend:latest

docker tag book-review-frontend:latest $AWS_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/book-review-frontend:latest
docker push $AWS_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/book-review-frontend:latest
```

#### Deploy to ECS
```bash
# Update ECS services with new images
aws ecs update-service \
  --cluster prod-book-review-cluster \
  --service prod-book-review-backend \
  --force-new-deployment

aws ecs update-service \
  --cluster prod-book-review-cluster \
  --service prod-book-review-frontend \
  --force-new-deployment
```

### 4. Domain and SSL Configuration

#### Configure Domain
```bash
# Update Route 53 (if using AWS)
aws route53 change-resource-record-sets \
  --hosted-zone-id YOUR_HOSTED_ZONE_ID \
  --change-batch file://route53-changes.json
```

#### SSL Certificate
```bash
# Request SSL certificate
aws acm request-certificate \
  --domain-name yourdomain.com \
  --validation-method DNS \
  --region us-east-1
```

## 🏗️ Infrastructure as Code

### Terraform Modules

#### VPC Module
```hcl
module "vpc" {
  source = "./modules/vpc"
  
  environment        = var.environment
  vpc_cidr          = var.vpc_cidr
  azs               = var.availability_zones
  private_subnets   = var.private_subnet_cidrs
  public_subnets    = var.public_subnet_cidrs
  database_subnets  = var.database_subnet_cidrs
}
```

#### ECS Module
```hcl
module "ecs" {
  source = "./modules/ecs"
  
  environment         = var.environment
  vpc_id             = module.vpc.vpc_id
  private_subnet_ids = module.vpc.private_subnet_ids
  security_group_ids = module.security.security_group_ids
  
  backend_image      = var.backend_image
  frontend_image    = var.frontend_image
}
```

### Environment-Specific Configuration

#### Development
```hcl
# terraform.tfvars.dev
environment = "dev"
vpc_cidr   = "10.0.0.0/16"
instance_type = "t3.micro"
```

#### Production
```hcl
# terraform.tfvars.prod
environment = "prod"
vpc_cidr   = "10.1.0.0/16"
instance_type = "t3.medium"
```

## 🔄 CI/CD Pipeline

### GitHub Actions Workflows

#### Infrastructure Pipeline
```yaml
name: Infrastructure Pipeline
on:
  push:
    branches: [ main ]
    paths: [ 'infrastructure/**' ]
  workflow_dispatch:
    inputs:
      environment:
        description: 'Environment to deploy to'
        required: true
        default: 'dev'
        type: choice
        options: [ dev, staging, prod ]
```

#### Application Deployment
```yaml
name: Application Deployment
on:
  push:
    branches: [ main ]
    paths: 
      - 'BR_Backend/**'
      - 'BR_Frontend/**'
  workflow_dispatch:
    inputs:
      environment:
        description: 'Environment to deploy to'
        required: true
        default: 'dev'
```

### Pipeline Stages

1. **Build & Test**
   - Install dependencies
   - Run linting
   - Execute tests
   - Generate coverage reports

2. **Build Images**
   - Build Docker images
   - Run security scans
   - Push to ECR

3. **Deploy**
   - Update ECS services
   - Wait for stability
   - Run health checks

4. **Post-Deployment**
   - Update application version
   - Clean up old images
   - Send notifications

## 📊 Monitoring & Observability

### CloudWatch Configuration

#### Log Groups
```bash
# Create log groups
aws logs create-log-group \
  --log-group-name "/ecs/prod-book-review-backend"

aws logs create-log-group \
  --log-group-name "/ecs/prod-book-review-frontend"
```

#### Metrics and Alarms
```bash
# Create CPU utilization alarm
aws cloudwatch put-metric-alarm \
  --alarm-name "HighCPUUtilization" \
  --alarm-description "High CPU utilization" \
  --metric-name "CPUUtilization" \
  --namespace "AWS/ECS" \
  --statistic "Average" \
  --period 300 \
  --threshold 80 \
  --comparison-operator "GreaterThanThreshold"
```

### Prometheus & Grafana

#### Prometheus Configuration
```yaml
# monitoring/prometheus.yml
global:
  scrape_interval: 15s

scrape_configs:
  - job_name: 'book-review-backend'
    static_configs:
      - targets: ['backend:3000']
    metrics_path: '/metrics'
```

#### Grafana Dashboards
- **Application Metrics**: Response times, error rates
- **Infrastructure Metrics**: CPU, memory, disk usage
- **Business Metrics**: User registrations, book reviews

## 🔒 Security Configuration

### Network Security

#### Security Groups
```hcl
# Allow HTTP/HTTPS from internet
resource "aws_security_group_rule" "alb_ingress" {
  type              = "ingress"
  from_port         = 80
  to_port           = 443
  protocol          = "tcp"
  cidr_blocks       = ["0.0.0.0/0"]
  security_group_id = aws_security_group.alb.id
}

# Allow backend communication
resource "aws_security_group_rule" "backend_ingress" {
  type              = "ingress"
  from_port         = 3000
  to_port           = 3000
  protocol          = "tcp"
  source_security_group_id = aws_security_group.alb.id
  security_group_id = aws_security_group.backend.id
}
```

### IAM Policies

#### ECS Task Execution Role
```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "ecr:GetAuthorizationToken",
        "ecr:BatchCheckLayerAvailability",
        "ecr:GetDownloadUrlForLayer",
        "ecr:BatchGetImage"
      ],
      "Resource": "*"
    }
  ]
}
```

### Secrets Management

#### Store Secrets in AWS Secrets Manager
```bash
# Store database credentials
aws secretsmanager create-secret \
  --name "book-review/db-credentials" \
  --description "Database credentials" \
  --secret-string '{"username":"admin","password":"secure_password"}'

# Store Redis credentials
aws secretsmanager create-secret \
  --name "book-review/redis-credentials" \
  --description "Redis credentials" \
  --secret-string '{"password":"redis_password"}'
```

## 🐛 Troubleshooting

### Common Issues

#### ECS Service Not Starting
```bash
# Check service events
aws ecs describe-services \
  --cluster prod-book-review-cluster \
  --services prod-book-review-backend

# Check task definition
aws ecs describe-task-definition \
  --task-definition prod-book-review-backend
```

#### Database Connection Issues
```bash
# Check RDS status
aws rds describe-db-instances \
  --db-instance-identifier prod-book-review-db

# Check security groups
aws ec2 describe-security-groups \
  --group-ids sg-xxxxxxxxx
```

#### Load Balancer Issues
```bash
# Check target health
aws elbv2 describe-target-health \
  --target-group-arn arn:aws:elasticloadbalancing:...

# Check listener rules
aws elbv2 describe-listener-rules \
  --listener-arn arn:aws:elasticloadbalancing:...
```

### Debugging Commands

#### Container Logs
```bash
# Get ECS task logs
aws logs get-log-events \
  --log-group-name "/ecs/prod-book-review-backend" \
  --log-stream-name "ecs/book-review-backend/..."

# Stream logs in real-time
aws logs tail "/ecs/prod-book-review-backend" --follow
```

#### Network Connectivity
```bash
# Test database connectivity
aws ecs run-task \
  --cluster prod-book-review-cluster \
  --task-definition network-test \
  --network-configuration "awsvpcConfiguration={subnets=[subnet-xxx],securityGroups=[sg-xxx]}"
```

## 📈 Performance Optimization

### Auto Scaling

#### ECS Service Auto Scaling
```hcl
resource "aws_appautoscaling_target" "backend_target" {
  max_capacity       = 10
  min_capacity       = 2
  resource_id        = "service/${aws_ecs_cluster.main.name}/${aws_ecs_service.backend.name}"
  scalable_dimension = "ecs:service:DesiredCount"
  service_namespace  = "ecs"
}

resource "aws_appautoscaling_policy" "backend_cpu" {
  name               = "backend-cpu-autoscaling"
  policy_type        = "TargetTrackingScaling"
  resource_id        = aws_appautoscaling_target.backend_target.resource_id
  scalable_dimension = aws_appautoscaling_target.backend_target.scalable_dimension
  service_namespace  = aws_appautoscaling_target.backend_target.service_namespace

  target_tracking_scaling_policy_configuration {
    predefined_metric_specification {
      predefined_metric_type = "ECSServiceAverageCPUUtilization"
    }
    target_value = 70.0
  }
}
```

### Caching Strategy

#### Redis Configuration
```hcl
resource "aws_elasticache_replication_group" "redis" {
  replication_group_id          = "${var.environment}-book-review-redis"
  replication_group_description = "Redis cluster for Book Review Platform"
  node_type                    = var.redis_node_type
  port                         = 6379
  parameter_group_name         = "default.redis7"
  
  automatic_failover_enabled = true
  multi_az_enabled          = true
  
  num_cache_clusters = 2
}
```

## 🔄 Backup and Recovery

### Database Backups

#### Automated Backups
```hcl
resource "aws_db_instance" "postgres" {
  # ... other configuration ...
  
  backup_retention_period = 7
  backup_window          = "03:00-04:00"
  maintenance_window     = "sun:04:00-sun:05:00"
  
  copy_tags_to_snapshot = true
  deletion_protection  = true
}
```

#### Manual Backup
```bash
# Create manual snapshot
aws rds create-db-snapshot \
  --db-instance-identifier prod-book-review-db \
  --db-snapshot-identifier manual-backup-$(date +%Y%m%d-%H%M%S)
```

### Disaster Recovery

#### Multi-Region Setup
```hcl
# Primary region
provider "aws" {
  region = "us-east-1"
}

# Secondary region
provider "aws" {
  alias  = "secondary"
  region = "us-west-2"
}
```

## 📚 Additional Resources

### Documentation
- [AWS ECS Documentation](https://docs.aws.amazon.com/ecs/)
- [Terraform AWS Provider](https://registry.terraform.io/providers/hashicorp/aws/latest/docs)
- [Docker Best Practices](https://docs.docker.com/develop/dev-best-practices/)

### Tools
- [AWS CLI](https://aws.amazon.com/cli/)
- [Terraform](https://www.terraform.io/)
- [Docker Compose](https://docs.docker.com/compose/)

### Support
- [GitHub Issues](https://github.com/your-repo/issues)
- [AWS Support](https://aws.amazon.com/support/)
- [Terraform Community](https://www.terraform.io/community)

---

**Happy Deploying! 🚀✨**
