package ma.enset.sdia.orderservice.query;

import lombok.RequiredArgsConstructor;
import ma.enset.sdia.commonapi.order.OrderApi.*;
import org.axonframework.messaging.responsetypes.ResponseTypes;
import org.axonframework.queryhandling.QueryGateway;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.concurrent.CompletableFuture;

@RestController
@RequestMapping("/api/orders/queries")
@RequiredArgsConstructor
public class OrderQueryController {

    private final QueryGateway queryGateway;

    @GetMapping
    public CompletableFuture<List<OrderResponseDTO>> getAllOrders() {
        return queryGateway.query(new GetAllOrdersQuery(),
                        ResponseTypes.instanceOf(OrderListResponse.class))
                .thenApply(OrderListResponse::getItems);
    }

    @GetMapping("/{id}")
    public CompletableFuture<OrderResponseDTO> getOrderById(@PathVariable String id) {
        return queryGateway.query(new GetOrderByIdQuery(id),
                ResponseTypes.instanceOf(OrderResponseDTO.class));
    }

    @GetMapping("/customer/{customerId}")
    public CompletableFuture<List<OrderResponseDTO>> getOrdersByCustomer(@PathVariable String customerId) {
        return queryGateway.query(new GetOrdersByCustomerQuery(customerId),
                        ResponseTypes.instanceOf(OrderListResponse.class))
                .thenApply(OrderListResponse::getItems);
    }
}
