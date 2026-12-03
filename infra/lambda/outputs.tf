output "function_name" {
  value = aws_lambda_function.notifications.function_name
}

output "function_arn" {
  value = aws_lambda_function.notifications.arn
}

output "log_group" {
  value = aws_cloudwatch_log_group.lambda.name
}

output "alarm_name" {
  value = aws_cloudwatch_metric_alarm.lambda_errors.alarm_name
}

output "alarm_topic_arn" {
  value = aws_sns_topic.lambda_errors.arn
}
