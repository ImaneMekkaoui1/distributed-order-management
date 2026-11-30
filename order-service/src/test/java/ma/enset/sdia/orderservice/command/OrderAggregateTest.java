package ma.enset.sdia.orderservice.command;

import ma.enset.sdia.commonapi.enums.OrderStatus;
import ma.enset.sdia.commonapi.order.OrderApi.*;
import org.axonframework.test.aggregate.AggregateTestFixture;
import org.axonframework.test.aggregate.FixtureConfiguration;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.LocalDateTime;
import java.util.List;

class OrderAggregateTest {

    private FixtureConfiguration<OrderAggregate> fixture;

    @BeforeEach
    void setUp() {
        fixture = new AggregateTestFixture<>(OrderAggregate.class);
    }

    @Test
    void shouldCreateOrderAndTransitionStatus() {
        LocalDateTime now = LocalDateTime.now();
        OrderLineDTO line = OrderLineDTO.builder()
                .id("line-1")
                .productId("prod-1")
                .quantite(2)
                .prixUnitaire(1500.0)
                .remise(10.0)
                .build();

        CreateOrderCommand cmd = CreateOrderCommand.builder()
                .id("ord-1")
                .customerId("cust-1")
                .dateCommande(now)
                .dateLivraison(now.plusDays(2))
                .adresseLivraison("Casablanca")
                .statut(OrderStatus.CREE)
                .orderLines(List.of(line))
                .build();

        fixture.givenNoPriorActivity()
                .when(cmd)
                .expectSuccessfulHandlerExecution()
                .expectEvents(OrderCreatedEvent.builder()
                        .id("ord-1")
                        .customerId("cust-1")
                        .dateCommande(now)
                        .dateLivraison(now.plusDays(2))
                        .adresseLivraison("Casablanca")
                        .statut(OrderStatus.CREE)
                        .orderLines(List.of(line))
                        .build());
    }
}
