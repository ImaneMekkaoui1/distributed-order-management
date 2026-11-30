package ma.enset.sdia.inventoryservice.query;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import ma.enset.sdia.commonapi.enums.ProductStatus;

@Entity
@Table(name = "products")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProductEntity {
    @Id
    private String id;
    private String nom;
    private double prix;
    private int quantiteEnStock;

    @Enumerated(EnumType.STRING)
    private ProductStatus etat;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "category_id")
    private CategoryEntity category;
}
