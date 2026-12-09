/** Contratos de orders-api (ver OrderController.java). */

export type OrderStatus = 'CREATED' | 'CONFIRMED' | 'CANCELLED';

export interface Order {
  id: number;
  customerId: string;
  total: number;
  status: OrderStatus;
}

export interface CreateOrderInput {
  customerId: string;
  total: number;
}

/** Respuesta de notifications-lambda (NotificationMessage). */
export interface Notification {
  orderId: string;
  customerId: string;
  message: string;
}

export interface ConfirmationResponse {
  order: Order;
  notification: Notification;
  lambdaMs: number;
}

export interface Health {
  status: 'UP' | 'DOWN' | string;
}
