package mx.edu.orderflow.orders;

/** Envía la confirmación de un pedido al servicio de notificaciones. */
public interface NotificationGateway {

    NotificationResult send(String orderId, String customerId);
}
