# Bootstrap: se aplica desde una laptop con credenciales de admin.
# Backend en backend.tf (S3, key bootstrap/terraform.tfstate).
terraform {
  required_version = ">= 1.10"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }
}

provider "aws" {
  region = var.aws_region

  default_tags {
    tags = {
      Project   = "orderflow"
      ManagedBy = "terraform"
      Stack     = "bootstrap"
    }
  }
}
