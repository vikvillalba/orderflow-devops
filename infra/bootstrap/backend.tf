# El estado del bootstrap vive en el mismo bucket que crea, bajo otra key.
# Primera ejecución (el bucket aún no existe): ver infra/README.md, paso 1.
#   terraform init -backend-config="bucket=<state_bucket>"
terraform {
  backend "s3" {
    key          = "bootstrap/terraform.tfstate"
    region       = "us-east-2"
    encrypt      = true
    use_lockfile = true
  }
}
