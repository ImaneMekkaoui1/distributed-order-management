package ma.enset.sdia.orderservice.command;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import ma.enset.sdia.commonapi.enums.OrderStatus;
import ma.enset.sdia.commonapi.order.OrderApi.*;
import org.axonframework.commandhandling.gateway.CommandGateway;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;

@RestController
@RequestMapping("/api/orders/commands")
@RequiredArgsConstructor
public class OrderCommandController {

    private final CommandGateway commandGateway;

    @PostMapping
    public CompletableFuture<ResponseEntity<Map<String, String>>> createOrder(@Valid @RequestBody CreateOrderRequest request) {
        String orderId = UUID.randomUUID().toString();
        List<OrderLineDTO> lines = request.getOrderLines().stream()
                .map(line -> OrderLineDTO.builder()
                        .id(UUID.randomUUID().toString())
                        .productId(line.getProductId())
                        .quantite(line.getQuantite())
                        .prixUnitaire(line.getPrixUnitaire())
                        .remise(line.getRemise())
                        .build())
                .toList();

        return commandGateway.send(CreateOrderCommand.builder()
                        .id(orderId)
                        .customerId(request.getCustomerId())
                        .dateCommande(request.getDateCommande() != null ? request.getDateCommande() : LocalDateTime.now())
                        .dateLivraison(request.getDateLivraison())
                        .adresseLivraison(request.getAdresseLivraison())
                        .statut(request.getStatut() != null ? request.getStatut() : OrderStatus.CREE)
                        .orderLines(lines)
                        .build())
                .thenApply(res -> ResponseEntity.status(HttpStatus.CREATED).body(Map.of("id", orderId, "status", "CREATED")));
    }

    @PatchMapping("/{id}/status")
    public CompletableFuture<ResponseEntity<Map<String, String>>> updateOrderStatus(
            @PathVariable String id,
            @RequestParam OrderStatus status) {
        return commandGateway.send(new UpdateOrderStatusCommand(id, status))
                .thenApply(res -> ResponseEntity.ok(Map.of("id", id, "status", status.name())));
    }

    @Data
    public static class CreateOrderRequest {
        @NotBlank(message = "customerId est obligatoire")
        private String customerId;
        private LocalDateTime dateCommande;
        private LocalDateTime dateLivraison;
        @NotBlank(message = "adresseLivraison est obligatoire")
        private String adresseLivraison;
        private OrderStatus statut;
        @NotEmpty(message = "La commande doit contenir au moins une ligne")
        @Valid
        private List<OrderLineRequest> orderLines;
    }

    @Data
    public static class OrderLineRequest {
        @NotBlank(message = "productId est obligatoire")
        private String productId;
        @Min(value = 1, message = "quantite doit être >= 1")
        private int quantite;
        @Min(value = 0, message = "prixUnitaire doit être >= 0")
        private double prixUnitaire;
        @Min(value = 0, message = "remise doit être >= 0")
        private double remise;
    }
}
