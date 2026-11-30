package ma.enset.sdia.customerservice.query;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import ma.enset.sdia.commonapi.customer.CustomerApi.*;
import org.axonframework.config.ProcessingGroup;
import org.axonframework.eventhandling.EventHandler;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@ProcessingGroup("customer-query")
@RequiredArgsConstructor
@Slf4j
@Transactional
public class CustomerEventHandler {

    private final CustomerRepository customerRepository;

    @EventHandler
    public void on(CustomerCreatedEvent event) {
        log.info("Projection CustomerCreatedEvent id={}", event.getId());
        CustomerEntity entity = CustomerEntity.builder()
                .id(event.getId())
                .nom(event.getNom())
                .adresse(event.getAdresse())
                .email(event.getEmail())
                .telephone(event.getTelephone())
                .build();
        customerRepository.save(entity);
    }

    @EventHandler
    public void on(CustomerUpdatedEvent event) {
        log.info("Projection CustomerUpdatedEvent id={}", event.getId());
        customerRepository.findById(event.getId()).ifPresent(entity -> {
            entity.setNom(event.getNom());
            entity.setAdresse(event.getAdresse());
            entity.setEmail(event.getEmail());
            entity.setTelephone(event.getTelephone());
            customerRepository.save(entity);
        });
    }

    @EventHandler
    public void on(CustomerDeletedEvent event) {
        log.info("Projection CustomerDeletedEvent id={}", event.getId());
        customerRepository.deleteById(event.getId());
    }
}
