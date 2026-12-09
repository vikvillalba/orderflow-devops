package mx.edu.orderflow.notifications;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import com.amazonaws.services.lambda.runtime.Context;
import com.amazonaws.services.lambda.runtime.LambdaLogger;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.util.Map;
import org.junit.jupiter.api.Test;

class NotificationHandlerTest {

    private final NotificationHandler handler = new NotificationHandler();

    @Test
    void returnsConfirmationForValidOrder() {
        var event = Map.<String, Object>of(
                "orderId", "1001",
                "customerId", "c-42"
        );

        Context context = mock(Context.class);
        LambdaLogger logger = mock(LambdaLogger.class);

        when(context.getLogger()).thenReturn(logger);

        var response = handler.handleRequest(event, context);

        assertEquals("1001", response.orderId());
        assertEquals("c-42", response.customerId());
        assertEquals("Order 1001 confirmed", response.message());
    }

    @Test
    void rejectsMissingEvent() {
        assertThrows(IllegalArgumentException.class,
                () -> handler.handleRequest(null, null));
    }

    @Test
    void rejectsMissingCustomerId() {
        var event = Map.<String, Object>of("orderId", "1001", "customerId", " ");

        assertThrows(IllegalArgumentException.class,
                () -> handler.handleRequest(event, null));
    }

    @Test
    void rejectsMissingOrderId() {
        var event = Map.<String, Object>of("orderId", " ", "customerId", "c-42");

        assertThrows(IllegalArgumentException.class,
                () -> handler.handleRequest(event, null));
    }
}
