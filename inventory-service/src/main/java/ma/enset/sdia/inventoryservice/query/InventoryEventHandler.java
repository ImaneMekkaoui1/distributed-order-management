package ma.enset.sdia.inventoryservice.query;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import ma.enset.sdia.commonapi.inventory.InventoryApi.*;
import org.axonframework.config.ProcessingGroup;
import org.axonframework.eventhandling.EventHandler;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@ProcessingGroup("inventory-query")
@RequiredArgsConstructor
@Slf4j
@Transactional
public class InventoryEventHandler {

    private final CategoryRepository categoryRepository;
    private final ProductRepository productRepository;

    @EventHandler
    public void on(CategoryCreatedEvent event) {
        log.info("Projection CategoryCreatedEvent id={}", event.getId());
        categoryRepository.save(CategoryEntity.builder()
                .id(event.getId())
                .nom(event.getNom())
                .description(event.getDescription())
                .build());
    }

    @EventHandler
    public void on(ProductCreatedEvent event) {
        log.info("Projection ProductCreatedEvent id={}", event.getId());
        CategoryEntity category = event.getCategoryId() != null
                ? categoryRepository.findById(event.getCategoryId()).orElse(null)
                : null;
        productRepository.save(ProductEntity.builder()
                .id(event.getId())
                .nom(event.getNom())
                .prix(event.getPrix())
                .quantiteEnStock(event.getQuantiteEnStock())
                .etat(event.getEtat())
                .category(category)
                .build());
    }

    @EventHandler
    public void on(ProductUpdatedEvent event) {
        log.info("Projection ProductUpdatedEvent id={}", event.getId());
        productRepository.findById(event.getId()).ifPresent(product -> {
            product.setNom(event.getNom());
            product.setPrix(event.getPrix());
            product.setQuantiteEnStock(event.getQuantiteEnStock());
            product.setEtat(event.getEtat());
            if (event.getCategoryId() != null) {
                categoryRepository.findById(event.getCategoryId()).ifPresent(product::setCategory);
            }
            productRepository.save(product);
        });
    }

    @EventHandler
    public void on(ProductStockUpdatedEvent event) {
        log.info("Projection ProductStockUpdatedEvent id={}", event.getId());
        productRepository.findById(event.getId()).ifPresent(product -> {
            product.setQuantiteEnStock(event.getQuantiteEnStock());
            product.setEtat(event.getEtat());
            productRepository.save(product);
        });
    }

    @EventHandler
    public void on(ProductStatusUpdatedEvent event) {
        log.info("Projection ProductStatusUpdatedEvent id={}", event.getId());
        productRepository.findById(event.getId()).ifPresent(product -> {
            product.setEtat(event.getEtat());
            productRepository.save(product);
        });
    }
}
