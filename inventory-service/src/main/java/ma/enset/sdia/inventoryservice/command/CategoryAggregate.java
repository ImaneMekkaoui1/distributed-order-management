package ma.enset.sdia.inventoryservice.command;

import lombok.NoArgsConstructor;
import ma.enset.sdia.commonapi.inventory.InventoryApi.*;
import org.axonframework.commandhandling.CommandHandler;
import org.axonframework.eventsourcing.EventSourcingHandler;
import org.axonframework.modelling.command.AggregateIdentifier;
import org.axonframework.modelling.command.AggregateLifecycle;
import org.axonframework.spring.stereotype.Aggregate;

@Aggregate
@NoArgsConstructor
public class CategoryAggregate {

    @AggregateIdentifier
    private String categoryId;
    private String nom;
    private String description;

    @CommandHandler
    public CategoryAggregate(CreateCategoryCommand command) {
        if (command.getNom() == null || command.getNom().isBlank()) {
            throw new IllegalArgumentException("Le nom de la catégorie est obligatoire");
        }
        AggregateLifecycle.apply(CategoryCreatedEvent.builder()
                .id(command.getId())
                .nom(command.getNom())
                .description(command.getDescription())
                .build());
    }

    @EventSourcingHandler
    public void on(CategoryCreatedEvent event) {
        this.categoryId = event.getId();
        this.nom = event.getNom();
        this.description = event.getDescription();
    }
}
