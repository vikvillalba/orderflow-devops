import { Icon } from './Icon';

export function OfflineBanner({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="banner" role="alert">
      <Icon name="alert" />
      <div className="banner__body">
        <strong>No hay conexión con orders-api.</strong> Arráncala con{' '}
        <code>./mvnw -pl orders-api spring-boot:run</code> y vuelve a comprobar. Mientras tanto no se pueden
        registrar ni confirmar pedidos.
      </div>
      <button type="button" className="btn btn--secondary btn--sm" onClick={onRetry}>
        Comprobar de nuevo
      </button>
    </div>
  );
}
