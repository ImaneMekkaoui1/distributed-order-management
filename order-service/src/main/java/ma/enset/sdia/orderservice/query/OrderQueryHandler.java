package ma.enset.sdia.orderservice.query;

import lombok.RequiredArgsConstructor;
import ma.enset.sdia.commonapi.order.OrderApi.*;
import org.axonframework.queryhandling.QueryHandler;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class OrderQueryHandler {

    private final OrderRepository orderRepository;

    @QueryHandler
    public OrderListResponse handle(GetAllOrdersQuery query) {
        return new OrderListResponse(orderRepository.findAll().stream()
                .map(this::toDto)
                .toList());
    }

    @QueryHandler
    public OrderResponseDTO handle(GetOrderByIdQuery query) {
        return orderRepository.findById(query.getId())
                .map(this::toDto)
                .orElseThrow(() -> new RuntimeException("Commande introuvable: " + query.getId()));
    }

    @QueryHandler
    public OrderListResponse handle(GetOrdersByCustomerQuery query) {
        return new OrderListResponse(orderRepository.findByCustomerId(query.getCustomerId()).stream()
                .map(this::toDto)
                .toList());
    }

    private OrderResponseDTO toDto(OrderEntity order) {
        List<OrderLineDTO> lineDTOs = order.getOrderLines().stream()
                .map(l -> OrderLineDTO.builder()
                        .id(l.getId())
                        .productId(l.getProductId())
                        .quantite(l.getQuantite())
                        .prixUnitaire(l.getPrixUnitaire())
                        .remise(l.getRemise())
                        .build())
                .toList();

        double totalAmount = order.getOrderLines().stream()
                .mapToDouble(l -> l.getQuantite() * l.getPrixUnitaire() * (1.0 - l.getRemise() / 100.0))
                .sum();

        return OrderResponseDTO.builder()
                .id(order.getId())
                .customerId(order.getCustomerId())
                .dateCommande(order.getDateCommande())
                .dateLivraison(order.getDateLivraison())
                .adresseLivraison(order.getAdresseLivraison())
                .statut(order.getStatut())
                .totalAmount(Math.round(totalAmount * 100.0) / 100.0)
                .orderLines(lineDTOs)
                .build();
    }
}
