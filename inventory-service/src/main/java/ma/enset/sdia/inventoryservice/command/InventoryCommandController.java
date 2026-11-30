package ma.enset.sdia.inventoryservice.command;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import ma.enset.sdia.commonapi.enums.ProductStatus;
import ma.enset.sdia.commonapi.inventory.InventoryApi.*;
import org.axonframework.commandhandling.gateway.CommandGateway;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;

@RestController
@RequestMapping("/api/inventory/commands")
@RequiredArgsConstructor
public class InventoryCommandController {

    private final CommandGateway commandGateway;

    @PostMapping("/categories")
    public CompletableFuture<ResponseEntity<Map<String, String>>> createCategory(@Valid @RequestBody CategoryRequest request) {
        String id = UUID.randomUUID().toString();
        return commandGateway.send(CreateCategoryCommand.builder()
                        .id(id)
                        .nom(request.getNom())
                        .description(request.getDescription())
                        .build())
                .thenApply(res -> ResponseEntity.status(HttpStatus.CREATED).body(Map.of("id", id, "status", "CREATED")));
    }

    @PostMapping("/products")
    public CompletableFuture<ResponseEntity<Map<String, String>>> createProduct(@Valid @RequestBody ProductRequest request) {
        String id = UUID.randomUUID().toString();
        return commandGateway.send(CreateProductCommand.builder()
                        .id(id)
                        .nom(request.getNom())
                        .prix(request.getPrix())
                        .quantiteEnStock(request.getQuantiteEnStock())
                        .etat(request.getEtat() != null ? request.getEtat() : ProductStatus.DISPONIBLE)
                        .categoryId(request.getCategoryId())
                        .build())
                .thenApply(res -> ResponseEntity.status(HttpStatus.CREATED).body(Map.of("id", id, "status", "CREATED")));
    }

    @PutMapping("/products/{id}")
    public CompletableFuture<ResponseEntity<Map<String, String>>> updateProduct(
            @PathVariable String id,
            @Valid @RequestBody ProductRequest request) {
        return commandGateway.send(UpdateProductCommand.builder()
                        .id(id)
                        .nom(request.getNom())
                        .prix(request.getPrix())
                        .quantiteEnStock(request.getQuantiteEnStock())
                        .etat(request.getEtat())
                        .categoryId(request.getCategoryId())
                        .build())
                .thenApply(res -> ResponseEntity.ok(Map.of("id", id, "status", "UPDATED")));
    }

    @PatchMapping("/products/{id}/stock")
    public CompletableFuture<ResponseEntity<Map<String, String>>> updateStock(
            @PathVariable String id,
            @RequestParam int delta) {
        return commandGateway.send(new UpdateProductStockCommand(id, delta))
                .thenApply(res -> ResponseEntity.ok(Map.of("id", id, "status", "STOCK_UPDATED")));
    }

    @PatchMapping("/products/{id}/status")
    public CompletableFuture<ResponseEntity<Map<String, String>>> updateStatus(
            @PathVariable String id,
            @RequestParam ProductStatus status) {
        return commandGateway.send(new UpdateProductStatusCommand(id, status))
                .thenApply(res -> ResponseEntity.ok(Map.of("id", id, "status", status.name())));
    }

    @Data
    public static class CategoryRequest {
        @NotBlank(message = "Le nom de la catégorie est obligatoire")
        private String nom;
        private String description;
    }

    @Data
    public static class ProductRequest {
        @NotBlank(message = "Le nom du produit est obligatoire")
        private String nom;
        @Min(value = 0, message = "Le prix doit être >= 0")
        private double prix;
        @Min(value = 0, message = "Le stock doit être >= 0")
        private int quantiteEnStock;
        private ProductStatus etat;
        @NotBlank(message = "La catégorie est obligatoire")
        private String categoryId;
    }
}
