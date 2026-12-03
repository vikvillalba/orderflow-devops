data "aws_caller_identity" "current" {}

# El rol de OIDC ya existe (se creó en la consola); aquí solo se lee.
data "aws_iam_role" "pipeline" {
  name = var.pipeline_role_name
}

# --- Bucket del estado remoto de infra/lambda ---
resource "aws_s3_bucket" "tfstate" {
  bucket = var.state_bucket_name

  # Guarda el estado de bootstrap y de lambda: nunca destruirlo con Terraform.
  lifecycle {
    prevent_destroy = true
  }
}

resource "aws_s3_bucket_versioning" "tfstate" {
  bucket = aws_s3_bucket.tfstate.id

  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_public_access_block" "tfstate" {
  bucket = aws_s3_bucket.tfstate.id

  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}
