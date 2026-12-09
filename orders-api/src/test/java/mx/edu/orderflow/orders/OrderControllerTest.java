
package mx.edu.orderflow.orders;

import static org.junit.jupiter.api.Assertions.*;

import java.math.BigDecimal;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

class OrderControllerTest {

    private OrderService service;
    private OrderController controller;
    private NotificationGateway gateway;

    @BeforeEach
    void setUp() {
        service = new OrderService();
        gateway = (orderId, customerId) ->
                new NotificationResult(orderId, customerId, "Order " + orderId + " confirmed");
        controller = new OrderController(service, (orderId, customerId) -> gateway.send(orderId, customerId));
    }

    // ==========================
    // Tests for list()
    // ==========================

    @Test
    void listReturnsOrders() {
        // Arrange
        service.create("c-1", new BigDecimal("100"));

        // Act
        var result = controller.list();

        // Assert
        assertEquals(1, result.size());
        assertEquals("c-1", result.get(0).customerId());
    }

    @Test
    void listReturnsEmptyWhenNoOrders() {
        // Arrange
        // El servicio inicia sin ordenes

        // Act
        var result = controller.list();

        // Assert
        assertTrue(result.isEmpty());
    }

    @Test
    void listReturnsMultipleOrders() {
        // Arrange
        service.create("c-1", new BigDecimal("100"));
        service.create("c-2", new BigDecimal("200"));
        service.create("c-3", new BigDecimal("300"));

        // Act
        var result = controller.list();

        // Assert
        assertEquals(3, result.size());
    }

    // ==========================
    // Tests for get(id)
    // ==========================

    @Test
    void getReturnsOkWhenOrderExists() {
        // Arrange
        var order = service.create(
                "c-1", new BigDecimal("100")
        );

        // Act
        var response = controller.get(order.id());

        // Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertNotNull(response.getBody());
        assertEquals(order.id(), response.getBody().id());
    }

    @Test
    void getReturnsNotFoundWhenOrderMissing() {
        // Arrange
        long nonexistentId = 9999L;

        // Act
        var response = controller.get(nonexistentId);

        // Assert
        assertEquals(
                HttpStatus.NOT_FOUND,
                response.getStatusCode()
        );
    }

    @Test
    void getReturnsCorrectCustomerId() {
        // Arrange
        var order = service.create(
                "student-42", new BigDecimal("250")
        );

        // Act
        var response = controller.get(order.id());

        // Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertNotNull(response.getBody());
        assertEquals(
                "student-42",
                response.getBody().customerId()
        );
    }

    // ==========================
    // Tests for create()
    // ==========================

    @Test
    void createReturns201WhenValid() {
        // Arrange
        var req = new CreateOrderRequest(
                "c-1", new BigDecimal("150")
        );

        // Act
        var response = controller.create(req);

        // Assert
        assertEquals(
                HttpStatus.CREATED,
                response.getStatusCode()
        );

        assertNotNull(response.getBody());
        assertEquals(
                "c-1",
                ((Order) response.getBody()).customerId()
        );
    }

    @Test
    void createReturns400WhenCustomerIdEmpty() {
        // Arrange
        var req = new CreateOrderRequest(
                "", new BigDecimal("100")
        );

        // Act
        var response = controller.create(req);

        // Assert
        assertEquals(
                HttpStatus.BAD_REQUEST,
                response.getStatusCode()
        );

        assertEquals(
                "customerId required",
                response.getBody()
        );
    }

    @Test
    void createReturns400WhenTotalIsNegative() {
        // Arrange
        var req = new CreateOrderRequest(
                "c-1", new BigDecimal("-100")
        );

        // Act
        var response = controller.create(req);

        // Assert
        assertEquals(
                HttpStatus.BAD_REQUEST,
                response.getStatusCode()
        );
    }

    @Test
    void createReturns400WhenTotalIsNull() {
        // Arrange
        var req = new CreateOrderRequest("c-1", null);

        // Act
        var response = controller.create(req);

        // Assert
        assertEquals(
                HttpStatus.BAD_REQUEST,
                response.getStatusCode()
        );
    }

    // ==========================
    // Tests for CreateOrderRequest
    // ==========================

    @Test
    void createOrderRequestStoresFields() {
        // Arrange
        var req = new CreateOrderRequest(
                "c-42", new BigDecimal("99.99")
        );

        // Act
        var customerId = req.customerId();
        var total = req.total();

        // Assert
        assertEquals("c-42", customerId);
        assertEquals(
                new BigDecimal("99.99"),
                total
        );
    }
    // ==========================
    // Tests for sendConfirmation(id)
    // ==========================

    @Test
    void sendConfirmationConfirmsOrderWhenLambdaSucceeds() {
        var order = service.create("c-42", new BigDecimal("150"));

        var response = controller.sendConfirmation(order.id());

        assertEquals(HttpStatus.OK, response.getStatusCode());
        var body = (ConfirmationResponse) response.getBody();
        assertNotNull(body);
        assertEquals(OrderStatus.CONFIRMED, body.order().status());
        assertEquals("Order " + order.id() + " confirmed", body.notification().message());
        assertEquals(OrderStatus.CONFIRMED, service.find(order.id()).orElseThrow().status());
    }

    @Test
    void sendConfirmationReturns404WhenOrderMissing() {
        var response = controller.sendConfirmation(9999L);

        assertEquals(HttpStatus.NOT_FOUND, response.getStatusCode());
        assertEquals("No existe el pedido 9999", ((ApiError) response.getBody()).message());
    }

    @Test
    void sendConfirmationReturns502AndKeepsStatusWhenLambdaRejects() {
        var order = service.create("c-42", new BigDecimal("150"));
        gateway = (orderId, customerId) -> {
            throw new NotificationException(NotificationException.Kind.REJECTED, "orderId required", null);
        };

        var response = controller.sendConfirmation(order.id());

        assertEquals(HttpStatus.BAD_GATEWAY, response.getStatusCode());
        assertEquals("orderId required", ((ApiError) response.getBody()).message());
        assertEquals(OrderStatus.CREATED, service.find(order.id()).orElseThrow().status());
    }

    @Test
    void sendConfirmationReturns503WhenLambdaUnavailable() {
        var order = service.create("c-42", new BigDecimal("150"));
        gateway = (orderId, customerId) -> {
            throw new NotificationException(NotificationException.Kind.UNAVAILABLE, "sin credenciales", null);
        };

        var response = controller.sendConfirmation(order.id());

        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, response.getStatusCode());
    }
}
