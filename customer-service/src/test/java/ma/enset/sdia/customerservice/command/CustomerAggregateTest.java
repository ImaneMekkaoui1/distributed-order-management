package ma.enset.sdia.customerservice.command;

import ma.enset.sdia.commonapi.customer.CustomerApi.*;
import org.axonframework.test.aggregate.AggregateTestFixture;
import org.axonframework.test.aggregate.FixtureConfiguration;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class CustomerAggregateTest {

    private FixtureConfiguration<CustomerAggregate> fixture;

    @BeforeEach
    void setUp() {
        fixture = new AggregateTestFixture<>(CustomerAggregate.class);
    }

    @Test
    void shouldEmitCustomerCreatedEventOnCreateCommand() {
        CreateCustomerCommand cmd = CreateCustomerCommand.builder()
                .id("cust-1")
                .nom("Imane Mekkaoui")
                .adresse("Casablanca, Maroc")
                .email("imane@enset.ma")
                .telephone("+212600000001")
                .build();

        CustomerCreatedEvent expected = CustomerCreatedEvent.builder()
                .id("cust-1")
                .nom("Imane Mekkaoui")
                .adresse("Casablanca, Maroc")
                .email("imane@enset.ma")
                .telephone("+212600000001")
                .build();

        fixture.givenNoPriorActivity()
                .when(cmd)
                .expectSuccessfulHandlerExecution()
                .expectEvents(expected);
    }

    @Test
    void shouldEmitCustomerUpdatedEventOnUpdateCommand() {
        CustomerCreatedEvent prior = CustomerCreatedEvent.builder()
                .id("cust-1")
                .nom("Imane")
                .adresse("Rabat")
                .email("imane@enset.ma")
                .telephone("0600000000")
                .build();

        UpdateCustomerCommand cmd = UpdateCustomerCommand.builder()
                .id("cust-1")
                .nom("Imane Mekkaoui")
                .adresse("Casablanca")
                .email("imane@enset.ma")
                .telephone("0611111111")
                .build();

        fixture.given(prior)
                .when(cmd)
                .expectSuccessfulHandlerExecution()
                .expectEvents(CustomerUpdatedEvent.builder()
                        .id("cust-1")
                        .nom("Imane Mekkaoui")
                        .adresse("Casablanca")
                        .email("imane@enset.ma")
                        .telephone("0611111111")
                        .build());
    }
}
