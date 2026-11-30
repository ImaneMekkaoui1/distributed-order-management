package ma.enset.sdia.inventoryservice.command;

import ma.enset.sdia.commonapi.enums.ProductStatus;
import ma.enset.sdia.commonapi.inventory.InventoryApi.*;
import org.axonframework.test.aggregate.AggregateTestFixture;
import org.axonframework.test.aggregate.FixtureConfiguration;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class ProductAggregateTest {

    private FixtureConfiguration<ProductAggregate> fixture;

    @BeforeEach
    void setUp() {
        fixture = new AggregateTestFixture<>(ProductAggregate.class);
    }

    @Test
    void shouldTransitionToRuptureWhenStockDropsToZero() {
        ProductCreatedEvent created = ProductCreatedEvent.builder()
                .id("prod-1")
                .nom("MacBook Pro M3")
                .prix(25000.0)
                .quantiteEnStock(2)
                .etat(ProductStatus.DISPONIBLE)
                .categoryId("cat-1")
                .build();

        fixture.given(created)
                .when(new UpdateProductStockCommand("prod-1", -2))
                .expectSuccessfulHandlerExecution()
                .expectEvents(ProductStockUpdatedEvent.builder()
                        .id("prod-1")
                        .quantiteEnStock(0)
                        .etat(ProductStatus.RUPTURE)
                        .build());
    }
}
