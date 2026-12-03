# orders-api en Minikube

Este entregable usa `docker-compose.yml` como entrada de Kompose. Los manifiestos están en `k8s/`; el Deployment tiene dos réplicas y una readiness probe HTTP contra `/actuator/health`.

## Desplegar en Minikube

Desde la raíz del repositorio, con Docker Desktop iniciado:

```powershell
minikube start --driver=docker
minikube image build -t orderflow-api:local .
kubectl apply -f k8s/
kubectl rollout status deployment/orders-api
kubectl get deployments,pods,services
```

La imagen se construye dentro del runtime de Minikube para que los nodos puedan usarla sin descargarla de un registry.

En otra terminal, expón el Service localmente:

```powershell
kubectl port-forward service/orders-api 8081:8080
```

En otra terminal, valida el health endpoint y crea un pedido:

```powershell
Invoke-RestMethod -Uri "http://localhost:8081/actuator/health"
Invoke-RestMethod -Uri "http://localhost:8081/api/orders" -Method Post -ContentType "application/json" -Body '{"customerId":"minikube-demo","total":150.00}'
Invoke-RestMethod -Uri "http://localhost:8081/api/orders"
```

## Regenerar los manifiestos

Kompose genera los manifiestos a partir del Compose. Para repetir la conversión sin guardar una ruta local de Kompose en la metadata:

```powershell
kompose convert -f docker-compose.yml --replicas 2 --with-kompose-annotation=false -o k8s
```

La readiness probe se deriva de las etiquetas del Compose y consulta `/actuator/health` por HTTP. Cada integrante debe construir la imagen dentro de su propio clúster Minikube antes de aplicar los manifiestos.

## Limpiar el despliegue

```powershell
kubectl delete -f k8s/
minikube stop
```
