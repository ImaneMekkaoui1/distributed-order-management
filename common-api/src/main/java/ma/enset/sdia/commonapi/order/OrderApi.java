package ma.enset.sdia.commonapi.order;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import ma.enset.sdia.commonapi.enums.OrderStatus;
import org.axonframework.modelling.command.TargetAggregateIdentifier;

import java.time.Instant;
import java.time.LocalDateTime;
import java.util.List;

public final class OrderApi {
    private OrderApi() {}

    @Data @NoArgsConstructor @AllArgsConstructor @Builder
    public static class OrderLineDTO {
        private String id;
        private String productId;
        private int quantite;
        private double prixUnitaire;
        private double remise;
    }

    @Data @NoArgsConstructor @AllArgsConstructor @Builder
    public static class CreateOrderCommand {
        @TargetAggregateIdentifier
        private String id;
        private String customerId;
        private LocalDateTime dateCommande;
        private LocalDateTime dateLivraison;
        private String adresseLivraison;
        private OrderStatus statut;
        private List<OrderLineDTO> orderLines;
    }

    @Data @NoArgsConstructor @AllArgsConstructor
    public static class UpdateOrderStatusCommand {
        @TargetAggregateIdentifier
        private String id;
        private OrderStatus statut;
    }

    @Data @NoArgsConstructor @AllArgsConstructor @Builder
    public static class OrderCreatedEvent {
        private String id;
        private String customerId;
        private LocalDateTime dateCommande;
        private LocalDateTime dateLivraison;
        private String adresseLivraison;
        private OrderStatus statut;
        private List<OrderLineDTO> orderLines;
    }

    @Data @NoArgsConstructor @AllArgsConstructor
    public static class OrderStatusUpdatedEvent {
        private String id;
        private OrderStatus statut;
    }

    @Data @NoArgsConstructor
    public static class GetAllOrdersQuery {
        private String scope = "ALL";
    }

    @Data @NoArgsConstructor @AllArgsConstructor
    public static class GetOrderByIdQuery {
        private String id;
    }

    @Data @NoArgsConstructor @AllArgsConstructor
    public static class GetOrdersByCustomerQuery {
        private String customerId;
    }

    @Data @NoArgsConstructor @AllArgsConstructor @Builder
    public static class OrderResponseDTO {
        private String id;
        private String customerId;
        private LocalDateTime dateCommande;
        private LocalDateTime dateLivraison;
        private String adresseLivraison;
        private OrderStatus statut;
        private double totalAmount;
        private List<OrderLineDTO> orderLines;
    }

    @Data @NoArgsConstructor @AllArgsConstructor
    public static class OrderListResponse {
        private List<OrderResponseDTO> items;
    }

    /** Event published to Kafka topic `orders-events` for Real-Time Kafka Streams Analytics */
    @Data @NoArgsConstructor @AllArgsConstructor @Builder
    public static class OrderAnalyticsEvent {
        private String orderId;
        private String customerId;
        private OrderStatus statut;
        private double totalAmount;
        private Instant timestamp;
    }
}
