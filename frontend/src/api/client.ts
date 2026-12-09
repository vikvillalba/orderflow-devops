import type { ConfirmationResponse, CreateOrderInput, Health, Order } from './types';

/** Vacío en desarrollo (proxy de Vite); en otro despliegue, la URL de orders-api. */
const BASE_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');

/** Error de la API con el código HTTP (0 = sin conexión) y un mensaje legible. */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function readMessage(res: Response): Promise<string> {
  const text = await res.text();
  if (!text) return res.statusText || `HTTP ${res.status}`;
  try {
    const body = JSON.parse(text) as { message?: string; error?: string };
    return body.message ?? body.error ?? text;
  } catch {
    return text;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      ...init,
      headers: { Accept: 'application/json', ...(init?.body ? { 'Content-Type': 'application/json' } : {}) },
    });
  } catch {
    throw new ApiError(0, 'No hay conexión con orders-api.');
  }
  if (!res.ok) throw new ApiError(res.status, await readMessage(res));
  return (await res.json()) as T;
}

export const api = {
  health: (signal?: AbortSignal) => request<Health>('/actuator/health', { signal }),
  listOrders: () => request<Order[]>('/api/orders'),
  createOrder: (input: CreateOrderInput) =>
    request<Order>('/api/orders', { method: 'POST', body: JSON.stringify(input) }),
  confirmOrder: (id: number) =>
    request<ConfirmationResponse>(`/api/orders/${id}/notify`, { method: 'POST' }),
};
