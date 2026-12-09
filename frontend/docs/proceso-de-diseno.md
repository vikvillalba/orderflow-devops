# Proceso de diseño del frontend

Registro de cómo se diseñó y construyó la consola web de OrderFlow con asistencia de IA (Claude Code):
el prompt utilizado, las propuestas, la decisión tomada y lo que cambió en cada iteración.

## Prompt utilizado

Prompt único utilizado para el diseño del frontend:

```text
Actúa como un senior frontend designer con conocimientos de UI/UX.
Construye el frontend para la api de orderflow permitiendo que se invoque el lambda desde una infertaz de usuario limpia y usable. usa principios de diseño, usabilidad y las heurísticas de nielsen.
Agrega un diseño limpio y agradable a la vista para el usuario. Propón un plan de acción:
1) inicia con el diseño de las interfaces, busca colores, tipografías y estilos.
2) indícame posibles propuestas de interfaz.
3) construye la propuesta que seleccione con react, typescript y realiza todas las conexiones necesarias para que la interfaz de usuario pueda comunicarse con el backend.
Trabaja en iteraciones y entrégame un resultado limpio y profesional.
```

## 1. Sistema visual

Nombre: **«Muelle de carga»**. Idea central: una consola operativa donde cada pedido es una etiqueta de envío
y cada confirmación recorre una ruta visible, de la API a la Lambda y de vuelta.

### Color

| Nombre | Hex | Uso |
|---|---|---|
| Niebla | `#EDF0F3` | Fondo |
| Papel | `#FFFFFF` | Superficies |
| Grafito | `#1A2029` | Texto principal |
| Pizarra | `#5B6573` | Texto secundario |
| Cobalto | `#2547D0` | Único color de acción |
| Despacho | `#157A55` | Éxito / confirmado |
| Ámbar | `#A86A00` | Pendiente / por confirmar |
| Falla | `#B4321F` | Error |

Los estados se distinguen también por luminosidad, no solo por tono, y todo el texto cumple contraste AA.
Tokens en `src/styles/tokens.css`.

### Tipografía

| Familia | Rol |
|---|---|
| Schibsted Grotesk | Títulos |
| Instrument Sans | Texto e interfaz |
| Martian Mono | IDs, montos y JSON |

### Elemento distintivo

La **ruta de la confirmación**: Pedido → orders-api → notifications-lambda → Mensaje al cliente, con el
estado y el tiempo de cada paso. Hace visible lo que normalmente es invisible (la invocación de la Lambda).

## 2. Propuestas de interfaz

| Propuesta | Idea | Fortaleza | Debilidad |
|---|---|---|---|
| **A · Consola de despacho** | Formulario y tabla en una pantalla, con la ruta y la respuesta a la vista | Eficiente para uso diario; todo visible a la vez | Más densa |
| B · Flujo guiado | Asistente de 3 pasos: datos → revisar → confirmar | Ideal para demos y primer uso | Lenta para uso repetido |
| C · Tablero por estado | Columnas Por confirmar / Fallida / Confirmados | Errores reintentables desde la tarjeta | Exige más cambios en el backend |

**Seleccionada: A · Consola de despacho.**

### Conexión con la Lambda

`notifications-lambda` no tiene URL pública, así que el navegador no puede invocarla directamente.
Se evaluaron dos opciones:

| Opción | Decisión |
|---|---|
| **Vía orders-api** (`POST /api/orders/{id}/notify` con el SDK de AWS) | ✅ Elegida: sin credenciales en el navegador ni cambios en Terraform |
| Lambda Function URL con CORS | ❌ Descartada: expone la función públicamente |

## 3. Construcción e iteraciones

Stack: React 19 + TypeScript + Vite, sin librerías de UI. Pruebas con Vitest y Testing Library.

Cada iteración se revisó con capturas reales (escritorio y móvil) y pruebas contra la API en ejecución.
Los hallazgos y sus correcciones:

| Hallazgo | Corrección |
|---|---|
| `GET /api/orders/{id}` y `/notify` respondían 500: el proyecto no compila con `-parameters` | `@PathVariable("id")` explícito |
| El error de credenciales mostraba un volcado ilegible de la cadena del SDK | Mensaje corto en la interfaz; detalle completo en el log |
| Tras registrar un pedido, salir del campo vacío marcaba un error falso | Validar solo campos editados o tras intentar enviar (prevención de errores) |
| El paso fallido de la ruta decía «Invocación síncrona» en vez del motivo | El paso muestra el mensaje real del error |
| Los ejemplos de los campos parecían valores escritos | Placeholders `ej. c-42` y `0.00` |
| En móvil la página se desbordaba y la acción quedaba oculta tras scroll horizontal | Filas como tarjetas en pantallas pequeñas |
| Con la API caída, la tabla decía «Aún no hay pedidos» | Estado de error explícito y recarga automática al volver la conexión |
| El proxy reenviaba `Origin` y la API rechazaba POSTs fuera del puerto 5173 | El proxy quita `Origin` (mismo origen para el navegador) |
| Las credenciales exportadas de `aws login` caducaban a los 15 min | Módulo `signin` del SDK: la API lee y renueva la sesión sola |

## Heurísticas de Nielsen aplicadas

| # | Heurística | Cómo se aplica |
|---|---|---|
| 1 | Visibilidad del estado del sistema | Indicador de salud de la API; ruta de la confirmación con tiempos |
| 2 | Coincidencia con el mundo real | «Por confirmar», «Confirmado»; montos en MXN |
| 3 | Control y libertad del usuario | Reenviar confirmaciones; limpiar búsqueda y filtros |
| 4 | Consistencia y estándares | Una acción conserva su nombre: «Enviar confirmación» → «Confirmación enviada» |
| 5 | Prevención de errores | Validación antes de enviar; botones desactivados sin conexión o durante un envío |
| 6 | Reconocer antes que recordar | La respuesta de la Lambda queda a la vista junto al pedido |
| 7 | Flexibilidad y eficiencia | Registrar y confirmar en una sola pantalla; el foco vuelve al total |
| 8 | Diseño estético y minimalista | Un solo color de acción; el color se reserva para los estados |
| 9 | Ayudar a reconocer y recuperarse de errores | Cada error dice qué pasó y cómo resolverlo |
| 10 | Ayuda y documentación | Estados vacíos que guían; aviso sin conexión con el comando para arrancar la API |

## Resultado

| Área | Resultado |
|---|---|
| orders-api | 40 pruebas |
| frontend | 21 pruebas |
| Punta a punta con la Lambda real | `Order 1001 confirmed` (≈600 ms; 1.3 s en arranque en frío) |

Cómo ejecutarlo: ver [README del frontend](../README.md).
