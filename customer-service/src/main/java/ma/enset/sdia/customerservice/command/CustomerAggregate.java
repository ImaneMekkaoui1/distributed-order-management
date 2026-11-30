package ma.enset.sdia.customerservice.command;

import lombok.NoArgsConstructor;
import ma.enset.sdia.commonapi.customer.CustomerApi.*;
import org.axonframework.commandhandling.CommandHandler;
import org.axonframework.eventsourcing.EventSourcingHandler;
import org.axonframework.modelling.command.AggregateIdentifier;
import org.axonframework.modelling.command.AggregateLifecycle;
import org.axonframework.spring.stereotype.Aggregate;

@Aggregate
@NoArgsConstructor
public class CustomerAggregate {

    @AggregateIdentifier
    private String customerId;
    private String nom;
    private String adresse;
    private String email;
    private String telephone;
    private boolean deleted;

    @CommandHandler
    public CustomerAggregate(CreateCustomerCommand command) {
        if (command.getNom() == null || command.getNom().isBlank()) {
            throw new IllegalArgumentException("Le nom du client est obligatoire");
        }
        if (command.getEmail() == null || command.getEmail().isBlank()) {
            throw new IllegalArgumentException("L'adresse email du client est obligatoire");
        }
        AggregateLifecycle.apply(CustomerCreatedEvent.builder()
                .id(command.getId())
                .nom(command.getNom())
                .adresse(command.getAdresse())
                .email(command.getEmail())
                .telephone(command.getTelephone())
                .build());
    }

    @CommandHandler
    public void handle(UpdateCustomerCommand command) {
        if (deleted) {
            throw new IllegalStateException("Impossible de modifier un client supprimé: " + customerId);
        }
        AggregateLifecycle.apply(CustomerUpdatedEvent.builder()
                .id(command.getId())
                .nom(command.getNom())
                .adresse(command.getAdresse())
                .email(command.getEmail())
                .telephone(command.getTelephone())
                .build());
    }

    @CommandHandler
    public void handle(DeleteCustomerCommand command) {
        if (deleted) {
            throw new IllegalStateException("Client déjà supprimé: " + customerId);
        }
        AggregateLifecycle.apply(new CustomerDeletedEvent(command.getId()));
    }

    @EventSourcingHandler
    public void on(CustomerCreatedEvent event) {
        this.customerId = event.getId();
        this.nom = event.getNom();
        this.adresse = event.getAdresse();
        this.email = event.getEmail();
        this.telephone = event.getTelephone();
        this.deleted = false;
    }

    @EventSourcingHandler
    public void on(CustomerUpdatedEvent event) {
        this.nom = event.getNom();
        this.adresse = event.getAdresse();
        this.email = event.getEmail();
        this.telephone = event.getTelephone();
    }

    @EventSourcingHandler
    public void on(CustomerDeletedEvent event) {
        this.deleted = true;
    }
}
