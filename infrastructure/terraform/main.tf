# Book Review Platform Infrastructure
# Main Terraform configuration

terraform {
  required_version = ">= 1.0"
  
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }

  # Backend configuration for state management
  backend "s3" {
    bucket         = "book-review-terraform-state"
    key            = "infrastructure/terraform.tfstate"
    region         = "us-east-1"
    dynamodb_table = "terraform-state-lock"
    encrypt        = true
  }
}

# Configure AWS Provider
provider "aws" {
  region = var.aws_region

  default_tags {
    tags = {
      Project     = "book-review-platform"
      Environment = var.environment
      ManagedBy   = "terraform"
    }
  }
}

# Data sources
data "aws_caller_identity" "current" {}
data "aws_region" "current" {}

# VPC and Networking
module "vpc" {
  source = "./modules/vpc"
  
  environment        = var.environment
  vpc_cidr          = var.vpc_cidr
  azs               = var.availability_zones
  private_subnets   = var.private_subnet_cidrs
  public_subnets    = var.public_subnet_cidrs
  database_subnets  = var.database_subnet_cidrs
}

# Security Groups and IAM
module "security" {
  source = "./modules/security"
  
  environment     = var.environment
  vpc_id         = module.vpc.vpc_id
  vpc_cidr       = var.vpc_cidr
  account_id     = data.aws_caller_identity.current.account_id
}

# Database Layer
module "database" {
  source = "./modules/database"
  
  environment           = var.environment
  vpc_id               = module.vpc.vpc_id
  private_subnet_ids   = module.vpc.private_subnet_ids
  database_subnet_ids  = module.vpc.database_subnet_ids
  security_group_ids   = module.security.security_group_ids
  
  db_username          = var.db_username
  db_password          = var.db_password
  db_instance_class    = var.db_instance_class
  db_allocated_storage = var.db_allocated_storage
  
  redis_password       = var.redis_password
  redis_node_type      = var.redis_node_type
}

# ECS Cluster and Services
module "ecs" {
  source = "./modules/ecs"
  
  environment         = var.environment
  vpc_id             = module.vpc.vpc_id
  private_subnet_ids = module.vpc.private_subnet_ids
  security_group_ids = module.security.security_group_ids
  
  backend_image      = var.backend_image
  frontend_image    = var.frontend_image
  
  db_endpoint       = module.database.db_endpoint
  redis_endpoint    = module.database.redis_endpoint
  
  depends_on = [module.database]
}

# Application Load Balancer
module "alb" {
  source = "./modules/alb"
  
  environment         = var.environment
  vpc_id             = module.vpc.vpc_id
  public_subnet_ids  = module.vpc.public_subnet_ids
  security_group_ids = module.security.security_group_ids
  
  backend_target_group_arn = module.ecs.backend_target_group_arn
  frontend_target_group_arn = module.ecs.frontend_target_group_arn
  
  domain_name = var.domain_name
  certificate_arn = var.certificate_arn
  
  depends_on = [module.ecs]
}

# Monitoring and Logging
module "monitoring" {
  source = "./modules/monitoring"
  
  environment = var.environment
  vpc_id     = module.vpc.vpc_id
  
  backend_service_name  = module.ecs.backend_service_name
  frontend_service_name = module.ecs.frontend_service_name
  
  alb_arn = module.alb.alb_arn
  
  depends_on = [module.ecs, module.alb]
}
