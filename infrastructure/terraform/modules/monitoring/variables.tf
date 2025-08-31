# Monitoring Module Variables

variable "environment" {
  description = "Environment name"
  type        = string
}

variable "vpc_id" {
  description = "VPC ID"
  type        = string
}

variable "cluster_name" {
  description = "ECS cluster name"
  type        = string
}

variable "backend_service_name" {
  description = "Backend service name"
  type        = string
}

variable "frontend_service_name" {
  description = "Frontend service name"
  type        = string
}

variable "alb_name" {
  description = "ALB name"
  type        = string
}

variable "backend_target_group_name" {
  description = "Backend target group name"
  type        = string
}

variable "db_identifier" {
  description = "RDS database identifier"
  type        = string
}

variable "redis_cluster_id" {
  description = "ElastiCache Redis cluster ID"
  type        = string
}

variable "alert_email" {
  description = "Email address for alerts"
  type        = string
  default     = ""
}

variable "common_tags" {
  description = "Common tags to apply to all resources"
  type        = map(string)
  default     = {}
}
