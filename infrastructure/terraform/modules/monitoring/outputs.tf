# Monitoring Module Outputs

output "dashboard_name" {
  description = "CloudWatch dashboard name"
  value       = aws_cloudwatch_dashboard.main.dashboard_name
}

output "dashboard_arn" {
  description = "CloudWatch dashboard ARN"
  value       = aws_cloudwatch_dashboard.main.dashboard_arn
}

output "alarm_arns" {
  description = "CloudWatch alarm ARNs"
  value = {
    ecs_cpu_high        = aws_cloudwatch_metric_alarm.ecs_cpu_high.arn
    ecs_memory_high     = aws_cloudwatch_metric_alarm.ecs_memory_high.arn
    rds_cpu_high        = aws_cloudwatch_metric_alarm.rds_cpu_high.arn
    rds_connections_high = aws_cloudwatch_metric_alarm.rds_connections_high.arn
    alb_5xx_high        = aws_cloudwatch_metric_alarm.alb_5xx_high.arn
  }
}

output "sns_topic_arn" {
  description = "SNS topic ARN for alerts"
  value       = aws_sns_topic.alerts.arn
}

output "log_group_names" {
  description = "CloudWatch log group names"
  value = {
    backend  = "/ecs/${var.backend_service_name}"
    frontend = "/ecs/${var.frontend_service_name}"
  }
}

output "query_definition_names" {
  description = "CloudWatch Log Insights query definition names"
  value = [
    aws_cloudwatch_query_definition.ecs_errors.name,
    aws_cloudwatch_query_definition.api_performance.name
  ]
}
