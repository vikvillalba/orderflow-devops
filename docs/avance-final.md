# Avance final: CD de Lambda con Terraform, Minikube y observabilidad

## 1. Identificación

- Equipo: Programitos
- Integrantes:
    - Juan Pablo Heras Carrazco (`juanpabloheras`)
    - Pedro Morales Esquer (`pedroesquer`)
    - Victoria Isabel Villalba Beltrán (`vikvillalba`)
    - Pablo Emilio Zamora Gámez (`pablozg12`)
- Proyecto: Orderflow
- Repositorio: https://github.com/vikvillalba/orderflow-devops

> 📸 Las capturas van en `docs/capturas/avance-final/` con el nombre que indica la tabla de evidencias.

## 2. Entregables y responsables

| #  | Entregable                                                          | Responsable(s)                                                                           | PR                 | Estado      |
|----|---------------------------------------------------------------------|------------------------------------------------------------------------------------------|--------------------|-------------|
| 1  | `notifications-lambda` creada con Terraform, estado en S3           | Pedro (handler), Victoria (`infra/`), Juan Pablo y Pedro (ajustes de bootstrap y región) | #13, #15, #16, #17 | ✅           |
| 2  | Pipeline: `plan` en cada PR y `apply` en `main`, con OIDC           | Pedro                                                                                    | #18                | ✅           |
| 3  | `orders-api` en Minikube (Compose + Kompose, 2 réplicas, readiness) | Pablo                                                                                    | #14                | ✅           |
| 4  | Alarma de errores de la Lambda por correo                           | Victoria                                                                                 | #19, #20           | ✅           |
| 4b | 3 consultas de Logs Insights con su resultado                       | _[completar]_                                                                            | _[completar]_      | ⏳ Pendiente |
| 5  | 5 métricas DORA y una mejora                                        | _[completar]_                                                                            | _[completar]_      | ⏳ Pendiente |

### Pull requests del avance

| PR                                                             | Título                                           | Autor                             | Merge por  | Fecha      |
|----------------------------------------------------------------|--------------------------------------------------|-----------------------------------|------------|------------|
| [#13](https://github.com/vikvillalba/orderflow-devops/pull/13) | feat: add notification handler                   | Pedro                             | Victoria   | 2026-12-03 |
| [#14](https://github.com/vikvillalba/orderflow-devops/pull/14) | Orders-api con Minikube                          | Pablo                             | Victoria   | 2026-12-03 |
| [#15](https://github.com/vikvillalba/orderflow-devops/pull/15) | /infra con terraform para lambda                 | Victoria (+ commit de Juan Pablo) | Pedro      | 2026-12-03 |
| [#16](https://github.com/vikvillalba/orderflow-devops/pull/16) | fix: correct Java Lambda handler setting         | Pedro                             | Pedro      | 2026-12-03 |
| [#17](https://github.com/vikvillalba/orderflow-devops/pull/17) | fix: align Lambda with state bucket region       | Pedro                             | Pedro      | 2026-12-03 |
| [#18](https://github.com/vikvillalba/orderflow-devops/pull/18) | ci: add Terraform plan and apply workflow        | Pedro                             | Juan Pablo | 2026-12-05 |
| [#19](https://github.com/vikvillalba/orderflow-devops/pull/19) | Alarma SNS para errores de tráfico               | Victoria                          | Pablo      | 2026-12-06 |
| [#20](https://github.com/vikvillalba/orderflow-devops/pull/20) | fix: limpiar alarm_email para la suscripción SNS | Victoria                          | Pablo      | 2026-12-06 |

Ninguna persona hizo merge de su propio PR, salvo Pedro en los fixes #16 y #17.

## 3. Evidencias

| #  | Entregable                     | Captura                       | Qué debe mostrar                                                                                                          |
|----|--------------------------------|-------------------------------|---------------------------------------------------------------------------------------------------------------------------|
| 1  | Lambda con Terraform + S3      | `01-s3-bucket-estado.png`     | Bucket `orderflow-tfstate-978446946336` con `bootstrap/terraform.tfstate` y `lambda/terraform.tfstate`                     |
| 1  | Lambda con Terraform + S3      | `02-lambda-consola.png`       | `notifications-lambda` en Ohio: runtime Java 21, handler y tag `ManagedBy = terraform`                                     |
| 1  | Lambda con Terraform + S3      | `03-lambda-test.png`          | Prueba con `{"orderId":"1001","customerId":"c-42"}` y respuesta exitosa                                                    |
| 2  | Pipeline plan/apply con OIDC   | `04-pr-plan.png`              | Check *Terraform plan / apply* en verde en un PR, con el log de `Plan: …` y el paso *apply* en *skipped*                    |
| 2  | Pipeline plan/apply con OIDC   | `05-apply-main.png`           | Run en `main` con `Apply complete!` ([run](https://github.com/vikvillalba/orderflow-devops/actions/runs/47695747591))        |
| 2  | Pipeline plan/apply con OIDC   | `06-oidc-rol.png`             | IAM → rol `github-actions-orderflow` → *Trust relationships* con `token.actions.githubusercontent.com` y el repo            |
| 2  | Pipeline plan/apply con OIDC   | `07-sin-access-keys.png`      | Secrets de Actions sin `AWS_ACCESS_KEY_ID` ni `AWS_SECRET_ACCESS_KEY`                                                       |
| 3  | orders-api en Minikube         | `08-kompose-convert.png`      | `kompose convert -f docker-compose.yml --replicas 2 …` generando los manifiestos                                            |
| 3  | orders-api en Minikube         | `09-kubectl-get.png`          | `kubectl get deployments,pods,services` con `orders-api 2/2` y dos pods `READY 1/1`                                         |
| 3  | orders-api en Minikube         | `10-readiness.png`            | `kubectl describe pod` con `Readiness: http-get http://:8080/actuator/health`                                              |
| 3  | orders-api en Minikube         | `11-health.png`               | `port-forward` y respuesta `UP` de `/actuator/health`                                                                       |
| 4  | Alarma de errores por correo   | <img src="capturas/avance-final/alarma2.PNG" width="220"> | Correo *AWS Notification – Subscription Confirmation* que llegó tras el `apply` de #20, para el tópico `notifications-lambda-errors` |
| 4  | Alarma de errores por correo   | <img src="capturas/avance-final/suscripcion_mail.PNG" width="220"> | Página *Subscription confirmed!* de SNS: la suscripción por correo quedó activa |
| 4  | Alarma de errores por correo   | `13-traffic-workflow.png` _(pendiente)_ | Resumen del run *Observability traffic* ([run](https://github.com/vikvillalba/orderflow-devops/actions/runs/47695920355)) |
| 4  | Alarma de errores por correo   | <img src="capturas/avance-final/alarma1.PNG" width="220"> | Correo `ALARM: "notifications-lambda-errors" in US East (Ohio)`: 5 errores a las 20:11 UTC superaron el umbral (0) |
| 4  | Alarma de errores por correo   | `14-alarma-en-alarm.png` _(opcional)_ | CloudWatch → Alarms → `notifications-lambda-errors` con la gráfica del pico de errores |
| 4b | Logs Insights                  | `16-logs-insights-q1.png`     | Consulta 1 (errores por intervalo) con su resultado y rango de tiempo                                                       |
| 4b | Logs Insights                  | `17-logs-insights-q2.png`     | Consulta 2 (duración promedio, p95 y máxima) con su resultado                                                               |
| 4b | Logs Insights                  | `18-logs-insights-q3.png`     | Consulta 3 (cold starts y memoria) con su resultado                                                                         |
| 5  | Métricas DORA                  | `19-actions-historial.png`    | Actions → *Infrastructure* en `main` con runs exitosos y fallidos (base para calcular las métricas)                        |
