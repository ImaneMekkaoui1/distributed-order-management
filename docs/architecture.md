# Architecture Technique du Projet — Distributed Order Management

**Étudiante :** Imane Mekkaoui  
**Filière :** Master SDIA — Module Systèmes Distribués  
**Architecture :** Micro-services pilotée par les événements (EDA), CQRS & Event Sourcing  

---

## 1. Vue d'ensemble architecturale

Le système repose sur une architecture distribuée orientée événements (*Event-Driven Architecture*) combinant les deux patterns **CQRS (Command Query Responsibility Segregation)** et **Event Sourcing** via **Axon Framework** et **Axon Server**, complétée par **Apache Kafka** & **Kafka Streams** pour le traitement analytique en temps réel (*Real-Time Data Analytics*).

Chaque micro-service fonctionnel (`customer-service`, `inventory-service`, `order-service`) est strictement découplé en deux parties indépendantes :
1. **Partie Command (Write Side)** :
   - Expose des endpoints REST `/commands/**`.
   - Valide et dispatche les commandes via le `CommandGateway` d'Axon vers les **Aggregates** (`@Aggregate`).
   - Chaque agrégat applique la logique métier et émet des **Domain Events** persistés de manière immuable dans l'**Event Store (Axon Server)** via `@EventSourcingHandler`.
2. **Partie Query (Read Side)** :
   - Souscrit aux événements de domaine via `@EventHandler` (Tracking/Pooled Streaming Event Processor).
   - Projette et dénormalise les vues de lecture dans **MySQL** via **Spring Data JPA**.
   - Expose des endpoints REST `/queries/**` interrogés via le `QueryGateway` (`@QueryHandler`).

---

## 2. Diagramme d'Architecture Technique

```mermaid
flowchart TB
    Client["Frontend React + TypeScript (Port 5173)"]
    Gateway["API Gateway - Spring Cloud Gateway + JWT Filter (Port 8080)"]
    Auth["Auth-Service - Spring Security & JWT (Port 8085)"]
    Eureka["Discovery-Service - Eureka Server (Port 8761)"]
    Config["Config-Service - Spring Cloud Config (Port 8888)"]

    subgraph Functional["Micro-services Fonctionnels (CQRS + Event Sourcing)"]
        Customer["Customer-Service (Port 8081)\n[Command | Query]"]
        Inventory["Inventory-Service (Port 8082)\n[Command | Query]"]
        Order["Order-Service (Port 8083)\n[Command | Query]"]
    end

    subgraph Streaming["Real-Time Streaming & Analytics"]
        Kafka["Apache Kafka Broker (Port 9092)"]
        Analytics["Analytics-Service - Kafka Streams 5s Window (Port 8084)"]
    end

    subgraph Persistence["Event Store & Bases de Lecture"]
        Axon["Axon Server (HTTP 8024 / gRPC 8124)"]
        MySQL[("MySQL 8.0 (Port 3306)\ncustomer_db | inventory_db | order_db | auth_db")]
    end

    Client -->|HTTPS/REST + Bearer JWT| Gateway
    Gateway -->|/api/auth/**| Auth
    Gateway -->|/api/customers/**| Customer
    Gateway -->|/api/inventory/**| Inventory
    Gateway -->|/api/orders/**| Order
    Gateway -->|/api/analytics/**| Analytics

    Auth -.->|Enregistrement| Eureka
    Customer -.->|Enregistrement| Eureka
    Inventory -.->|Enregistrement| Eureka
    Order -.->|Enregistrement| Eureka
    Analytics -.->|Enregistrement| Eureka
    Gateway -.->|Routage lb://| Eureka

    Customer -.->|Configuration| Config
    Inventory -.->|Configuration| Config
    Order -.->|Configuration| Config
    Analytics -.->|Configuration| Config
    Auth -.->|Configuration| Config
    Gateway -.->|Configuration| Config

    Customer <-->|Commands / Events / Queries| Axon
    Inventory <-->|Commands / Events / Queries| Axon
    Order <-->|Commands / Events / Queries| Axon

    Customer -->|Projections JPA| MySQL
    Inventory -->|Projections JPA| MySQL
    Order -->|Projections JPA| MySQL
    Auth -->|Users & Roles| MySQL

    Order -->|Publish OrderEvent| Kafka
    Kafka -->|orders-events topic| Analytics
```

---

## 3. Cartographie des Services & Ports

| Service | Rôle | Technologie | Port |
| :--- | :--- | :--- | :--- |
| `axon-server` | Event Store & Bus de Commandes / Requêtes / Événements | Axon Server SE | `8024` (UI), `8124` (gRPC) |
| `kafka` | Broker de messages distribué (KRaft) | Apache Kafka 3.8 | `9092` |
| `mysql` | Persistance relationnelle (vues Query & Auth) | MySQL 8.0 | `3306` |
| `config-service` | Configuration centralisée des micro-services | Spring Cloud Config | `8888` |
| `discovery-service` | Registre de services & découverte dynamique | Netflix Eureka | `8761` |
| `gateway-service` | Point d'entrée unique, routage & validation JWT | Spring Cloud Gateway | `8080` |
| `customer-service` | Gestion des clients (CQRS / Event Sourcing) | Spring Boot + Axon + JPA | `8081` |
| `inventory-service` | Gestion des catégories & produits (CQRS / Event Sourcing) | Spring Boot + Axon + JPA | `8082` |
| `order-service` | Gestion des commandes & lignes + publication Kafka | Spring Boot + Axon + Kafka | `8083` |
| `analytics-service` | Agrégation temps réel sur fenêtre de 5s | Kafka Streams + WebFlux/SSE | `8084` |
| `auth-service` | Authentification & génération de tokens JWT | Spring Security + JJWT | `8085` |
| `frontend` | Interface utilisateur SPA moderne | React 18 + Vite + Tailwind | `5173` |

---

## 4. Flux Événementiel Détaillé

1. **Création / Mise à jour d'un Client, Produit ou Commande** :
   - Le client React envoie une requête HTTP `POST/PUT` authentifiée par JWT au `gateway-service` (`8080`).
   - La passerelle valide la signature JWT et route vers le micro-service concerné via Eureka (`lb://...`).
   - Le `CommandController` crée une instance de commande (`CreateOrderCommand`, etc.) et l'envoie via `CommandGateway.send(...)`.
   - L'agrégat Axon vérifie les invariants métier et appelle `AggregateLifecycle.apply(new ...Event(...))`.
   - Axon Server stocke l'événement dans son Event Store et le diffuse aux processeurs d'événements.
2. **Projection & Lecture (Query Side)** :
   - Le `EventHandler` du service reçoit l'événement et met à jour les tables MySQL correspondantes.
   - Le `QueryController` interroge le `QueryGateway` pour servir les données à jour.
3. **Analytique Temps Réel (Kafka Streams)** :
   - Lors de la création ou du changement d'état d'une commande, `order-service` publie un `OrderAnalyticsEvent` dans le topic Kafka `orders-events`.
   - `analytics-service` consomme ce stream avec une fenêtre temporelle glissante/tumbling de **5 secondes** (`TimeWindows.ofSizeWithNoGrace(Duration.ofSeconds(5))`) pour calculer en continu le **nombre de commandes** et le **montant total**.
