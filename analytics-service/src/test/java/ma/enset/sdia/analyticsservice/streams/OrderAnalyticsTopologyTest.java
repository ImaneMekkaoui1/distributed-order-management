package ma.enset.sdia.analyticsservice.streams;

import ma.enset.sdia.analyticsservice.model.OrderWindowStats;
import ma.enset.sdia.commonapi.enums.OrderStatus;
import ma.enset.sdia.commonapi.order.OrderApi.OrderAnalyticsEvent;
import org.apache.kafka.common.serialization.Serdes;
import org.apache.kafka.streams.*;
import org.apache.kafka.streams.state.WindowStore;
import org.apache.kafka.streams.state.WindowStoreIterator;
import org.junit.jupiter.api.Test;
import org.springframework.kafka.support.serializer.JsonSerde;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Instant;
import java.util.Properties;

import static org.assertj.core.api.Assertions.assertThat;

class OrderAnalyticsTopologyTest {

    @Test
    void shouldAggregateOrderCountAndTotalOverFiveSecondWindow() {
        OrderAnalyticsTopology topologyConfig = new OrderAnalyticsTopology();
        ReflectionTestUtils.setField(topologyConfig, "ordersTopic", "orders-events");
        ReflectionTestUtils.setField(topologyConfig, "analyticsTopic", "orders-analytics-5s");

        StreamsBuilder builder = new StreamsBuilder();
        topologyConfig.orderAnalyticsStream(builder);

        Properties props = new Properties();
        props.put(StreamsConfig.APPLICATION_ID_CONFIG, "test-analytics");
        props.put(StreamsConfig.BOOTSTRAP_SERVERS_CONFIG, "dummy:9092");

        try (TopologyTestDriver driver = new TopologyTestDriver(builder.build(), props)) {
            JsonSerde<OrderAnalyticsEvent> eventSerde = new JsonSerde<>(OrderAnalyticsEvent.class);
            TestInputTopic<String, OrderAnalyticsEvent> input = driver.createInputTopic(
                    "orders-events",
                    Serdes.String().serializer(),
                    eventSerde.serializer()
            );

            Instant base = Instant.parse("2026-11-30T16:30:01Z");
            input.pipeInput("ord-1", OrderAnalyticsEvent.builder()
                    .orderId("ord-1").customerId("cust-1").statut(OrderStatus.CREE)
                    .totalAmount(1200.0).timestamp(base).build(), base);
            input.pipeInput("ord-2", OrderAnalyticsEvent.builder()
                    .orderId("ord-2").customerId("cust-2").statut(OrderStatus.CREE)
                    .totalAmount(800.0).timestamp(base.plusSeconds(2)).build(), base.plusSeconds(2));

            WindowStore<String, OrderWindowStats> store = driver.getWindowStore(OrderAnalyticsTopology.ANALYTICS_STORE);
            try (WindowStoreIterator<OrderWindowStats> it = store.fetch(
                    OrderAnalyticsTopology.AGGREGATION_KEY,
                    base.minusSeconds(5),
                    base.plusSeconds(10))) {
                assertThat(it.hasNext()).isTrue();
                OrderWindowStats stats = it.next().value;
                assertThat(stats.getOrderCount()).isEqualTo(2L);
                assertThat(stats.getTotalAmount()).isEqualTo(2000.0);
            }
        }
    }
}
