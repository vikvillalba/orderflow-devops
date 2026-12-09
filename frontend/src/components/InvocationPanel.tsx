import { useId } from 'react';
import type { Invocation } from '../hooks/useOrders';
import { formatMs } from '../lib/format';
import { Icon } from './Icon';

type StepState = 'idle' | 'running' | 'done' | 'error';

interface Step {
  label: string;
  detail: string;
  state: StepState;
  time?: string;
}

/** Cómo resolver cada error, según el código que devolvió orders-api. */
function errorHelp(status: number): string {
  switch (status) {
    case 0:
      return 'orders-api no respondió. Revisa que esté en ejecución.';
    case 404:
      return 'orders-api ya no tiene este pedido; la API guarda los pedidos en memoria y se reinició. Actualiza la lista.';
    case 502:
      return 'La Lambda recibió el evento y lo rechazó. Revisa el mensaje y los logs en CloudWatch.';
    case 503:
      return 'orders-api no pudo invocar la Lambda. Revisa que tenga credenciales de AWS (AWS_PROFILE o variables de entorno) con permiso lambda:InvokeFunction en us-east-2.';
    default:
      return 'Ocurrió un error inesperado en orders-api.';
  }
}

function buildSteps(inv: Invocation): Step[] {
  const order: Step = { label: `Pedido #${inv.orderId}`, detail: `Cliente ${inv.customerId}`, state: 'done' };
  const apiStep: Step = { label: 'orders-api', detail: `POST /api/orders/${inv.orderId}/notify`, state: 'idle' };
  const lambda: Step = { label: 'notifications-lambda', detail: 'Invocación síncrona', state: 'idle' };
  const message: Step = { label: 'Mensaje al cliente', detail: 'Respuesta de la función', state: 'idle' };

  if (inv.phase === 'running') {
    apiStep.state = 'running';
    lambda.state = 'running';
  } else if (inv.phase === 'success' && inv.response) {
    const lambdaMs = inv.response.lambdaMs;
    const total = inv.roundTripMs ?? lambdaMs;
    apiStep.state = 'done';
    apiStep.time = formatMs(Math.max(total - lambdaMs, 0));
    lambda.state = 'done';
    lambda.time = formatMs(lambdaMs);
    message.state = 'done';
    message.detail = inv.response.notification.message;
    message.time = formatMs(total);
  } else if (inv.error) {
    const lambdaFailed = inv.error.status === 502 || inv.error.status === 503;
    const failed = lambdaFailed ? lambda : apiStep;
    apiStep.state = lambdaFailed ? 'done' : 'error';
    failed.state = 'error';
    failed.detail = inv.error.message;
  }
  return [order, apiStep, lambda, message];
}

const STATE_TEXT: Record<StepState, string> = {
  idle: 'sin iniciar',
  running: 'en curso',
  done: 'completado',
  error: 'con error',
};

export function InvocationPanel({ invocation }: { invocation: Invocation | null }) {
  const id = useId();

  if (!invocation) {
    return (
      <section className="card" aria-labelledby={`${id}-title`}>
        <h2 id={`${id}-title`} className="card__title card__title--sm">
          Ruta de la confirmación
        </h2>
        <p className="muted">
          Usa «Enviar confirmación» en un pedido y aquí verás su recorrido: orders-api, la Lambda y el mensaje que
          recibe el cliente, con el tiempo de cada paso.
        </p>
      </section>
    );
  }

  const steps = buildSteps(invocation);
  const summary =
    invocation.phase === 'running'
      ? `Enviando confirmación del pedido ${invocation.orderId}…`
      : invocation.phase === 'success'
        ? `Pedido ${invocation.orderId} confirmado.`
        : `No se confirmó el pedido ${invocation.orderId}.`;

  const json = invocation.phase === 'success' ? invocation.response?.notification : null;

  return (
    <section className="card" aria-labelledby={`${id}-title`} aria-busy={invocation.phase === 'running'}>
      <h2 id={`${id}-title`} className="card__title card__title--sm">
        Ruta de la confirmación · <span className="mono">#{invocation.orderId}</span>
      </h2>
      <p className="sr-only" aria-live="polite">
        {summary}
      </p>

      <ol className="route">
        {steps.map((s) => (
          <li key={s.label} className={`route__step route__step--${s.state}`}>
            <span className="route__dot" aria-hidden="true">
              {s.state === 'done' && <Icon name="check" size={12} />}
              {s.state === 'error' && <Icon name="x" size={12} />}
            </span>
            <div className="route__text">
              <span className="route__label">
                {s.label}
                <span className="sr-only">, {STATE_TEXT[s.state]}</span>
              </span>
              <span className="route__detail">{s.detail}</span>
            </div>
            {s.time && <span className="route__time">{s.time}</span>}
          </li>
        ))}
      </ol>

      {invocation.phase === 'error' && invocation.error && (
        <p className="callout callout--error">{errorHelp(invocation.error.status)}</p>
      )}

      {json && (
        <pre className="code" aria-label="Respuesta de notifications-lambda">
          {JSON.stringify(json, null, 2)}
        </pre>
      )}
    </section>
  );
}
