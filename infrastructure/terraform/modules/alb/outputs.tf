# ALB Module Outputs

output "alb_id" {
  description = "Application Load Balancer ID"
  value       = aws_lb.main.id
}

output "alb_arn" {
  description = "Application Load Balancer ARN"
  value       = aws_lb.main.arn
}

output "alb_dns_name" {
  description = "Application Load Balancer DNS name"
  value       = aws_lb.main.dns_name
}

output "alb_zone_id" {
  description = "Application Load Balancer zone ID"
  value       = aws_lb.main.zone_id
}

output "backend_target_group_arn" {
  description = "Backend target group ARN"
  value       = aws_lb_target_group.backend.arn
}

output "frontend_target_group_arn" {
  description = "Frontend target group ARN"
  value       = aws_lb_target_group.frontend.arn
}

output "backend_target_group_name" {
  description = "Backend target group name"
  value       = aws_lb_target_group.backend.name
}

output "frontend_target_group_name" {
  description = "Frontend target group name"
  value       = aws_lb_target_group.frontend.name
}

output "alb_logs_bucket_name" {
  description = "ALB logs S3 bucket name"
  value       = aws_s3_bucket.alb_logs.bucket
}

output "certificate_arn" {
  description = "ACM certificate ARN"
  value       = var.certificate_arn != "" ? var.certificate_arn : aws_acm_certificate.main[0].arn
}
