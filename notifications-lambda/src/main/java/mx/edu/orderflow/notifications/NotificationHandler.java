package mx.edu.orderflow.notifications;

import com.amazonaws.services.lambda.runtime.RequestHandler;
import java.util.Map;

public class NotificationHandler implements RequestHandler<Map<String, Object>, NotificationMessage> {

    private final NotificationService service = new NotificationService();

    @Override
    public NotificationMessage handleRequest(
            Map<String, Object> event,
            com.amazonaws.services.lambda.runtime.Context context) {

        if (event == null) {
            throw new IllegalArgumentException("event required");
        }

        String orderId = requiredText(event, "orderId");
        String customerId = requiredText(event, "customerId");

        context.getLogger().log(
                "ORDER_RECEIVED | orderId=" + orderId
                        + " | customerId=" + customerId
        );

        NotificationMessage notification =
                service.confirmation(orderId, customerId);

        context.getLogger().log(
                "NOTIFICATION_GENERATED | orderId=" + orderId
        );

        return notification;
    }

    private String requiredText(Map<String, Object> event, String field) {
        Object value = event.get(field);
        if (!(value instanceof String text) || text.isBlank()) {
            throw new IllegalArgumentException(field + " required");
        }
        return text;
    }
}
