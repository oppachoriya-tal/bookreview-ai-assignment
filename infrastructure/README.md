# Book Review Platform Infrastructure

This directory contains the Terraform infrastructure code and CI/CD pipelines for the Book Review Platform.

## Architecture Overview

The infrastructure is designed to run on AWS using the following services:

- **ECS Fargate** - Container orchestration for frontend and backend services
- **Application Load Balancer (ALB)** - Traffic distribution and SSL termination
- **RDS PostgreSQL** - Primary database for the application
- **ElastiCache Redis** - Session storage and caching
- **VPC** - Isolated network environment
- **CloudWatch** - Monitoring and logging
- **ACM** - SSL certificate management

## Directory Structure

```
infrastructure/
├── terraform/                 # Terraform configuration files
│   ├── main.tf               # Main Terraform configuration
│   ├── variables.tf          # Variable definitions
│   ├── outputs.tf            # Output values
│   ├── providers.tf          # Provider configuration
│   ├── vpc.tf                # VPC and networking
│   ├── database.tf           # RDS and ElastiCache
│   ├── ecs.tf                # ECS cluster and services
│   ├── alb.tf                # Application Load Balancer
│   ├── security.tf           # Security groups and IAM
│   └── monitoring.tf         # CloudWatch and logging
├── .github/                   # GitHub Actions workflows
│   ├── workflows/
│   │   ├── infrastructure.yml # Infrastructure deployment
│   │   └── deploy.yml        # Application deployment
├── scripts/                   # Deployment and utility scripts
└── README.md                  # This file
```

## Prerequisites

1. **AWS CLI** configured with appropriate credentials
2. **Terraform** version >= 1.0
3. **GitHub** repository with Actions enabled
4. **AWS S3 bucket** for Terraform state storage
5. **DynamoDB table** for Terraform state locking

## Quick Start

### 1. Initialize Terraform

```bash
cd infrastructure/terraform
terraform init
```

### 2. Configure Variables

Copy `terraform.tfvars.example` to `terraform.tfvars` and update the values:

```bash
cp terraform.tfvars.example terraform.tfvars
# Edit terraform.tfvars with your values
```

### 3. Plan and Apply

```bash
terraform plan
terraform apply
```

## Environment Variables

The following environment variables need to be set in GitHub Secrets:

- `AWS_ACCESS_KEY_ID` - AWS access key
- `AWS_SECRET_ACCESS_KEY` - AWS secret key
- `AWS_REGION` - AWS region (e.g., us-east-1)
- `TF_VAR_db_password` - Database password
- `TF_VAR_db_username` - Database username
- `TF_VAR_redis_password` - Redis password

## Deployment Process

### Infrastructure Deployment

1. **Manual Trigger**: Run the `infrastructure` workflow manually
2. **Automatic**: Runs on push to `main` branch in `infrastructure/` directory

### Application Deployment

1. **Manual Trigger**: Run the `deploy` workflow manually
2. **Automatic**: Runs on push to `main` branch in application directories

## Cost Estimation

Estimated monthly costs for the infrastructure:

- **ECS Fargate**: ~$50-100 (depending on usage)
- **RDS PostgreSQL**: ~$30-50
- **ElastiCache Redis**: ~$20-30
- **ALB**: ~$20-30
- **Data Transfer**: ~$10-20
- **Total**: ~$130-230/month

## Security Features

- **VPC Isolation**: Services run in private subnets
- **Security Groups**: Restrictive access controls
- **IAM Roles**: Least privilege access
- **SSL/TLS**: End-to-end encryption
- **Secrets Management**: Secure credential storage

## Monitoring and Alerting

- **CloudWatch Logs**: Centralized logging
- **CloudWatch Metrics**: Performance monitoring
- **CloudWatch Alarms**: Automated alerting
- **Health Checks**: Application health monitoring

## Troubleshooting

### Common Issues

1. **ECS Service Not Starting**: Check CloudWatch logs and ECS events
2. **Database Connection Issues**: Verify security groups and credentials
3. **ALB Health Check Failures**: Check application health endpoint

### Useful Commands

```bash
# Check ECS service status
aws ecs describe-services --cluster book-review-cluster --services book-review-backend

# View CloudWatch logs
aws logs tail /ecs/book-review-backend --follow

# Check ALB target health
aws elbv2 describe-target-health --target-group-arn <target-group-arn>
```

## Support

For infrastructure-related issues, check:
1. CloudWatch logs and metrics
2. ECS service events
3. ALB access logs
4. Terraform state and outputs
