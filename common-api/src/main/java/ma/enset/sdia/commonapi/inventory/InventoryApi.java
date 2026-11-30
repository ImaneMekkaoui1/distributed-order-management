package ma.enset.sdia.commonapi.inventory;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import ma.enset.sdia.commonapi.enums.ProductStatus;
import org.axonframework.modelling.command.TargetAggregateIdentifier;

public final class InventoryApi {
    private InventoryApi() {}

    // ===== CATEGORY =====
    @Data @NoArgsConstructor @AllArgsConstructor @Builder
    public static class CreateCategoryCommand {
        @TargetAggregateIdentifier
        private String id;
        private String nom;
        private String description;
    }

    @Data @NoArgsConstructor @AllArgsConstructor @Builder
    public static class CategoryCreatedEvent {
        private String id;
        private String nom;
        private String description;
    }

    @Data @NoArgsConstructor
    public static class GetAllCategoriesQuery {
        private String scope = "ALL";
    }

    @Data @NoArgsConstructor @AllArgsConstructor
    public static class GetCategoryByIdQuery {
        private String id;
    }

    @Data @NoArgsConstructor @AllArgsConstructor @Builder
    public static class CategoryResponseDTO {
        private String id;
        private String nom;
        private String description;
    }

    @Data @NoArgsConstructor @AllArgsConstructor
    public static class CategoryListResponse {
        private java.util.List<CategoryResponseDTO> items;
    }

    // ===== PRODUCT =====
    @Data @NoArgsConstructor @AllArgsConstructor @Builder
    public static class CreateProductCommand {
        @TargetAggregateIdentifier
        private String id;
        private String nom;
        private double prix;
        private int quantiteEnStock;
        private ProductStatus etat;
        private String categoryId;
    }

    @Data @NoArgsConstructor @AllArgsConstructor @Builder
    public static class UpdateProductCommand {
        @TargetAggregateIdentifier
        private String id;
        private String nom;
        private double prix;
        private int quantiteEnStock;
        private ProductStatus etat;
        private String categoryId;
    }

    @Data @NoArgsConstructor @AllArgsConstructor @Builder
    public static class UpdateProductStockCommand {
        @TargetAggregateIdentifier
        private String id;
        private int quantiteDelta;
    }

    @Data @NoArgsConstructor @AllArgsConstructor
    public static class UpdateProductStatusCommand {
        @TargetAggregateIdentifier
        private String id;
        private ProductStatus etat;
    }

    @Data @NoArgsConstructor @AllArgsConstructor @Builder
    public static class ProductCreatedEvent {
        private String id;
        private String nom;
        private double prix;
        private int quantiteEnStock;
        private ProductStatus etat;
        private String categoryId;
    }

    @Data @NoArgsConstructor @AllArgsConstructor @Builder
    public static class ProductUpdatedEvent {
        private String id;
        private String nom;
        private double prix;
        private int quantiteEnStock;
        private ProductStatus etat;
        private String categoryId;
    }

    @Data @NoArgsConstructor @AllArgsConstructor @Builder
    public static class ProductStockUpdatedEvent {
        private String id;
        private int quantiteEnStock;
        private ProductStatus etat;
    }

    @Data @NoArgsConstructor @AllArgsConstructor
    public static class ProductStatusUpdatedEvent {
        private String id;
        private ProductStatus etat;
    }

    @Data @NoArgsConstructor
    public static class GetAllProductsQuery {
        private String scope = "ALL";
    }

    @Data @NoArgsConstructor @AllArgsConstructor
    public static class GetProductByIdQuery {
        private String id;
    }

    @Data @NoArgsConstructor @AllArgsConstructor
    public static class GetProductsByCategoryQuery {
        private String categoryId;
    }

    @Data @NoArgsConstructor @AllArgsConstructor @Builder
    public static class ProductResponseDTO {
        private String id;
        private String nom;
        private double prix;
        private int quantiteEnStock;
        private ProductStatus etat;
        private String categoryId;
        private String categoryName;
    }

    @Data @NoArgsConstructor @AllArgsConstructor
    public static class ProductListResponse {
        private java.util.List<ProductResponseDTO> items;
    }
}
