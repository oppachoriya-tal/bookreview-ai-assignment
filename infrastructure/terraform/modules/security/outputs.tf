# Security Module Outputs

output "alb_security_group_id" {
  description = "ALB security group ID"
  value       = aws_security_group.alb.id
}

output "ecs_security_group_id" {
  description = "ECS security group ID"
  value       = aws_security_group.ecs.id
}

output "database_security_group_id" {
  description = "Database security group ID"
  value       = aws_security_group.database.id
}

output "security_group_ids" {
  description = "All security group IDs"
  value = {
    alb      = aws_security_group.alb.id
    ecs      = aws_security_group.ecs.id
    database = aws_security_group.database.id
  }
}

output "ecs_task_execution_role_arn" {
  description = "ECS task execution role ARN"
  value       = aws_iam_role.ecs_task_execution.arn
}

output "ecs_task_role_arn" {
  description = "ECS task role ARN"
  value       = aws_iam_role.ecs_task.arn
}

output "ecs_service_role_arn" {
  description = "ECS service role ARN"
  value       = aws_iam_role.ecs_service.arn
}
