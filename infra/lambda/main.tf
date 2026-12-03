locals {
  # Generado por: ./mvnw -pl notifications-lambda -am package
  jar_path = "${path.module}/../../notifications-lambda/target/notifications-lambda.jar"
  handler  = "mx.edu.orderflow.notifications.NotificationHandler::handleRequest"
}

# --- Rol de ejecución de la Lambda ---
data "aws_iam_policy_document" "lambda_assume" {
  statement {
    actions = ["sts:AssumeRole"]

    principals {
      type        = "Service"
      identifiers = ["lambda.amazonaws.com"]
    }
  }
}

resource "aws_iam_role" "lambda_exec" {
  name               = "${var.function_name}-exec"
  assume_role_policy = data.aws_iam_policy_document.lambda_assume.json
}

resource "aws_iam_role_policy_attachment" "lambda_logs" {
  role       = aws_iam_role.lambda_exec.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole"
}

# --- Logs (se crea antes que la función para controlar la retención) ---
resource "aws_cloudwatch_log_group" "lambda" {
  name              = "/aws/lambda/${var.function_name}"
  retention_in_days = var.log_retention_days
}

# --- Función ---
resource "aws_lambda_function" "notifications" {
  function_name = var.function_name
  role          = aws_iam_role.lambda_exec.arn
  handler       = local.handler
  runtime       = "java21"
  architectures = ["x86_64"]
  memory_size   = var.memory_size
  timeout       = var.timeout

  filename         = local.jar_path
  source_code_hash = filebase64sha256(local.jar_path)

  # Logs en JSON: facilita las consultas de Logs Insights
  logging_config {
    log_format = "JSON"
    log_group  = aws_cloudwatch_log_group.lambda.name
  }

  depends_on = [
    aws_iam_role_policy_attachment.lambda_logs,
    aws_cloudwatch_log_group.lambda,
  ]
}
