terraform {
  required_version = ">= 1.10"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }

  # Estado remoto en S3 con lock nativo (sin DynamoDB).
  # El bucket se pasa en el init para no fijar el ID de la cuenta en el repo:
  #   terraform init -backend-config="bucket=<state_bucket>"
  backend "s3" {
    key          = "lambda/terraform.tfstate"
    region       = "us-east-2"
    encrypt      = true
    use_lockfile = true
  }
}

provider "aws" {
  region = var.aws_region

  default_tags {
    tags = {
      Project   = "orderflow"
      ManagedBy = "terraform"
      Stack     = "notifications-lambda"
    }
  }
}
