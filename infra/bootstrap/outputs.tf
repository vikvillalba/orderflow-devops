output "state_bucket" {
  description = "Bucket para el backend de infra/lambda (variable TF_STATE_BUCKET en GitHub)."
  value       = aws_s3_bucket.tfstate.bucket
}

output "pipeline_role_arn" {
  description = "Rol que asume GitHub Actions (variable AWS_ROLE_ARN en GitHub)."
  value       = data.aws_iam_role.pipeline.arn
}
