# OrderFlow · Consola de despacho (frontend)

Interfaz web para registrar pedidos en `orders-api` y enviar su confirmación con `notifications-lambda`.
React 19 + TypeScript + Vite, sin librerías de UI.

## Cómo se conecta

```
Navegador ──► Vite (proxy /api, /actuator) ──► orders-api :8080 ──► AWS SDK ──► notifications-lambda (us-east-2)
```

El navegador nunca llama a AWS ni ve credenciales: `orders-api` invoca la Lambda con la cadena de credenciales
por defecto del SDK y devuelve el resultado.

| Acción en la interfaz | Endpoint |
|---|---|
| Indicador «API en línea» (cada 15 s) | `GET /actuator/health` |
| Lista de pedidos | `GET /api/orders` |
| Registrar pedido | `POST /api/orders` `{ customerId, total }` |
| Enviar confirmación | `POST /api/orders/{id}/notify` → invoca la Lambda y marca el pedido `CONFIRMED` |

Respuestas de `/notify`: `200` con `{ order, notification, lambdaMs }`; `404` si el pedido no existe;
`502` si la Lambda rechazó el evento (`FunctionError`); `503` si no se pudo invocar (credenciales, red, permisos).

## Ejecutar en local

Requisitos: Node 22+, Java 21 y AWS CLI 2.32+.

```bash
# 1. Credenciales (una vez; la sesión se renueva sola hasta 12 h)
aws login --region us-east-2

# 2. API: lee la sesión de `aws login` por sí sola (módulo signin del SDK)
export JAVA_HOME=$(/usr/libexec/java_home -v 21)
./mvnw -pl orders-api spring-boot:run

# 3. Frontend
cd frontend
npm install
npm run dev          # http://localhost:5173
```

Sin credenciales de AWS la consola funciona igual para registrar y listar pedidos; al enviar una confirmación
muestra el error 503 y cómo resolverlo.

La identidad con la que inicias sesión necesita `lambda:InvokeFunction` sobre `notifications-lambda`
(us-east-2). Para `aws login`, un usuario IAM necesita además la política administrada
`SignInLocalDevelopmentAccess`. Un permiso recién agregado puede tardar unos segundos en aplicarse.

### Variables

| Variable | Dónde | Por defecto |
|---|---|---|
| `ORDERFLOW_API` | Proxy de Vite en `npm run dev` | `http://localhost:8080` |
| `VITE_API_URL` | Build: URL de la API si el frontend se sirve desde otro origen | vacío (mismo origen) |
| `CORS_ALLOWED_ORIGINS` | orders-api: orígenes permitidos, separados por coma | `http://localhost:5173` |
| `NOTIFICATIONS_FUNCTION_NAME` | orders-api | `notifications-lambda` |
| `AWS_REGION` | orders-api | `us-east-2` |

## Scripts

```bash
npm run dev        # servidor de desarrollo
npm test           # pruebas (Vitest + Testing Library)
npm run typecheck  # TypeScript
npm run build      # build de producción en dist/
```

## Diseño

El prompt utilizado, las propuestas evaluadas y las iteraciones están en
[docs/proceso-de-diseno.md](docs/proceso-de-diseno.md).

Sistema visual «Muelle de carga»: niebla `#EDF0F3`, cobalto `#2547D0` como único color de acción y verde,
ámbar y rojo solo para estados. Schibsted Grotesk (títulos), Instrument Sans (interfaz) y Martian Mono (IDs,
montos y JSON). Tokens en `src/styles/tokens.css`.

Cómo se aplican las heurísticas de Nielsen:

- **Visibilidad del estado:** indicador de salud de la API y ruta de la confirmación paso a paso, con tiempos.
- **Coincidencia con el mundo real:** estados «Por confirmar» y «Confirmado», montos en MXN.
- **Control y libertad:** reenviar confirmaciones, filtros y búsqueda que se limpian con un botón.
- **Consistencia:** una acción conserva su nombre en todo el flujo («Enviar confirmación» → «Confirmación enviada»).
- **Prevención de errores:** validación antes de enviar; los botones se desactivan sin conexión o durante un envío.
- **Reconocer en vez de recordar:** la respuesta de la Lambda queda a la vista junto al pedido.
- **Eficiencia:** registrar y confirmar desde una sola pantalla; el foco vuelve al total tras registrar.
- **Diseño minimalista:** un solo color de acción; el color se reserva para los estados.
- **Recuperarse de errores:** cada error dice qué pasó y cómo resolverlo (p. ej. credenciales de AWS).
- **Ayuda:** estados vacíos y aviso sin conexión con el comando para arrancar la API.

Accesibilidad: contraste AA, foco visible, enlace «Saltar al contenido», anuncios `aria-live`, controles
de 44 px como mínimo y `prefers-reduced-motion` respetado. En móvil cada pedido se muestra como tarjeta.
