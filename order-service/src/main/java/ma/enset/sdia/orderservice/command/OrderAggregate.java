package ma.enset.sdia.orderservice.command;

import lombok.NoArgsConstructor;
import ma.enset.sdia.commonapi.enums.OrderStatus;
import ma.enset.sdia.commonapi.order.OrderApi.*;
import org.axonframework.commandhandling.CommandHandler;
import org.axonframework.eventsourcing.EventSourcingHandler;
import org.axonframework.modelling.command.AggregateIdentifier;
import org.axonframework.modelling.command.AggregateLifecycle;
import org.axonframework.spring.stereotype.Aggregate;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Aggregate
@NoArgsConstructor
public class OrderAggregate {

    @AggregateIdentifier
    private String orderId;
    private String customerId;
    private LocalDateTime dateCommande;
    private LocalDateTime dateLivraison;
    private String adresseLivraison;
    private OrderStatus statut;
    private List<OrderLineDTO> orderLines;

    @CommandHandler
    public OrderAggregate(CreateOrderCommand command) {
        if (command.getCustomerId() == null || command.getCustomerId().isBlank()) {
            throw new IllegalArgumentException("Le client est obligatoire pour créer une commande");
        }
        if (command.getOrderLines() == null || command.getOrderLines().isEmpty()) {
            throw new IllegalArgumentException("Une commande doit contenir au moins une ligne de commande");
        }
        List<OrderLineDTO> normalizedLines = new ArrayList<>();
        for (OrderLineDTO line : command.getOrderLines()) {
            if (line.getQuantite() <= 0) {
                throw new IllegalArgumentException("La quantité doit être positive");
            }
            normalizedLines.add(OrderLineDTO.builder()
                    .id(line.getId() != null && !line.getId().isBlank() ? line.getId() : UUID.randomUUID().toString())
                    .productId(line.getProductId())
                    .quantite(line.getQuantite())
                    .prixUnitaire(line.getPrixUnitaire())
                    .remise(line.getRemise())
                    .build());
        }

        LocalDateTime orderDate = command.getDateCommande() != null ? command.getDateCommande() : LocalDateTime.now();
        LocalDateTime deliveryDate = command.getDateLivraison() != null ? command.getDateLivraison() : orderDate.plusDays(3);
        OrderStatus initialStatus = command.getStatut() != null ? command.getStatut() : OrderStatus.CREE;

        AggregateLifecycle.apply(OrderCreatedEvent.builder()
                .id(command.getId())
                .customerId(command.getCustomerId())
                .dateCommande(orderDate)
                .dateLivraison(deliveryDate)
                .adresseLivraison(command.getAdresseLivraison())
                .statut(initialStatus)
                .orderLines(normalizedLines)
                .build());
    }

    @CommandHandler
    public void handle(UpdateOrderStatusCommand command) {
        if (this.statut == OrderStatus.ABANDONNEE || this.statut == OrderStatus.LIVREE) {
            throw new IllegalStateException("Impossible de changer le statut d'une commande " + this.statut);
        }
        AggregateLifecycle.apply(new OrderStatusUpdatedEvent(command.getId(), command.getStatut()));
    }

    @EventSourcingHandler
    public void on(OrderCreatedEvent event) {
        this.orderId = event.getId();
        this.customerId = event.getCustomerId();
        this.dateCommande = event.getDateCommande();
        this.dateLivraison = event.getDateLivraison();
        this.adresseLivraison = event.getAdresseLivraison();
        this.statut = event.getStatut();
        this.orderLines = event.getOrderLines();
    }

    @EventSourcingHandler
    public void on(OrderStatusUpdatedEvent event) {
        this.statut = event.getStatut();
    }
}
