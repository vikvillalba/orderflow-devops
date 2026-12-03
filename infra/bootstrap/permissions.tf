# Permisos mínimos del rol del pipeline: solo recursos "notifications-*"
# y el bucket del estado. Si un apply falla con AccessDenied, agregar aquí
# la acción exacta que nombra el error (no abrir con "*").
locals {
  account = data.aws_caller_identity.current.account_id
  region  = var.aws_region
}

data "aws_iam_policy_document" "pipeline" {
  # Estado remoto (incluye el archivo .tflock de use_lockfile)
  statement {
    sid       = "StateBucketList"
    actions   = ["s3:ListBucket"]
    resources = [aws_s3_bucket.tfstate.arn]
  }

  statement {
    sid       = "StateObjects"
    actions   = ["s3:GetObject", "s3:PutObject", "s3:DeleteObject"]
    resources = ["${aws_s3_bucket.tfstate.arn}/*"]
  }

  # La función Lambda
  statement {
    sid       = "LambdaFunction"
    actions   = ["lambda:*"]
    resources = ["arn:aws:lambda:${local.region}:${local.account}:function:notifications-*"]
  }

  # Rol de ejecución de la Lambda
  statement {
    sid = "LambdaExecutionRole"
    actions = [
      "iam:CreateRole",
      "iam:DeleteRole",
      "iam:GetRole",
      "iam:TagRole",
      "iam:UntagRole",
      "iam:UpdateAssumeRolePolicy",
      "iam:AttachRolePolicy",
      "iam:DetachRolePolicy",
      "iam:ListAttachedRolePolicies",
      "iam:ListRolePolicies",
      "iam:ListInstanceProfilesForRole",
      "iam:PassRole",
    ]
    resources = ["arn:aws:iam::${local.account}:role/notifications-*"]
  }

  # Log group de la Lambda
  statement {
    sid       = "LogsDescribe"
    actions   = ["logs:DescribeLogGroups"]
    resources = ["*"]
  }

  statement {
    sid       = "LogsLambdaGroup"
    actions   = ["logs:*"]
    resources = ["arn:aws:logs:${local.region}:${local.account}:log-group:/aws/lambda/notifications-*"]
  }

  # Alarma de errores
  statement {
    sid = "CloudWatchAlarms"
    actions = [
      "cloudwatch:PutMetricAlarm",
      "cloudwatch:DeleteAlarms",
      "cloudwatch:DescribeAlarms",
      "cloudwatch:ListTagsForResource",
      "cloudwatch:TagResource",
      "cloudwatch:UntagResource",
    ]
    resources = ["*"]
  }

  # Topic SNS de la alarma
  statement {
    sid       = "AlarmTopic"
    actions   = ["sns:*"]
    resources = ["arn:aws:sns:${local.region}:${local.account}:notifications-*"]
  }
}

resource "aws_iam_role_policy" "pipeline" {
  name   = "orderflow-pipeline"
  role   = data.aws_iam_role.pipeline.name
  policy = data.aws_iam_policy_document.pipeline.json
}
