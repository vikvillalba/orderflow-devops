variable "aws_region" {
  description = "Región de AWS donde viven el bucket del estado y la Lambda."
  type        = string
  default     = "us-east-2"
}

variable "state_bucket_name" {
  description = "Nombre global único del bucket del estado, ej. orderflow-tfstate-<id-de-cuenta>."
  type        = string
}

variable "pipeline_role_name" {
  description = "Rol de GitHub Actions creado en la consola al configurar OIDC."
  type        = string
  default     = "github-actions-orderflow"
}
