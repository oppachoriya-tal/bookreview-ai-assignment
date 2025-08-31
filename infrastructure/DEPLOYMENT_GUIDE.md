# Book Review Platform - Deployment Guide

This guide provides step-by-step instructions for deploying the Book Review Platform infrastructure and applications using Terraform and CI/CD pipelines.

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Infrastructure Setup](#infrastructure-setup)
3. [Application Deployment](#application-deployment)
4. [CI/CD Pipeline Setup](#cicd-pipeline-setup)
5. [Monitoring and Troubleshooting](#monitoring-and-troubleshooting)
6. [Environment Management](#environment-management)
7. [Security Considerations](#security-considerations)

## Prerequisites

### Required Tools

- **Terraform** (>= 1.0)
- **AWS CLI** (>= 2.0)
- **Docker** (>= 20.0)
- **Git** (>= 2.0)

### AWS Requirements

- AWS account with appropriate permissions
- IAM user with the following policies:
  - `AdministratorAccess` (for initial setup)
  - `AmazonEC2ContainerRegistryFullAccess`
  - `AmazonECS-FullAccess`
  - `AmazonRDSFullAccess`
  - `AmazonElastiCacheFullAccess`

### GitHub Requirements

- GitHub repository with Actions enabled
- GitHub Secrets configured (see [GitHub Secrets Setup](#github-secrets-setup))

## Infrastructure Setup

### 1. Initial Setup

```bash
# Clone the repository
git clone <your-repo-url>
cd BOOK_Review

# Navigate to infrastructure directory
cd infrastructure
```

### 2. Configure AWS Credentials

```bash
# Configure AWS CLI
aws configure

# Verify credentials
aws sts get-caller-identity
```

### 3. Setup Terraform Backend

```bash
# Run the setup script
./scripts/setup-backend.sh
```

This script will:
- Create S3 bucket for Terraform state
- Create DynamoDB table for state locking
- Initialize Terraform with backend configuration

### 4. Configure Variables

```bash
# Copy example variables file
cp terraform/terraform.tfvars.example terraform/terraform.tfvars

# Edit the file with your values
nano terraform/terraform.tfvars
```

**Important Variables to Update:**

```hcl
# Database credentials
db_username = "your_db_username"
db_password = "your_secure_db_password"
redis_password = "your_secure_redis_password"

# Domain configuration
domain_name = "bookreview.yourdomain.com"

# ECS configuration
backend_image = "your-account.dkr.ecr.us-east-1.amazonaws.com/book-review-backend:latest"
frontend_image = "your-account.dkr.ecr.us-east-1.amazonaws.com/book-review-frontend:latest"
```

### 5. Deploy Infrastructure

```bash
# Navigate to terraform directory
cd terraform

# Initialize Terraform
terraform init

# Plan the deployment
terraform plan

# Apply the infrastructure
terraform apply
```

**Expected Output:**
- VPC with public/private subnets
- ECS Fargate cluster
- RDS PostgreSQL instance
- ElastiCache Redis cluster
- Application Load Balancer
- CloudWatch monitoring and alerting

### 6. Verify Infrastructure

```bash
# Check ECS cluster
aws ecs describe-clusters --clusters dev-book-review-cluster

# Check RDS instance
aws rds describe-db-instances --db-instance-identifier dev-book-review-db

# Check ALB
aws elbv2 describe-load-balancers --names dev-book-review-alb
```

## Application Deployment

### 1. Manual Deployment

```bash
# Deploy both services to dev environment
./scripts/deploy.sh -e dev -s both

# Deploy only backend to staging
./scripts/deploy.sh -e staging -s backend

# Deploy frontend to production
./scripts/deploy.sh -e prod -s frontend -f
```

### 2. Automated Deployment via GitHub Actions

The deployment pipeline automatically runs when you push to the `main` branch:

1. **Build and Push Images**: Docker images are built and pushed to ECR
2. **Update ECS Services**: ECS services are updated with new task definitions
3. **Health Checks**: Application health is verified
4. **Deployment Summary**: Results are reported in the GitHub Actions summary

### 3. Deployment Verification

```bash
# Check ECS service status
aws ecs describe-services \
  --cluster dev-book-review-cluster \
  --services dev-book-review-backend

# Check ALB target health
aws elbv2 describe-target-health \
  --target-group-arn <target-group-arn>

# Test application endpoints
curl -f https://your-alb-dns/api/health
curl -f https://your-alb-dns/
```

## CI/CD Pipeline Setup

### 1. GitHub Secrets Configuration

Configure the following secrets in your GitHub repository:

**Required Secrets:**
- `AWS_ACCESS_KEY_ID` - AWS access key
- `AWS_SECRET_ACCESS_KEY` - AWS secret key
- `AWS_ACCOUNT_ID` - AWS account ID
- `TF_VAR_db_username` - Database username
- `TF_VAR_db_password` - Database password
- `TF_VAR_redis_password` - Redis password

**Optional Secrets:**
- `ALERT_EMAIL` - Email for CloudWatch alerts

### 2. Workflow Triggers

**Infrastructure Pipeline:**
- **Automatic**: Push to `main` branch in `infrastructure/` directory
- **Manual**: Use GitHub Actions UI with custom parameters

**Application Pipeline:**
- **Automatic**: Push to `main` branch in application directories
- **Manual**: Use GitHub Actions UI with custom parameters

### 3. Pipeline Customization

You can customize the pipelines by modifying the workflow files:

- `.github/workflows/infrastructure.yml` - Infrastructure deployment
- `.github/workflows/deploy.yml` - Application deployment

## Monitoring and Troubleshooting

### 1. CloudWatch Dashboard

Access the CloudWatch dashboard to monitor:
- ECS service metrics (CPU, memory)
- ALB metrics (request count, response time)
- RDS metrics (CPU, connections, I/O)
- Redis metrics (CPU, memory, connections)

### 2. Logs

```bash
# View ECS service logs
aws logs tail /ecs/dev-book-review-backend --follow

# View ALB access logs
aws s3 ls s3://dev-book-review-alb-logs-<suffix>/alb-logs/
```

### 3. Common Issues and Solutions

**ECS Service Not Starting:**
```bash
# Check service events
aws ecs describe-services \
  --cluster dev-book-review-cluster \
  --services dev-book-review-backend

# Check task definition
aws ecs describe-task-definition \
  --task-definition dev-book-review-backend
```

**Database Connection Issues:**
```bash
# Check security groups
aws ec2 describe-security-groups \
  --group-ids <security-group-id>

# Check RDS status
aws rds describe-db-instances \
  --db-instance-identifier dev-book-review-db
```

**ALB Health Check Failures:**
```bash
# Check target health
aws elbv2 describe-target-health \
  --target-group-arn <target-group-arn>

# Check security group rules
aws ec2 describe-security-groups \
  --group-ids <alb-security-group-id>
```

## Environment Management

### 1. Environment Promotion

```bash
# Deploy to staging
./scripts/deploy.sh -e staging -s both

# Deploy to production
./scripts/deploy.sh -e prod -s both
```

### 2. Environment-Specific Configuration

Each environment can have different configurations:

- **Dev**: Single AZ, small instances, no deletion protection
- **Staging**: Multi-AZ, medium instances, deletion protection enabled
- **Prod**: Multi-AZ, large instances, deletion protection enabled, enhanced monitoring

### 3. Environment Isolation

- Separate VPCs for each environment
- Environment-specific security groups
- Isolated database instances
- Separate ECR repositories (optional)

## Security Considerations

### 1. Network Security

- Services run in private subnets
- Database access restricted to ECS services
- ALB in public subnets with restricted access
- Security groups with minimal required access

### 2. Data Security

- RDS encryption at rest and in transit
- Redis encryption enabled
- Secrets stored in AWS Secrets Manager
- IAM roles with least privilege access

### 3. Application Security

- HTTPS enforced with SSL/TLS
- Security headers via ALB
- Rate limiting implemented
- Input validation and sanitization

## Cost Optimization

### 1. Resource Sizing

- Use appropriate instance types for your workload
- Enable auto-scaling for ECS services
- Use reserved instances for production workloads
- Monitor and optimize database performance

### 2. Storage Optimization

- Enable S3 lifecycle policies for ALB logs
- Use appropriate storage classes
- Monitor and clean up unused resources

### 3. Monitoring and Alerting

- Set up cost alerts in AWS Budgets
- Monitor resource utilization
- Use CloudWatch insights for cost analysis

## Maintenance and Updates

### 1. Infrastructure Updates

```bash
# Update infrastructure
cd infrastructure/terraform
terraform plan
terraform apply
```

### 2. Application Updates

```bash
# Update applications
./scripts/deploy.sh -e dev -s both
```

### 3. Security Updates

- Regularly update base Docker images
- Apply security patches
- Rotate credentials and keys
- Review and update IAM policies

## Support and Troubleshooting

### 1. Useful Commands

```bash
# Get infrastructure outputs
cd infrastructure/terraform
terraform output

# Check resource status
aws ecs list-services --cluster dev-book-review-cluster
aws rds describe-db-instances
aws elbv2 describe-load-balancers

# View logs
aws logs describe-log-groups --log-group-name-prefix "/ecs/"
```

### 2. Documentation

- [Terraform Documentation](https://www.terraform.io/docs)
- [AWS ECS Documentation](https://docs.aws.amazon.com/ecs/)
- [AWS RDS Documentation](https://docs.aws.amazon.com/rds/)
- [GitHub Actions Documentation](https://docs.github.com/en/actions)

### 3. Getting Help

- Check CloudWatch logs and metrics
- Review GitHub Actions logs
- Verify AWS service status
- Consult AWS support if needed

## Conclusion

This deployment guide provides a comprehensive approach to deploying and managing the Book Review Platform. The infrastructure is designed to be scalable, secure, and maintainable, with automated CI/CD pipelines for reliable deployments.

For additional support or questions, please refer to the project documentation or create an issue in the repository.
