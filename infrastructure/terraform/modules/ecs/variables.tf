# ECS Module Variables

variable "environment" {
  description = "Environment name"
  type        = string
}

variable "vpc_id" {
  description = "VPC ID"
  type        = string
}

variable "private_subnet_ids" {
  description = "Private subnet IDs"
  type        = list(string)
}

variable "security_group_ids" {
  description = "Security group IDs and IAM role ARNs"
  type = object({
    ecs                        = string
    ecs_task_execution_role_arn = string
    ecs_task_role_arn          = string
  })
}

variable "backend_image" {
  description = "Backend Docker image URI"
  type        = string
}

variable "frontend_image" {
  description = "Frontend Docker image URI"
  type        = string
}

variable "db_endpoint" {
  description = "Database endpoint"
  type        = string
}

variable "db_port" {
  description = "Database port"
  type        = number
}

variable "db_name" {
  description = "Database name"
  type        = string
}

variable "redis_endpoint" {
  description = "Redis endpoint"
  type        = string
}

variable "redis_port" {
  description = "Redis port"
  type        = number
}

variable "domain_name" {
  description = "Domain name for the application"
  type        = string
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

variable "backend_target_group_arn" {
  description = "Backend target group ARN"
  type        = string
}

variable "frontend_target_group_arn" {
  description = "Frontend target group ARN"
  type        = string
}

variable "common_tags" {
  description = "Common tags to apply to all resources"
  type        = map(string)
  default     = {}
}
