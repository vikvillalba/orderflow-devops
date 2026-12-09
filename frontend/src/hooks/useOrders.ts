import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from '../api/client';
import type { ConfirmationResponse, CreateOrderInput, Order } from '../api/types';

export interface Invocation {
  orderId: number;
  customerId: string;
  phase: 'running' | 'success' | 'error';
  /** Ida y vuelta medido en el navegador. */
  roundTripMs?: number;
  response?: ConfirmationResponse;
  error?: { status: number; message: string };
}

const toError = (e: unknown) =>
  e instanceof ApiError ? { status: e.status, message: e.message } : { status: 0, message: String(e) };

export function useOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [sending, setSending] = useState<Set<number>>(new Set());
  const [invocation, setInvocation] = useState<Invocation | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      setOrders(await api.listOrders());
      setLoadError(null);
    } catch (e) {
      setLoadError(toError(e).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const create = useCallback(async (input: CreateOrderInput) => {
    const order = await api.createOrder(input);
    setOrders((prev) => [...prev, order]);
    return order;
  }, []);

  const confirm = useCallback(async (order: Order): Promise<Invocation> => {
    setSending((prev) => new Set(prev).add(order.id));
    setInvocation({ orderId: order.id, customerId: order.customerId, phase: 'running' });
    const started = performance.now();
    let result: Invocation;
    try {
      const response = await api.confirmOrder(order.id);
      setOrders((prev) => prev.map((o) => (o.id === order.id ? response.order : o)));
      result = {
        orderId: order.id,
        customerId: order.customerId,
        phase: 'success',
        response,
        roundTripMs: performance.now() - started,
      };
    } catch (e) {
      result = {
        orderId: order.id,
        customerId: order.customerId,
        phase: 'error',
        error: toError(e),
        roundTripMs: performance.now() - started,
      };
    }
    setInvocation(result);
    setSending((prev) => {
      const next = new Set(prev);
      next.delete(order.id);
      return next;
    });
    return result;
  }, []);

  return { orders, loading, loadError, reload, create, confirm, sending, invocation };
}
