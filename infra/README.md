# infra/

Infraestructura de `notifications-lambda` con Terraform. Dos stacks:

| Stack        | Qué crea                                                       | Quién lo aplica                                      | Estado                 |
|--------------|----------------------------------------------------------------|------------------------------------------------------|------------------------|
| `bootstrap/` | Bucket S3 del estado + permisos del rol `orderflow-gh-actions` | Una persona, una sola vez, con credenciales de admin | S3: `bootstrap/terraform.tfstate` |
| `lambda/`    | Rol de ejecución, función, log group, alarma de errores + SNS  | El pipeline (plan en PR, apply en `main`)            | S3: `lambda/terraform.tfstate`    |

Los dos estados viven en el mismo bucket, con lock nativo de S3 (`use_lockfile`, sin DynamoDB). Ningún `.tfstate` se commitea.

El rol de OIDC (`orderflow-gh-actions`) ya existe: se creó en la consola. `bootstrap/` solo le agrega permisos.

## 1. Bootstrap

### Primera vez (el bucket todavía no existe)

El estado del bootstrap va en el bucket que el propio bootstrap crea, así que la primera ejecución usa estado local y después lo migra a S3:

```bash
cd infra/bootstrap
export BUCKET=orderflow-tfstate-978446946336

# a) Apagar el backend S3 y aplicar con estado local
mv backend.tf backend.tf.off
terraform init
terraform apply -var="state_bucket_name=$BUCKET"

# b) Encender el backend y migrar el estado al bucket recién creado
mv backend.tf.off backend.tf
terraform init -migrate-state -backend-config="bucket=$BUCKET"   # responder "yes"

# c) Borrar la copia local: el estado ya está en s3://$BUCKET/bootstrap/terraform.tfstate
rm -f terraform.tfstate terraform.tfstate.backup
terraform output
```

### Cambios posteriores

```bash
cd infra/bootstrap
terraform init -backend-config="bucket=orderflow-tfstate-978446946336"
terraform apply -var="state_bucket_name=orderflow-tfstate-978446946336"
```

El bucket tiene `prevent_destroy`: Terraform se niega a borrarlo porque guarda los dos estados.

## 2. Lambda (local, para probar antes del pipeline)

```bash
./mvnw -B -pl notifications-lambda -am package   # genera target/notifications-lambda.jar
cd infra/lambda
terraform init -backend-config="bucket=orderflow-tfstate-978446946336"
terraform plan
```

Opcional: `-var="alarm_email=equipo@ejemplo.com"` para recibir la alarma por correo (hay que confirmar la suscripción en el correo que llega).

## Probar la función

```bash
aws lambda invoke --function-name notifications-lambda \
  --cli-binary-format raw-in-base64-out \
  --payload '{"orderId":"1001","customerId":"c-42"}' out.json && cat out.json

# Forzar un error (dispara la alarma)
aws lambda invoke --function-name notifications-lambda \
  --cli-binary-format raw-in-base64-out \
  --payload '{"orderId":"","customerId":"c-42"}' out.json
```
