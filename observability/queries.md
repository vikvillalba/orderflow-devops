# Consultas de CloudWatch Logs Insights / Logs Analytics

## Identificación de errores

**Proposito**: Buscar mensajes que puedan indicar errores y ordernarlos desde errores más recientes.
```
SOURCE "arn:aws:logs:us-east-2:978446946336:log-group:/aws/lambda/notifications-lambda" START=-1w END=0s |
# IDENTIFICACIÓN DE ERRORES
fields @timestamp, @requestId, @message
| filter @message like /(?i)(error|exception|failed|timed out)/
| sort @timestamp desc
| limit 50
```

### Resultados:
| timestamp | message |
| --- | --- |
| 2026-12-06T20:11:08.663Z | {"timestamp":"2026-12-06T20:11:08.662Z","message":"orderId required: java.lang.IllegalArgumentException\njava.lang.IllegalArgumentException: orderId required\n\tat mx.edu.orderflow.notifications.NotificationHandler.requiredText(NotificationHandler.java:25)\n\tat mx.edu.orderflow.notifications.NotificationHandler.handleRequest(NotificationHandler.java:17)\n\tat mx.edu.orderflow.notifications.NotificationHandler.handleRequest(NotificationHandler.java:6)\n\n","level":"ERROR","AWSRequestId":"3cca0f2f-e413-4bd7-b293-1fd477613f3c"} |
| 2026-12-06 20:11:07.017 |{"timestamp":"2026-12-06T20:11:07.017Z","message":"orderId required: java.lang.IllegalArgumentException\njava.lang.IllegalArgumentException: orderId required\n\tat mx.edu.orderflow.notifications.NotificationHandler.requiredText(NotificationHandler.java:25)\n\tat mx.edu.orderflow.notifications.NotificationHandler.handleRequest(NotificationHandler.java:17)\n\tat mx.edu.orderflow.notifications.NotificationHandler.handleRequest(NotificationHandler.java:6)\n\n","level":"ERROR","AWSRequestId":"f53598e8-9b77-44e1-a851-67689527edde"} |
|2026-12-06 20:11:05.376 | {"timestamp":"2026-12-06T20:11:05.376Z","message":"orderId required: java.lang.IllegalArgumentException\njava.lang.IllegalArgumentException: orderId required\n\tat mx.edu.orderflow.notifications.NotificationHandler.requiredText(NotificationHandler.java:25)\n\tat mx.edu.orderflow.notifications.NotificationHandler.handleRequest(NotificationHandler.java:17)\n\tat mx.edu.orderflow.notifications.NotificationHandler.handleRequest(NotificationHandler.java:6)\n\n","level":"ERROR","AWSRequestId":"4745164a-ca23-4d54-a1fd-0d62ffc79a67"} |
| 2026-12-06 20:11:03.707 | {"timestamp":"2026-12-06T20:11:03.707Z","message":"orderId required: java.lang.IllegalArgumentException\njava.lang.IllegalArgumentException: orderId required\n\tat mx.edu.orderflow.notifications.NotificationHandler.requiredText(NotificationHandler.java:25)\n\tat mx.edu.orderflow.notifications.NotificationHandler.handleRequest(NotificationHandler.java:17)\n\tat mx.edu.orderflow.notifications.NotificationHandler.handleRequest(NotificationHandler.java:6)\n\n","level":"ERROR","AWSRequestId":"03c32b63-173b-490d-933e-a0859f9e3776"} |
|2026-12-06 20:11:02.070 | {"timestamp":"2026-12-06T20:11:02.068Z","message":"orderId required: java.lang.IllegalArgumentException\njava.lang.IllegalArgumentException: orderId required\n\tat mx.edu.orderflow.notifications.NotificationHandler.requiredText(NotificationHandler.java:25)\n\tat mx.edu.orderflow.notifications.NotificationHandler.handleRequest(NotificationHandler.java:17)\n\tat mx.edu.orderflow.notifications.NotificationHandler.handleRequest(NotificationHandler.java:6)\n\n","level":"ERROR","AWSRequestId":"f902a95b-26d2-41fe-9e30-2671fadc476f"} | 

----- 

## Rendimiento de Lambda

**Proposito**: Analizar métricas relacionadas con la ejecución de la lambda. Obtener número de ejecuciones registradas, duración promedio, min, max y percentil 95.
```
SOURCE "arn:aws:logs:us-east-2:978446946336:log-group:/aws/lambda/notifications-lambda" START=-1w END=0s |
# RENDIMIENTO DE LAMBDA
filter @type = "REPORT"
| stats count(*) as ejecuciones,
        avg(@duration) as promedio_ms,
        min(@duration) as minimo_ms,
        max(@duration) as maximo_ms,
        pct(@duration, 95) as p95_ms
```

### Resultados:
- **Ejecuciones:** 26
- **Promedio:** 14.579ms
- **Mínimo:** 1.117ms
- **Máximo:** 158.402ms
- **Percentil 95:** 74.35ms

---

## Actividad de la Lambda

**Proposito**: Agrupar ejecuciones de la Lambda en intervalos de 5 minutos.
```
SOURCE "arn:aws:logs:us-east-2:978446946336:log-group:/aws/lambda/notifications-lambda" START=-1h END=0s |
# ACTIVIDAD DE LA LAMBDA
filter @type = "REPORT"
| stats count(*) as invocaciones by bin(5m)
```

### Resultados:
| bin(5m) | invocaciones |
| --- | ---| 
| 2026-12-06 20:10:00.000 | 25|
| 2026-12-05 20:25:00.000 | 1|
