package ma.enset.sdia.inventoryservice.query;

import lombok.RequiredArgsConstructor;
import ma.enset.sdia.commonapi.inventory.InventoryApi.*;
import org.axonframework.messaging.responsetypes.ResponseTypes;
import org.axonframework.queryhandling.QueryGateway;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.concurrent.CompletableFuture;

@RestController
@RequestMapping("/api/inventory/queries")
@RequiredArgsConstructor
public class InventoryQueryController {

    private final QueryGateway queryGateway;

    @GetMapping("/categories")
    public CompletableFuture<List<CategoryResponseDTO>> getAllCategories() {
        return queryGateway.query(new GetAllCategoriesQuery(),
                        ResponseTypes.instanceOf(CategoryListResponse.class))
                .thenApply(CategoryListResponse::getItems);
    }

    @GetMapping("/categories/{id}")
    public CompletableFuture<CategoryResponseDTO> getCategoryById(@PathVariable String id) {
        return queryGateway.query(new GetCategoryByIdQuery(id),
                ResponseTypes.instanceOf(CategoryResponseDTO.class));
    }

    @GetMapping("/products")
    public CompletableFuture<List<ProductResponseDTO>> getAllProducts() {
        return queryGateway.query(new GetAllProductsQuery(),
                        ResponseTypes.instanceOf(ProductListResponse.class))
                .thenApply(ProductListResponse::getItems);
    }

    @GetMapping("/products/{id}")
    public CompletableFuture<ProductResponseDTO> getProductById(@PathVariable String id) {
        return queryGateway.query(new GetProductByIdQuery(id),
                ResponseTypes.instanceOf(ProductResponseDTO.class));
    }

    @GetMapping("/categories/{categoryId}/products")
    public CompletableFuture<List<ProductResponseDTO>> getProductsByCategory(@PathVariable String categoryId) {
        return queryGateway.query(new GetProductsByCategoryQuery(categoryId),
                        ResponseTypes.instanceOf(ProductListResponse.class))
                .thenApply(ProductListResponse::getItems);
    }
}
