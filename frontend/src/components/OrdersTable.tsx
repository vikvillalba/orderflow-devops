import { useId, useMemo, useState } from 'react';
import type { Order, OrderStatus } from '../api/types';
import { formatMoney } from '../lib/format';
import { Icon, Spinner } from './Icon';
import { StatusChip } from './StatusChip';

type Filter = 'ALL' | OrderStatus;

interface Props {
  orders: Order[];
  loading: boolean;
  error: string | null;
  disabled: boolean;
  sending: Set<number>;
  highlightId: number | null;
  onReload: () => void;
  onConfirm: (order: Order) => void;
}

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'ALL', label: 'Todos' },
  { value: 'CREATED', label: 'Por confirmar' },
  { value: 'CONFIRMED', label: 'Confirmados' },
];

export function OrdersTable({ orders, loading, error, disabled, sending, highlightId, onReload, onConfirm }: Props) {
  const id = useId();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('ALL');

  const counts = useMemo(
    () => ({
      ALL: orders.length,
      CREATED: orders.filter((o) => o.status === 'CREATED').length,
      CONFIRMED: orders.filter((o) => o.status === 'CONFIRMED').length,
      CANCELLED: 0,
    }),
    [orders],
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/^#/, '');
    return [...orders]
      .reverse()
      .filter((o) => filter === 'ALL' || o.status === filter)
      .filter((o) => !q || String(o.id).includes(q) || o.customerId.toLowerCase().includes(q));
  }, [orders, query, filter]);

  return (
    <section className="card card--table" aria-labelledby={`${id}-title`}>
      <div className="table-toolbar">
        <h2 id={`${id}-title`} className="card__title">
          Pedidos
        </h2>
        <div className="search">
          <Icon name="search" size={16} />
          <label htmlFor={`${id}-q`} className="sr-only">
            Buscar pedidos
          </label>
          <input
            id={`${id}-q`}
            className="input input--sm"
            type="search"
            placeholder="Buscar por cliente o #pedido"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <button type="button" className="btn btn--secondary btn--sm" onClick={onReload} disabled={loading}>
          <Icon name="refresh" size={16} /> Actualizar
        </button>
      </div>

      <div className="tabs" role="group" aria-label="Filtrar por estado">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            className="tab"
            aria-pressed={filter === f.value}
            onClick={() => setFilter(f.value)}
          >
            {f.label} <span className="tab__count">{counts[f.value]}</span>
          </button>
        ))}
      </div>

      {error ? (
        <div className="empty">
          <p className="empty__title">No se pudieron cargar los pedidos</p>
          <p className="empty__text">{error}</p>
          <button type="button" className="btn btn--secondary btn--sm" onClick={onReload}>
            Reintentar
          </button>
        </div>
      ) : loading && orders.length === 0 ? (
        <div className="empty" aria-busy="true">
          <Spinner />
          <p className="empty__text">Cargando pedidos…</p>
        </div>
      ) : orders.length === 0 ? (
        <div className="empty">
          <Icon name="box" size={28} />
          <p className="empty__title">Aún no hay pedidos</p>
          <p className="empty__text">Registra el primero con el formulario. Aparecerá aquí, listo para confirmar.</p>
        </div>
      ) : visible.length === 0 ? (
        <div className="empty">
          <p className="empty__title">Ningún pedido coincide</p>
          <p className="empty__text">Prueba con otro cliente o número, o cambia el filtro.</p>
          <button
            type="button"
            className="btn btn--secondary btn--sm"
            onClick={() => {
              setQuery('');
              setFilter('ALL');
            }}
          >
            Limpiar búsqueda
          </button>
        </div>
      ) : (
        <div className="table-scroll">
          <table className="table">
            <caption className="sr-only">Pedidos registrados, del más reciente al más antiguo</caption>
            <thead>
              <tr>
                <th scope="col">Pedido</th>
                <th scope="col">Cliente</th>
                <th scope="col" className="num">
                  Total
                </th>
                <th scope="col">Estado</th>
                <th scope="col">
                  <span className="sr-only">Acción</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {visible.map((o) => {
                const isSending = sending.has(o.id);
                const confirmed = o.status === 'CONFIRMED';
                return (
                  <tr key={o.id} className={o.id === highlightId ? 'row--new' : undefined}>
                    <td className="mono c-id">#{o.id}</td>
                    <td className="c-cust">{o.customerId}</td>
                    <td className="mono num c-total">{formatMoney(o.total)}</td>
                    <td className="c-status">
                      <StatusChip status={o.status} />
                    </td>
                    <td className="actions">
                      <button
                        type="button"
                        className={`btn btn--sm ${confirmed ? 'btn--ghost' : 'btn--secondary btn--accent'}`}
                        onClick={() => onConfirm(o)}
                        disabled={disabled || isSending}
                        aria-label={`${confirmed ? 'Reenviar' : 'Enviar'} confirmación del pedido ${o.id}`}
                      >
                        {isSending ? (
                          <>
                            <Spinner /> Enviando…
                          </>
                        ) : confirmed ? (
                          'Reenviar'
                        ) : (
                          <>
                            <Icon name="send" size={15} /> Enviar confirmación
                          </>
                        )}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
