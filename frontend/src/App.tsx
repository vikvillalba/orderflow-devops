import { useCallback, useEffect, useRef, useState } from 'react';
import type { Order } from './api/types';
import { CreateOrderForm } from './components/CreateOrderForm';
import { Header } from './components/Header';
import { InvocationPanel } from './components/InvocationPanel';
import { OfflineBanner } from './components/OfflineBanner';
import { OrdersTable } from './components/OrdersTable';
import { Toasts, type Toast } from './components/Toasts';
import { useHealth } from './hooks/useHealth';
import { useOrders } from './hooks/useOrders';

const TOAST_MS = 5000;

export default function App() {
  const { state: health, recheck } = useHealth();
  const { orders, loading, loadError, reload, create, confirm, sending, invocation } = useOrders();
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [highlightId, setHighlightId] = useState<number | null>(null);
  const nextToast = useRef(1);

  const dismiss = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), []);

  const notify = useCallback(
    (tone: Toast['tone'], text: string) => {
      const id = nextToast.current++;
      setToasts((t) => [...t.slice(-2), { id, tone, text }]);
      window.setTimeout(() => dismiss(id), TOAST_MS);
    },
    [dismiss],
  );

  const offline = health === 'down';

  // Cuando la API vuelve después de una caída, recarga la lista sin que el usuario lo pida.
  const wasOffline = useRef(false);
  useEffect(() => {
    if (health === 'down') wasOffline.current = true;
    if (health === 'up' && wasOffline.current) {
      wasOffline.current = false;
      void reload();
    }
  }, [health, reload]);

  const handleCreated = (order: Order) => {
    setHighlightId(order.id);
    notify('success', `Pedido #${order.id} registrado. Ya puedes enviar su confirmación.`);
  };

  const handleConfirm = async (order: Order) => {
    const result = await confirm(order);
    if (result.phase === 'success') notify('success', `Confirmación del pedido #${order.id} enviada.`);
    else notify('error', `No se envió la confirmación del pedido #${order.id}.`);
  };

  const handleRetry = () => {
    void recheck();
    void reload();
  };

  return (
    <>
      <a className="skip-link" href="#main">
        Saltar al contenido
      </a>
      <Header health={health} />
      <main id="main" className="layout">
        {offline && <OfflineBanner onRetry={handleRetry} />}
        <div className="layout__side">
          <CreateOrderForm disabled={offline} onCreate={create} onCreated={handleCreated} />
          <InvocationPanel invocation={invocation} />
        </div>
        <div className="layout__main">
          <OrdersTable
            orders={orders}
            loading={loading}
            error={loadError}
            disabled={offline}
            sending={sending}
            highlightId={highlightId}
            onReload={() => void reload()}
            onConfirm={(o) => void handleConfirm(o)}
          />
        </div>
      </main>
      <Toasts toasts={toasts} onDismiss={dismiss} />
    </>
  );
}
