package mx.edu.orderflow.orders;

/** Resultado de confirmar un pedido: el pedido actualizado, la respuesta de la Lambda y su duración. */
public record ConfirmationResponse(Order order, NotificationResult notification, long lambdaMs) {
}
