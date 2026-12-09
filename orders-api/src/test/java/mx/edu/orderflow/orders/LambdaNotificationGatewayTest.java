package mx.edu.orderflow.orders;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import software.amazon.awssdk.core.SdkBytes;
import software.amazon.awssdk.core.exception.SdkClientException;
import software.amazon.awssdk.services.lambda.LambdaClient;
import software.amazon.awssdk.services.lambda.model.InvokeRequest;
import software.amazon.awssdk.services.lambda.model.InvokeResponse;

class LambdaNotificationGatewayTest {

    private LambdaClient client;
    private LambdaNotificationGateway gateway;

    @BeforeEach
    void setUp() {
        client = mock(LambdaClient.class);
        gateway = new LambdaNotificationGateway("notifications-lambda", () -> client, new ObjectMapper());
    }

    @Test
    void sendInvokesFunctionWithOrderPayload() {
        when(client.invoke(any(InvokeRequest.class))).thenReturn(response(null,
                "{\"orderId\":\"1001\",\"customerId\":\"c-42\",\"message\":\"Order 1001 confirmed\"}"));

        var result = gateway.send("1001", "c-42");

        var captor = ArgumentCaptor.forClass(InvokeRequest.class);
        verify(client).invoke(captor.capture());
        assertEquals("notifications-lambda", captor.getValue().functionName());
        String sent = captor.getValue().payload().asUtf8String();
        assertTrue(sent.contains("\"orderId\":\"1001\""));
        assertTrue(sent.contains("\"customerId\":\"c-42\""));
        assertEquals("Order 1001 confirmed", result.message());
    }

    @Test
    void sendThrowsRejectedWithLambdaErrorMessage() {
        when(client.invoke(any(InvokeRequest.class))).thenReturn(response("Unhandled",
                "{\"errorMessage\":\"orderId required\",\"errorType\":\"java.lang.IllegalArgumentException\"}"));

        var e = assertThrows(NotificationException.class, () -> gateway.send("1001", "c-42"));

        assertEquals(NotificationException.Kind.REJECTED, e.kind());
        assertEquals("orderId required", e.getMessage());
    }

    @Test
    void sendThrowsUnavailableWhenSdkFails() {
        when(client.invoke(any(InvokeRequest.class)))
                .thenThrow(SdkClientException.create("Unable to load credentials"));

        var e = assertThrows(NotificationException.class, () -> gateway.send("1001", "c-42"));

        assertEquals(NotificationException.Kind.UNAVAILABLE, e.kind());
        assertEquals("orders-api no tiene credenciales de AWS para invocar notifications-lambda.", e.getMessage());
    }

    @Test
    void sendThrowsUnavailableWithSdkMessageForOtherFailures() {
        when(client.invoke(any(InvokeRequest.class)))
                .thenThrow(SdkClientException.create("Unable to execute HTTP request: connect timed out"));

        var e = assertThrows(NotificationException.class, () -> gateway.send("1001", "c-42"));

        assertEquals("No se pudo invocar notifications-lambda: Unable to execute HTTP request: connect timed out",
                e.getMessage());
    }

    @Test
    void sendThrowsUnavailableOnUnexpectedPayload() {
        when(client.invoke(any(InvokeRequest.class))).thenReturn(response(null, "not json"));

        var e = assertThrows(NotificationException.class, () -> gateway.send("1001", "c-42"));

        assertEquals(NotificationException.Kind.UNAVAILABLE, e.kind());
    }

    private static InvokeResponse response(String functionError, String body) {
        return InvokeResponse.builder()
                .statusCode(200)
                .functionError(functionError)
                .payload(SdkBytes.fromUtf8String(body))
                .build();
    }
}
