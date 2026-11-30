package ma.enset.sdia.inventoryservice.command;

import lombok.NoArgsConstructor;
import ma.enset.sdia.commonapi.enums.ProductStatus;
import ma.enset.sdia.commonapi.inventory.InventoryApi.*;
import org.axonframework.commandhandling.CommandHandler;
import org.axonframework.eventsourcing.EventSourcingHandler;
import org.axonframework.modelling.command.AggregateIdentifier;
import org.axonframework.modelling.command.AggregateLifecycle;
import org.axonframework.spring.stereotype.Aggregate;

@Aggregate
@NoArgsConstructor
public class ProductAggregate {

    @AggregateIdentifier
    private String productId;
    private String nom;
    private double prix;
    private int quantiteEnStock;
    private ProductStatus etat;
    private String categoryId;

    @CommandHandler
    public ProductAggregate(CreateProductCommand command) {
        if (command.getPrix() < 0) {
            throw new IllegalArgumentException("Le prix du produit ne peut pas être négatif");
        }
        if (command.getQuantiteEnStock() < 0) {
            throw new IllegalArgumentException("La quantité en stock ne peut pas être négative");
        }
        ProductStatus initialStatus = command.getEtat() != null
                ? command.getEtat()
                : (command.getQuantiteEnStock() > 0 ? ProductStatus.DISPONIBLE : ProductStatus.RUPTURE);

        AggregateLifecycle.apply(ProductCreatedEvent.builder()
                .id(command.getId())
                .nom(command.getNom())
                .prix(command.getPrix())
                .quantiteEnStock(command.getQuantiteEnStock())
                .etat(initialStatus)
                .categoryId(command.getCategoryId())
                .build());
    }

    @CommandHandler
    public void handle(UpdateProductCommand command) {
        if (command.getPrix() < 0 || command.getQuantiteEnStock() < 0) {
            throw new IllegalArgumentException("Prix ou stock invalide");
        }
        AggregateLifecycle.apply(ProductUpdatedEvent.builder()
                .id(command.getId())
                .nom(command.getNom())
                .prix(command.getPrix())
                .quantiteEnStock(command.getQuantiteEnStock())
                .etat(command.getEtat() != null ? command.getEtat() : this.etat)
                .categoryId(command.getCategoryId() != null ? command.getCategoryId() : this.categoryId)
                .build());
    }

    @CommandHandler
    public void handle(UpdateProductStockCommand command) {
        int nextStock = this.quantiteEnStock + command.getQuantiteDelta();
        if (nextStock < 0) {
            throw new IllegalStateException("Stock insuffisant pour le produit " + productId);
        }
        ProductStatus nextStatus = this.etat;
        if (nextStock == 0 && this.etat == ProductStatus.DISPONIBLE) {
            nextStatus = ProductStatus.RUPTURE;
        } else if (nextStock > 0 && this.etat == ProductStatus.RUPTURE) {
            nextStatus = ProductStatus.DISPONIBLE;
        }
        AggregateLifecycle.apply(ProductStockUpdatedEvent.builder()
                .id(command.getId())
                .quantiteEnStock(nextStock)
                .etat(nextStatus)
                .build());
    }

    @CommandHandler
    public void handle(UpdateProductStatusCommand command) {
        AggregateLifecycle.apply(new ProductStatusUpdatedEvent(command.getId(), command.getEtat()));
    }

    @EventSourcingHandler
    public void on(ProductCreatedEvent event) {
        this.productId = event.getId();
        this.nom = event.getNom();
        this.prix = event.getPrix();
        this.quantiteEnStock = event.getQuantiteEnStock();
        this.etat = event.getEtat();
        this.categoryId = event.getCategoryId();
    }

    @EventSourcingHandler
    public void on(ProductUpdatedEvent event) {
        this.nom = event.getNom();
        this.prix = event.getPrix();
        this.quantiteEnStock = event.getQuantiteEnStock();
        this.etat = event.getEtat();
        this.categoryId = event.getCategoryId();
    }

    @EventSourcingHandler
    public void on(ProductStockUpdatedEvent event) {
        this.quantiteEnStock = event.getQuantiteEnStock();
        this.etat = event.getEtat();
    }

    @EventSourcingHandler
    public void on(ProductStatusUpdatedEvent event) {
        this.etat = event.getEtat();
    }
}
