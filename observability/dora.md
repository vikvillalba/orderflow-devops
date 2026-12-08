# Métricas DORA de OrderFlow

## Alcance y definiciones

- **Servicio observado:** `notifications-lambda` y su infraestructura en AWS Ohio (`us-east-2`): Lambda, tópico SNS, suscripción por correo y alarma de CloudWatch, todo en `infra/lambda`.
- **Pipeline de despliegue:** [`.github/workflows/infra.yml`](../.github/workflows/infra.yml). En `pull_request` ejecuta `terraform plan`; en cada `push` a `main` ejecuta `terraform apply -auto-approve`. Cada run en `main` es un intento de despliegue a producción.
- **Ventana:** del 5-dic-2026 13:21 al 7-dic-2026 19:04 (hora local UTC−07:00). Cubre todos los runs en `main` desde que existe el workflow (run #2) hasta el último (run #11).
- **Cambio del servicio:** commit que modifica `infra/`, `notifications-lambda/` o el workflow de infraestructura. Los merges que solo cambian documentación también disparan el workflow, pero no cambian el servicio. Se reportan aparte y no entran en el cálculo de las métricas.
- **Fuente de tiempos:** inicio, fin y resultado de cada run, tomados de la API de GitHub Actions; hora del commit tomada de Git. Ya no se usan merges como aproximación.

DORA define cinco métricas: frecuencia de despliegue, tiempo de entrega del cambio, tasa de fallos de cambio, tiempo de recuperación de un despliegue fallido y tasa de retrabajo de despliegue. Se miden por servicio y sirven para ver la tendencia propia, no para compararse de forma aislada. [Guía de métricas DORA](https://dora.dev/guides/dora-metrics/)

## Datos: runs de *Infrastructure* en `main`

| Run | Merge | Cambia el servicio | Inicio -> fin (UTC−07:00) | Resultado |
|---|---|---|---|---|
| [#2](https://github.com/vikvillalba/orderflow-devops/actions/runs/47564904320) | PR #18 `51ca0e2`: workflow de plan/apply | Sí | 5-dic 13:21:16 -> 13:22:28 | Éxito |
| [#4](https://github.com/vikvillalba/orderflow-devops/actions/runs/47692954222) | PR #19 `807daaa`: pasa `ALARM_EMAIL` a Terraform para activar la suscripción por correo | Sí | 6-dic 12:41:11 -> 12:41:48 | Falla en `Terraform apply` |
| [#6](https://github.com/vikvillalba/orderflow-devops/actions/runs/47695747591) | PR #20 `9768b2b`: `trimspace` + validación de `alarm_email` | Sí (corrección) | 6-dic 13:08:31 -> 13:09:20 | Éxito |
| [#9](https://github.com/vikvillalba/orderflow-devops/actions/runs/47737220030) | PR #22 `7fcda66`: reporte de avance final | No (solo docs) | 6-dic 19:40:45 -> 19:41:24 | Éxito (apply sin cambios) |
| [#11](https://github.com/vikvillalba/orderflow-devops/actions/runs/47967718442) | PR #23 `fc91b0f`: consultas de logs | No (solo docs) | 7-dic 19:03:42 -> 19:04:05 | Falla en `Build Lambda deployment package`, antes del apply |

**Causa del fallo del run #4**, según el commit `3001e81`: la variable `ALARM_EMAIL` de GitHub traía un `\r\n` al final y SNS rechazó la suscripción con `Invalid parameter: Email address`. El `plan` del PR (run #3) pasó porque no llama a SNS, así que el error solo apareció al aplicar en `main`. La alarma quedó sin destinatario de correo hasta el run #6.

## Resultado

| Métrica | Resultado | Cálculo |
|---|---:|---|
| Frecuencia de despliegue | **2 despliegues exitosos en 3 días** (≈ 0.7/día, a demanda) | Hubo 3 intentos que cambiaban el servicio (#2, #4, #6) y 2 terminaron bien (#2 y #6). Los runs #9 y #11 no se cuentan porque no cambiaban el servicio. |
| Tiempo de entrega del cambio | **Mediana: 23 h 23 min** (n=3) | Del commit al fin del run exitoso que lo llevó a producción. PR #18 `2a63c76`: 3-dic 15:20:55 -> 5-dic 13:22:28 = 46 h 01 min. PR #19 `30bb9bf`: 5-dic 13:46:17 -> 6-dic 13:09:20 = 23 h 23 min (llegó a producción con el run #6 porque el #4 falló). PR #20 `3001e81`: 13:04:57 -> 13:09:20 = 4 min 23 s. |
| Tasa de fallos de cambio | **1/3 = 33%** | El run #4 falló en producción y requirió intervención inmediata (PR #20). |
| Tiempo de recuperación de un despliegue fallido | **27 min 32 s** | Del fin del run fallido #4 (12:41:48) al fin del run exitoso #6 (13:09:20). |
| Tasa de retrabajo de despliegue | **1/3 = 33%** | El run #6 fue un despliegue no planeado, hecho para corregir el fallo del #4. |

### Lectura

- El tiempo de entrega está dominado por la espera de revisión y merge: el PR #19 pasó casi 23 h abierto. El pipeline tarda menos de 1.5 min por run, así que no es el cuello de botella.
- La recuperación fue rápida (menos de 30 min), pero el fallo solo se detectó en el `apply` de `main`, es decir, ya en producción.
- **Run #11 abierto:** el merge del PR #23 falló al compilar el paquete de la Lambda, aunque el run del PR (#10) con el mismo código había pasado. No llegó al `apply` ni cambió producción, por eso no se cuenta como fallo de cambio. Aun así, deja `main` en rojo por un cambio que solo era documentación. Si se contara, la tasa de fallos subiría a 2/4 = 50%. Hay que revisar su log y volver a ejecutarlo.

## Mejora propuesta: ejecutar el pipeline de infraestructura solo cuando cambia la infraestructura

**Problema observado:** `infra.yml` no filtra rutas, así que cada push a `main` compila la Lambda y ejecuta `terraform apply`, aunque solo cambie un `.md`. En la ventana, 2 de los 5 despliegues a producción (#9 y #11) no cambiaban nada del servicio. Uno de ellos (#11) falló y dejó `main` en rojo. Además, estos runs mezclan despliegues reales con runs sin cambios, y eso obliga a clasificarlos a mano para calcular DORA.

**Cambio:** agregar un filtro `paths` a los dos disparadores del workflow:

```yaml
on:
  pull_request:
    branches: [main]
    paths:
      - 'infra/**'
      - 'notifications-lambda/**'
      - 'pom.xml'
      - 'mvnw'
      - '.mvn/**'
      - '.github/workflows/infra.yml'
  push:
    branches: [main]
    paths:
      - 'infra/**'
      - 'notifications-lambda/**'
      - 'pom.xml'
      - 'mvnw'
      - '.mvn/**'
      - '.github/workflows/infra.yml'
```

**Efecto esperado y cómo medirlo:**
- Ningún run de *Infrastructure* por cambios de documentación: menos ruido, menos `apply` innecesarios en producción y menos fallos ajenos al servicio. Meta: 0 runs sin cambios de servicio en la siguiente ventana.
- Cada run en `main` pasa a ser un despliegue real del servicio. La frecuencia, la tasa de fallos y el retrabajo se pueden calcular directo desde el historial de Actions, sin clasificar a mano.
- Se repite la medición en la siguiente ventana con el mismo método para comparar.

## Limitaciones

- La muestra es pequeña (3 cambios del servicio), así que esto es una línea base, no una tendencia.
- Las métricas miden el despliegue de infraestructura con Terraform. El runtime de la Lambda (errores, latencia) se observa con las [consultas de logs](./queries.md) y la alarma de CloudWatch, no con estas métricas.

## Fuentes

- [Historial del workflow *Infrastructure*](https://github.com/vikvillalba/orderflow-devops/actions/workflows/infra.yml) y API pública: `GET /repos/vikvillalba/orderflow-devops/actions/workflows/infra.yml/runs` y `/actions/runs/{id}/jobs` (resultado por paso), consultadas el 7-dic-2026.
- [PR #18](https://github.com/vikvillalba/orderflow-devops/pull/18), [PR #19](https://github.com/vikvillalba/orderflow-devops/pull/19), [PR #20](https://github.com/vikvillalba/orderflow-devops/pull/20), [PR #22](https://github.com/vikvillalba/orderflow-devops/pull/22) y [PR #23](https://github.com/vikvillalba/orderflow-devops/pull/23).
- Historial Git de `main`: `2a63c76` -> `51ca0e2`; `30bb9bf` -> `807daaa`; `3001e81` -> `9768b2b`.
- [Reporte del avance final](../docs/avance-final.md): evidencia de la alarma y de la suscripción confirmada por correo.
