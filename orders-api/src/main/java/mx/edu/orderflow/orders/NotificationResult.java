package mx.edu.orderflow.orders;

/** Respuesta de notifications-lambda (mismo contrato que NotificationMessage). */
public record NotificationResult(String orderId, String customerId, String message) {
}
