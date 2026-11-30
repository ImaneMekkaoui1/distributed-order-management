package ma.enset.sdia.analyticsservice.streams;

import lombok.extern.slf4j.Slf4j;
import ma.enset.sdia.analyticsservice.model.OrderWindowStats;
import ma.enset.sdia.commonapi.order.OrderApi.OrderAnalyticsEvent;
import org.apache.kafka.clients.admin.NewTopic;
import org.apache.kafka.common.serialization.Serdes;
import org.apache.kafka.common.utils.Bytes;
import org.apache.kafka.streams.StreamsBuilder;
import org.apache.kafka.streams.kstream.*;
import org.apache.kafka.streams.state.WindowStore;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.kafka.config.TopicBuilder;
import org.springframework.kafka.support.serializer.JsonSerde;

import java.time.Duration;

@Configuration
@Slf4j
public class OrderAnalyticsTopology {

    public static final String ANALYTICS_STORE = "orders-analytics-store";
    public static final String AGGREGATION_KEY = "ALL_ORDERS";

    @Value("${app.kafka.orders-topic:orders-events}")
    private String ordersTopic;

    @Value("${app.kafka.analytics-topic:orders-analytics-5s}")
    private String analyticsTopic;

    @Bean
    public NewTopic ordersEventsTopic() {
        return TopicBuilder.name(ordersTopic).partitions(1).replicas(1).build();
    }

    @Bean
    public NewTopic ordersAnalyticsTopic() {
        return TopicBuilder.name(analyticsTopic).partitions(1).replicas(1).build();
    }

    @Bean
    public KStream<String, OrderAnalyticsEvent> orderAnalyticsStream(StreamsBuilder builder) {
        JsonSerde<OrderAnalyticsEvent> eventSerde = new JsonSerde<>(OrderAnalyticsEvent.class);
        eventSerde.deserializer().addTrustedPackages("*");
        eventSerde.deserializer().setUseTypeHeaders(false);

        JsonSerde<OrderWindowStats> statsSerde = new JsonSerde<>(OrderWindowStats.class);
        statsSerde.deserializer().addTrustedPackages("*");

        KStream<String, OrderAnalyticsEvent> stream = builder.stream(
                ordersTopic,
                Consumed.with(Serdes.String(), eventSerde)
        );

        KTable<Windowed<String>, OrderWindowStats> windowedAgg = stream
                .peek((key, event) -> log.info("Kafka Streams received orderId={} amount={}",
                        event.getOrderId(), event.getTotalAmount()))
                .groupBy((key, event) -> AGGREGATION_KEY, Grouped.with(Serdes.String(), eventSerde))
                .windowedBy(TimeWindows.ofSizeWithNoGrace(Duration.ofSeconds(5)))
                .aggregate(
                        () -> new OrderWindowStats(0L, 0.0),
                        (key, event, aggregate) -> aggregate.add(event.getTotalAmount()),
                        Materialized.<String, OrderWindowStats, WindowStore<Bytes, byte[]>>as(ANALYTICS_STORE)
                                .withKeySerde(Serdes.String())
                                .withValueSerde(statsSerde)
                );

        windowedAgg.toStream()
                .map((windowedKey, stats) -> org.apache.kafka.streams.KeyValue.pair(
                        windowedKey.window().startTime() + " -> " + windowedKey.window().endTime(),
                        stats))
                .to(analyticsTopic, Produced.with(Serdes.String(), statsSerde));

        return stream;
    }
}
