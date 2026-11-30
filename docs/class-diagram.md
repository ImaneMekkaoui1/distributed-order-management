# Diagramme de Classe Global du Projet

**Étudiante :** Imane Mekkaoui  
**Filière :** Master SDIA — Module Systèmes Distribués  

---

## 1. Diagramme de Classes Métier & CQRS / Event Sourcing

```mermaid
classDiagram
    %% ===== CUSTOMER SERVICE =====
    class Customer {
        -String id
        -String nom
        -String adresse
        -String email
        -String telephone
    }

    class CustomerAggregate {
        -String customerId
        -String nom
        -String adresse
        -String email
        -String telephone
        +handle(CreateCustomerCommand)
        +handle(UpdateCustomerCommand)
        +on(CustomerCreatedEvent)
        +on(CustomerUpdatedEvent)
    }

    %% ===== INVENTORY SERVICE =====
    class Category {
        -String id
        -String nom
        -String description
    }

    class Product {
        -String id
        -String nom
        -double prix
        -int quantiteEnStock
        -ProductStatus etat
    }

    class ProductStatus {
        <<enumeration>>
        DISPONIBLE
        RUPTURE
        PRODUCTION
        ABANDON
    }

    class CategoryAggregate {
        -String categoryId
        -String nom
        -String description
        +handle(CreateCategoryCommand)
        +on(CategoryCreatedEvent)
    }

    class ProductAggregate {
        -String productId
        -String nom
        -double prix
        -int quantiteEnStock
        -ProductStatus etat
        -String categoryId
        +handle(CreateProductCommand)
        +handle(UpdateProductStockCommand)
        +handle(UpdateProductStatusCommand)
        +on(ProductCreatedEvent)
        +on(ProductStockUpdatedEvent)
        +on(ProductStatusUpdatedEvent)
    }

    %% ===== ORDER SERVICE =====
    class Order {
        -String id
        -String customerId
        -LocalDateTime dateCommande
        -LocalDateTime dateLivraison
        -String adresseLivraison
        -OrderStatus statut
    }

    class OrderLine {
        -String id
        -String productId
        -int quantite
        -double prixUnitaire
        -double remise
        +getTotalLigne() double
    }

    class OrderStatus {
        <<enumeration>>
        CREE
        ACTIVEE
        ABANDONNEE
        EN_PREPARATION
        EXPEDIEE
        LIVREE
    }

    class OrderAggregate {
        -String orderId
        -String customerId
        -LocalDateTime dateCommande
        -LocalDateTime dateLivraison
        -String adresseLivraison
        -OrderStatus statut
        -List~OrderLineItem~ orderLines
        +handle(CreateOrderCommand)
        +handle(UpdateOrderStatusCommand)
        +on(OrderCreatedEvent)
        +on(OrderStatusUpdatedEvent)
    }

    %% ===== ANALYTICS & AUTH =====
    class OrderAnalytics {
        -Instant windowStart
        -Instant windowEnd
        -long orderCount
        -double totalAmount
    }

    class AppUser {
        -Long id
        -String username
        -String email
        -String password
        -String role
    }

    %% Relations
    Category "1" --> "0..*" Product : contient
    Product --> ProductStatus : etat
    Customer "1" ..> "0..*" Order : passe (customerId)
    Order "1" *-- "1..*" OrderLine : compose
    OrderLine "0..*" ..> "1" Product : reference (productId)
    Order --> OrderStatus : statut
    CustomerAggregate ..> Customer : projette
    CategoryAggregate ..> Category : projette
    ProductAggregate ..> Product : projette
    OrderAggregate ..> Order : projette
```

---

## 2. Modèle des Commandes, Événements et Requêtes (`common-api`)

### Customer Domain
- **Commands :** `CreateCustomerCommand`, `UpdateCustomerCommand`, `DeleteCustomerCommand`
- **Events :** `CustomerCreatedEvent`, `CustomerUpdatedEvent`, `CustomerDeletedEvent`
- **Queries :** `GetAllCustomersQuery`, `GetCustomerByIdQuery`

### Inventory Domain
- **Commands :** `CreateCategoryCommand`, `CreateProductCommand`, `UpdateProductCommand`, `UpdateProductStockCommand`, `UpdateProductStatusCommand`
- **Events :** `CategoryCreatedEvent`, `ProductCreatedEvent`, `ProductUpdatedEvent`, `ProductStockUpdatedEvent`, `ProductStatusUpdatedEvent`
- **Queries :** `GetAllCategoriesQuery`, `GetCategoryByIdQuery`, `GetAllProductsQuery`, `GetProductByIdQuery`, `GetProductsByCategoryQuery`

### Order Domain
- **Commands :** `CreateOrderCommand`, `UpdateOrderStatusCommand`, `CancelOrderCommand`
- **Events :** `OrderCreatedEvent`, `OrderStatusUpdatedEvent`, `OrderCancelledEvent`, `OrderAnalyticsEvent` (Kafka)
- **Queries :** `GetAllOrdersQuery`, `GetOrderByIdQuery`, `GetOrdersByCustomerQuery`
