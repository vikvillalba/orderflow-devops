package mx.edu.orderflow.orders;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Map;
import java.util.function.Supplier;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import software.amazon.awssdk.core.SdkBytes;
import software.amazon.awssdk.core.exception.SdkException;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.lambda.LambdaClient;
import software.amazon.awssdk.services.lambda.model.InvokeRequest;
import software.amazon.awssdk.services.lambda.model.InvokeResponse;

/**
 * Invoca notifications-lambda con el SDK de AWS. Las credenciales salen de la cadena por
 * defecto (variables de entorno, perfil de ~/.aws o rol de la instancia), así que el navegador
 * nunca las ve. El cliente se crea al primer uso para que la API arranque aunque no haya
 * credenciales configuradas.
 */
@Component
public class LambdaNotificationGateway implements NotificationGateway {

    private static final Logger log = LoggerFactory.getLogger(LambdaNotificationGateway.class);

    private final String functionName;
    private final Supplier<LambdaClient> clientFactory;
    private final ObjectMapper mapper;
    private LambdaClient client;

    @Autowired
    public LambdaNotificationGateway(
            @Value("${orderflow.notifications.function-name}") String functionName,
            @Value("${orderflow.notifications.region}") String region,
            ObjectMapper mapper) {
        this(functionName, () -> LambdaClient.builder().region(Region.of(region)).build(), mapper);
    }

    LambdaNotificationGateway(String functionName, Supplier<LambdaClient> clientFactory, ObjectMapper mapper) {
        this.functionName = functionName;
        this.clientFactory = clientFactory;
        this.mapper = mapper;
    }

    @Override
    public NotificationResult send(String orderId, String customerId) {
        InvokeResponse response;
        try {
            String payload = mapper.writeValueAsString(Map.of("orderId", orderId, "customerId", customerId));
            response = client().invoke(InvokeRequest.builder()
                    .functionName(functionName)
                    .payload(SdkBytes.fromUtf8String(payload))
                    .build());
        } catch (SdkException | JsonProcessingException e) {
            log.warn("No se pudo invocar {}", functionName, e);
            throw new NotificationException(NotificationException.Kind.UNAVAILABLE, unavailableMessage(e), e);
        }

        String body = response.payload() == null ? "" : response.payload().asUtf8String();
        if (response.functionError() != null) {
            throw new NotificationException(NotificationException.Kind.REJECTED, errorMessage(body), null);
        }
        try {
            return mapper.readValue(body, NotificationResult.class);
        } catch (JsonProcessingException e) {
            throw new NotificationException(NotificationException.Kind.UNAVAILABLE,
                    "Respuesta inesperada de " + functionName, e);
        }
    }

    /** Mensaje corto para la interfaz; el detalle completo queda en el log. */
    private String unavailableMessage(Exception e) {
        String detail = e.getMessage() == null ? "" : e.getMessage();
        if (detail.startsWith("Unable to load credentials")) {
            return "orders-api no tiene credenciales de AWS para invocar " + functionName + ".";
        }
        int cut = detail.indexOf(" (Service:");
        return "No se pudo invocar " + functionName + ": " + (cut > 0 ? detail.substring(0, cut) : detail);
    }

    private String errorMessage(String body) {
        try {
            JsonNode node = mapper.readTree(body);
            if (node.hasNonNull("errorMessage")) {
                return node.get("errorMessage").asText();
            }
        } catch (JsonProcessingException ignored) {
            // cuerpo no JSON: se devuelve tal cual
        }
        return body.isBlank() ? "La función devolvió un error" : body;
    }

    private synchronized LambdaClient client() {
        if (client == null) {
            client = clientFactory.get();
        }
        return client;
    }
}
