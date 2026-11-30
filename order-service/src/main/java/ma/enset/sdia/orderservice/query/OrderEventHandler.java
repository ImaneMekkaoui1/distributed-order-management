package ma.enset.sdia.orderservice.query;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import ma.enset.sdia.commonapi.order.OrderApi.*;
import org.axonframework.config.ProcessingGroup;
import org.axonframework.eventhandling.EventHandler;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

@Service
@ProcessingGroup("order-query")
@RequiredArgsConstructor
@Slf4j
@Transactional
public class OrderEventHandler {

    private final OrderRepository orderRepository;
    private final KafkaTemplate<String, OrderAnalyticsEvent> kafkaTemplate;

    @Value("${app.kafka.orders-topic:orders-events}")
    private String ordersTopic;

    @EventHandler
    public void on(OrderCreatedEvent event) {
        log.info("Projection OrderCreatedEvent id={}", event.getId());
        OrderEntity order = OrderEntity.builder()
                .id(event.getId())
                .customerId(event.getCustomerId())
                .dateCommande(event.getDateCommande())
                .dateLivraison(event.getDateLivraison())
                .adresseLivraison(event.getAdresseLivraison())
                .statut(event.getStatut())
                .build();

        List<OrderLineEntity> lines = event.getOrderLines().stream()
                .map(dto -> OrderLineEntity.builder()
                        .id(dto.getId())
                        .productId(dto.getProductId())
                        .quantite(dto.getQuantite())
                        .prixUnitaire(dto.getPrixUnitaire())
                        .remise(dto.getRemise())
                        .order(order)
                        .build())
                .toList();
        order.setOrderLines(lines);
        orderRepository.save(order);

        double totalAmount = event.getOrderLines().stream()
                .mapToDouble(l -> l.getQuantite() * l.getPrixUnitaire() * (1.0 - l.getRemise() / 100.0))
                .sum();

        OrderAnalyticsEvent analyticsEvent = OrderAnalyticsEvent.builder()
                .orderId(event.getId())
                .customerId(event.getCustomerId())
                .statut(event.getStatut())
                .totalAmount(Math.round(totalAmount * 100.0) / 100.0)
                .timestamp(Instant.now())
                .build();

        try {
            kafkaTemplate.send(ordersTopic, event.getId(), analyticsEvent);
            log.info("Published OrderAnalyticsEvent to Kafka topic={} orderId={} total={}",
                    ordersTopic, event.getId(), analyticsEvent.getTotalAmount());
        } catch (Exception ex) {
            log.warn("Could not publish OrderAnalyticsEvent to Kafka: {}", ex.getMessage());
        }
    }

    @EventHandler
    public void on(OrderStatusUpdatedEvent event) {
        log.info("Projection OrderStatusUpdatedEvent id={} statut={}", event.getId(), event.getStatut());
        orderRepository.findById(event.getId()).ifPresent(order -> {
            order.setStatut(event.getStatut());
            orderRepository.save(order);
        });
    }
}
