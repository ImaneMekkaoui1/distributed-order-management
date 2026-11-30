package ma.enset.sdia.analyticsservice.web;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import ma.enset.sdia.analyticsservice.model.OrderWindowStats;
import ma.enset.sdia.analyticsservice.model.WindowAnalyticsDTO;
import ma.enset.sdia.analyticsservice.streams.OrderAnalyticsTopology;
import org.apache.kafka.streams.KafkaStreams;
import org.apache.kafka.streams.StoreQueryParameters;
import org.apache.kafka.streams.state.QueryableStoreTypes;
import org.apache.kafka.streams.state.ReadOnlyWindowStore;
import org.apache.kafka.streams.state.WindowStoreIterator;
import org.springframework.http.MediaType;
import org.springframework.kafka.config.StreamsBuilderFactoryBean;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

@RestController
@RequestMapping("/api/analytics")
@RequiredArgsConstructor
@Slf4j
public class AnalyticsController {

    private final StreamsBuilderFactoryBean streamsBuilderFactoryBean;
    private final OrderAnalyticsTopology topology;

    @GetMapping("/windows")
    public List<WindowAnalyticsDTO> getWindowedAnalytics() {
        Map<Instant, WindowAnalyticsDTO> merged = new TreeMap<>();
        for (WindowAnalyticsDTO dto : topology.getRecentWindowsSnapshot()) {
            merged.put(dto.getWindowStart(), dto);
        }

        KafkaStreams kafkaStreams = streamsBuilderFactoryBean.getKafkaStreams();
        if (kafkaStreams != null && kafkaStreams.state() == KafkaStreams.State.RUNNING) {
            try {
                ReadOnlyWindowStore<String, OrderWindowStats> store = kafkaStreams.store(
                        StoreQueryParameters.fromNameAndType(
                                OrderAnalyticsTopology.ANALYTICS_STORE,
                                QueryableStoreTypes.windowStore()
                        )
                );
                Instant now = Instant.now();
                Instant from = now.minusSeconds(3600);
                try (WindowStoreIterator<OrderWindowStats> iterator =
                             store.fetch(OrderAnalyticsTopology.AGGREGATION_KEY, from, now.plusSeconds(10))) {
                    while (iterator.hasNext()) {
                        var entry = iterator.next();
                        Instant start = Instant.ofEpochMilli(entry.key);
                        merged.put(start, WindowAnalyticsDTO.builder()
                                .windowStart(start)
                                .windowEnd(start.plusSeconds(5))
                                .orderCount(entry.value.getOrderCount())
                                .totalAmount(entry.value.getTotalAmount())
                                .build());
                    }
                }
            } catch (Exception ex) {
                log.warn("State store query warning: {}", ex.getMessage());
            }
        }
        return new ArrayList<>(merged.values());
    }

    @GetMapping("/summary")
    public Map<String, Object> getSummary() {
        List<WindowAnalyticsDTO> windows = getWindowedAnalytics();
        long totalOrders = windows.stream().mapToLong(WindowAnalyticsDTO::getOrderCount).sum();
        double totalRevenue = Math.round(windows.stream().mapToDouble(WindowAnalyticsDTO::getTotalAmount).sum() * 100.0) / 100.0;
        WindowAnalyticsDTO latest = windows.isEmpty() ? null : windows.get(windows.size() - 1);
        return Map.of(
                "windowDurationSeconds", 5,
                "activeWindows", windows.size(),
                "totalOrdersLast5Min", totalOrders,
                "totalAmountLast5Min", totalRevenue,
                "latestWindow", latest != null ? latest : Map.of("orderCount", 0, "totalAmount", 0.0)
        );
    }

    @GetMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter streamAnalytics() {
        SseEmitter emitter = new SseEmitter(0L);
        ScheduledExecutorService executor = Executors.newSingleThreadScheduledExecutor();
        executor.scheduleAtFixedRate(() -> {
            try {
                emitter.send(SseEmitter.event()
                        .name("analytics")
                        .data(getWindowedAnalytics()));
            } catch (IOException | IllegalStateException ex) {
                emitter.complete();
                executor.shutdown();
            }
        }, 0, 2, TimeUnit.SECONDS);

        emitter.onCompletion(executor::shutdown);
        emitter.onTimeout(executor::shutdown);
        emitter.onError(t -> executor.shutdown());
        return emitter;
    }
}
