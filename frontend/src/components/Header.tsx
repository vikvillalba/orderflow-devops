import type { HealthState } from '../hooks/useHealth';

const HEALTH_TEXT: Record<HealthState, string> = {
  checking: 'Comprobando API…',
  up: 'API en línea',
  down: 'API sin conexión',
};

export function Header({ health }: { health: HealthState }) {
  return (
    <header className="topbar">
      <div className="topbar__inner">
        <span className="brand">OrderFlow</span>
        <span className="topbar__spacer" />
        <span className={`pill pill--${health}`} role="status" aria-live="polite">
          <span className="pill__dot" aria-hidden="true" />
          {HEALTH_TEXT[health]}
        </span>
        <span className="pill pill--info" title="Función que envía la confirmación al cliente">
          notifications-lambda · us-east-2
        </span>
      </div>
    </header>
  );
}
