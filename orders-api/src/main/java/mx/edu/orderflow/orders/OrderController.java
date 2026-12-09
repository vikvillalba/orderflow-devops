package mx.edu.orderflow.orders;

import java.util.List;
import java.util.Optional;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/orders")
public class OrderController {
    private final OrderService service;
    private final NotificationGateway notifications;

    public OrderController(OrderService service, NotificationGateway notifications) {
        this.service = service;
        this.notifications = notifications;
    }

    @GetMapping
    public List<Order> list() {
        return service.list();
    }

    @GetMapping("/{id}")
    public ResponseEntity<Order> get(@PathVariable("id") long id) {
        return service.find(id).map(ResponseEntity::ok).orElseGet(() -> ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody CreateOrderRequest r) {
        try {
            return ResponseEntity.status(HttpStatus.CREATED).body(service.create(r.customerId(), r.total()));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    /** Invoca notifications-lambda para el pedido y, si responde bien, lo marca como CONFIRMED. */
    @PostMapping("/{id}/notify")
    public ResponseEntity<?> sendConfirmation(@PathVariable("id") long id) {
        Optional<Order> found = service.find(id);
        if (found.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new ApiError("No existe el pedido " + id));
        }
        Order order = found.get();
        long start = System.nanoTime();
        try {
            NotificationResult result = notifications.send(String.valueOf(order.id()), order.customerId());
            long lambdaMs = (System.nanoTime() - start) / 1_000_000;
            Order confirmed = service.confirm(id).orElse(order);
            return ResponseEntity.ok(new ConfirmationResponse(confirmed, result, lambdaMs));
        } catch (NotificationException e) {
            HttpStatus status = e.kind() == NotificationException.Kind.REJECTED
                    ? HttpStatus.BAD_GATEWAY
                    : HttpStatus.SERVICE_UNAVAILABLE;
            return ResponseEntity.status(status).body(new ApiError(e.getMessage()));
        }
    }
}
