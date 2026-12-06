# Alarma: cualquier error de la Lambda en un minuto pasa a ALARM.
resource "aws_sns_topic" "lambda_errors" {
  name = "${var.function_name}-errors"
}

# trimspace: la variable de GitHub puede traer saltos de línea al final (\r\n)
# y SNS rechaza el correo con "Invalid parameter: Email address".
locals {
  alarm_email = trimspace(var.alarm_email)
}

resource "aws_sns_topic_subscription" "email" {
  count     = local.alarm_email == "" ? 0 : 1
  topic_arn = aws_sns_topic.lambda_errors.arn
  protocol  = "email"
  endpoint  = local.alarm_email
}

resource "aws_cloudwatch_metric_alarm" "lambda_errors" {
  alarm_name        = "${var.function_name}-errors"
  alarm_description = "La Lambda ${var.function_name} devolvió al menos un error en 1 minuto."

  namespace   = "AWS/Lambda"
  metric_name = "Errors"
  dimensions = {
    FunctionName = aws_lambda_function.notifications.function_name
  }

  statistic           = "Sum"
  period              = 60
  evaluation_periods  = 1
  threshold           = 0
  comparison_operator = "GreaterThanThreshold"
  treat_missing_data  = "notBreaching"

  alarm_actions = [aws_sns_topic.lambda_errors.arn]
  ok_actions    = [aws_sns_topic.lambda_errors.arn]
}
