package ma.enset.sdia.inventoryservice.query;

import lombok.RequiredArgsConstructor;
import ma.enset.sdia.commonapi.inventory.InventoryApi.*;
import org.axonframework.queryhandling.QueryHandler;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class InventoryQueryHandler {

    private final CategoryRepository categoryRepository;
    private final ProductRepository productRepository;

    @QueryHandler
    public CategoryListResponse handle(GetAllCategoriesQuery query) {
        return new CategoryListResponse(categoryRepository.findAll().stream()
                .map(c -> CategoryResponseDTO.builder()
                        .id(c.getId())
                        .nom(c.getNom())
                        .description(c.getDescription())
                        .build())
                .toList());
    }

    @QueryHandler
    public CategoryResponseDTO handle(GetCategoryByIdQuery query) {
        return categoryRepository.findById(query.getId())
                .map(c -> CategoryResponseDTO.builder()
                        .id(c.getId())
                        .nom(c.getNom())
                        .description(c.getDescription())
                        .build())
                .orElseThrow(() -> new RuntimeException("Catégorie introuvable: " + query.getId()));
    }

    @QueryHandler
    public ProductListResponse handle(GetAllProductsQuery query) {
        return new ProductListResponse(productRepository.findAll().stream()
                .map(this::toDto)
                .toList());
    }

    @QueryHandler
    public ProductResponseDTO handle(GetProductByIdQuery query) {
        return productRepository.findById(query.getId())
                .map(this::toDto)
                .orElseThrow(() -> new RuntimeException("Produit introuvable: " + query.getId()));
    }

    @QueryHandler
    public ProductListResponse handle(GetProductsByCategoryQuery query) {
        return new ProductListResponse(productRepository.findByCategoryId(query.getCategoryId()).stream()
                .map(this::toDto)
                .toList());
    }

    private ProductResponseDTO toDto(ProductEntity p) {
        return ProductResponseDTO.builder()
                .id(p.getId())
                .nom(p.getNom())
                .prix(p.getPrix())
                .quantiteEnStock(p.getQuantiteEnStock())
                .etat(p.getEtat())
                .categoryId(p.getCategory() != null ? p.getCategory().getId() : null)
                .categoryName(p.getCategory() != null ? p.getCategory().getNom() : null)
                .build();
    }
}
