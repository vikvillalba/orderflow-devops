package mx.edu.orderflow.orders;

/** Falla al confirmar un pedido con el servicio de notificaciones. */
public class NotificationException extends RuntimeException {

    public enum Kind {
        /** La función se ejecutó y rechazó el evento (FunctionError). */
        REJECTED,
        /** No se pudo invocar la función: credenciales, red, permisos o región. */
        UNAVAILABLE
    }

    private final Kind kind;

    public NotificationException(Kind kind, String message, Throwable cause) {
        super(message, cause);
        this.kind = kind;
    }

    public Kind kind() {
        return kind;
    }
}
