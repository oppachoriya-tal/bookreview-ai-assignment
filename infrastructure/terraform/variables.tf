# Book Review Platform Infrastructure Variables

variable "aws_region" {
  description = "AWS region to deploy resources"
  type        = string
  default     = "us-east-1"
}

variable "environment" {
  description = "Environment name (dev, staging, prod)"
  type        = string
  default     = "dev"
  
  validation {
    condition     = contains(["dev", "staging", "prod"], var.environment)
    error_message = "Environment must be one of: dev, staging, prod."
  }
}

# VPC Configuration
variable "vpc_cidr" {
  description = "CIDR block for VPC"
  type        = string
  default     = "10.0.0.0/16"
}

variable "availability_zones" {
  description = "Availability zones to use"
  type        = list(string)
  default     = ["us-east-1a", "us-east-1b"]
}

variable "public_subnet_cidrs" {
  description = "CIDR blocks for public subnets"
  type        = list(string)
  default     = ["10.0.1.0/24", "10.0.2.0/24"]
}

variable "private_subnet_cidrs" {
  description = "CIDR blocks for private subnets"
  type        = list(string)
  default     = ["10.0.10.0/24", "10.0.11.0/24"]
}

variable "database_subnet_cidrs" {
  description = "CIDR blocks for database subnets"
  type        = list(string)
  default     = ["10.0.20.0/24", "10.0.21.0/24"]
}

# Database Configuration
variable "db_username" {
  description = "Database master username"
  type        = string
  sensitive   = true
}

variable "db_password" {
  description = "Database master password"
  type        = string
  sensitive   = true
}

variable "db_instance_class" {
  description = "RDS instance class"
  type        = string
  default     = "db.t3.micro"
}

variable "db_allocated_storage" {
  description = "RDS allocated storage in GB"
  type        = number
  default     = 20
}

variable "db_name" {
  description = "Database name"
  type        = string
  default     = "bookreview"
}

# Redis Configuration
variable "redis_password" {
  description = "Redis password"
  type        = string
  sensitive   = true
}

variable "redis_node_type" {
  description = "ElastiCache node type"
  type        = string
  default     = "cache.t3.micro"
}

# ECS Configuration
variable "backend_image" {
  description = "Backend Docker image URI"
  type        = string
  default     = "book-review-backend:latest"
}

variable "frontend_image" {
  description = "Frontend Docker image URI"
  type        = string
  default     = "book-review-frontend:latest"
}

variable "backend_cpu" {
  description = "Backend service CPU units"
  type        = number
  default     = 256
}

variable "backend_memory" {
  description = "Backend service memory in MiB"
  type        = number
  default     = 512
}

variable "frontend_cpu" {
  description = "Frontend service CPU units"
  type        = number
  default     = 256
}

variable "frontend_memory" {
  description = "Frontend service memory in MiB"
  type        = number
  default     = 512
}

variable "backend_desired_count" {
  description = "Backend service desired task count"
  type        = number
  default     = 2
}

variable "frontend_desired_count" {
  description = "Frontend service desired task count"
  type        = number
  default     = 2
}

# Load Balancer Configuration
variable "domain_name" {
  description = "Domain name for the application"
  type        = string
  default     = "bookreview.example.com"
}

variable "certificate_arn" {
  description = "ACM certificate ARN for HTTPS"
  type        = string
  default     = ""
}

# Monitoring Configuration
variable "enable_monitoring" {
  description = "Enable CloudWatch monitoring and alerting"
  type        = bool
  default     = true
}

variable "enable_logging" {
  description = "Enable CloudWatch logging"
  type        = bool
  default     = true
}

# Tags
variable "common_tags" {
  description = "Common tags to apply to all resources"
  type        = map(string)
  default = {
    Project     = "book-review-platform"
    ManagedBy   = "terraform"
    Owner       = "devops-team"
  }
}
