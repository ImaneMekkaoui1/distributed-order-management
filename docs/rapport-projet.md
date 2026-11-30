# Rapport de Projet — Architecture Micro-Services Orientée Événements (CQRS & Event Sourcing)

**Établissement :** ENSET Mohammedia — Université Hassan II de Casablanca  
**Filière :** Master SDIA (Sciences des Données et Intelligence Artificielle)  
**Module :** Systèmes Distribués  
**Étudiante :** Imane Mekkaoui  
**Dépôt GitHub :** https://github.com/ImaneMekkaoui1/distributed-order-management  

---

## Introduction Générale

Ce rapport présente la conception, l'implémentation, la sécurisation et le déploiement d'un système distribué de gestion de commandes basé sur une **architecture micro-services pilotée par les événements (Event-Driven Architecture)** respectant les deux patterns **CQRS (Command Query Responsibility Segregation)** et **Event Sourcing**.

L'écosystème technique repose sur **Java 21**, **Spring Boot 3.3.5**, **Spring Cloud 2023.0.3**, **Axon Framework 4.10.2**, **Axon Server**, **Apache Kafka 3.8.0 (Kafka Streams)**, **MySQL 8.0**, **Spring Security + JWT**, **React 18 + TypeScript**, et **Docker Compose**.

Chaque micro-service fonctionnel (`customer-service`, `inventory-service`, `order-service`) est découpé en deux couches indépendantes :
- Une **partie Command (Write Side)** responsable de la validation métier, de l'exécution des commandes dans les agrégats Axon (`@Aggregate`) et de la persistance immuable des événements de domaine dans **Axon Server**.
- Une **partie Query (Read Side)** abonnée aux événements de domaine (`@ProcessingGroup`, `@EventHandler`) qui projette les vues de lecture dans **MySQL** via Spring Data JPA et répond aux requêtes via le `QueryGateway` (`@QueryHandler`).

---

## 1. Architecture Technique du Projet

### 1.1 Vue d'ensemble et choix technologiques

| Couche | Composants | Rôle |
| :--- | :--- | :--- |
| **Présentation (SPA)** | `frontend` (React 18, TypeScript, Vite, Tailwind CSS, Recharts) | Interface claire et réactive pour gérer clients, catalogue, commandes, authentification JWT et tableaux de bord temps réel |
| **Passerelle & Sécurité** | `gateway-service` (Spring Cloud Gateway :8080) + `auth-service` (Spring Security + JJWT :8085) | Point d'entrée unique, routage dynamique `lb://`, validation des jetons JWT via `JwtAuthenticationFilter` |
| **Services Techniques** | `discovery-service` (Eureka :8761) + `config-service` (Spring Cloud Config :8888) | Enregistrement dynamique des instances et centralisation des configurations |
| **Micro-services Métier** | `customer-service` (:8081), `inventory-service` (:8082), `order-service` (:8083) | Logique métier CQRS & Event Sourcing découplée en Command/Query |
| **Analytique Temps Réel** | `analytics-service` (Kafka Streams :8084) | Agrégation continue des commandes sur fenêtre temporelle tumbling de 5 secondes |
| **Infrastructure** | Axon Server (:8024/:8124), Kafka KRaft (:9092), MySQL 8.0 (:3306) | Event Store distribué, bus de streaming et bases relationnelles de projection |

### 1.2 Schéma d'Architecture Technique

```mermaid
flowchart TB
    Client["Frontend React + TypeScript (Port 5173)"]
    Gateway["Gateway-Service — Spring Cloud Gateway + JwtAuthenticationFilter (Port 8080)"]
    Auth["Auth-Service — Spring Security & JWT (Port 8085)"]
    Eureka["Discovery-Service — Eureka Server (Port 8761)"]
    Config["Config-Service — Spring Cloud Config (Port 8888)"]

    subgraph Functional["Micro-Services Fonctionnels (CQRS + Event Sourcing)"]
        Customer["Customer-Service (:8081)\n[Command | Query]"]
        Inventory["Inventory-Service (:8082)\n[Command | Query]"]
        Order["Order-Service (:8083)\n[Command | Query]"]
    end

    subgraph Streaming["Streaming & Real-Time Analytics"]
        Kafka["Apache Kafka Broker KRaft (:9092)"]
        Analytics["Analytics-Service — Kafka Streams 5s (:8084)"]
    end

    subgraph Persistence["Event Store & Bases MySQL"]
        Axon["Axon Server (HTTP :8024 / gRPC :8124)"]
        MySQL[("MySQL 8.0 (:3306)\ncustomer_db | inventory_db | order_db | auth_db")]
    end

    Client -->|REST + Bearer JWT| Gateway
    Gateway -->|/api/auth/**| Auth
    Gateway -->|/api/customers/**| Customer
    Gateway -->|/api/inventory/**| Inventory
    Gateway -->|/api/orders/**| Order
    Gateway -->|/api/analytics/**| Analytics

    Auth -.-> Eureka
    Customer -.-> Eureka
    Inventory -.-> Eureka
    Order -.-> Eureka
    Analytics -.-> Eureka
    Gateway -.->|lb://| Eureka

    Customer <-->|Commands / Events / Queries| Axon
    Inventory <-->|Commands / Events / Queries| Axon
    Order <-->|Commands / Events / Queries| Axon

    Customer -->|JPA| MySQL
    Inventory -->|JPA| MySQL
    Order -->|JPA| MySQL
    Auth -->|JPA| MySQL

    Order -->|OrderAnalyticsEvent| Kafka
    Kafka -->|Topic: orders-events| Analytics
```

---

## 2. Diagramme de Classe Global et Contrat Partagé (`common-api`)

Le module Maven `common-api` centralise les contrats partagés entre la partie Command et la partie Query :
- **Énumérations :**
  - `ProductStatus` : `DISPONIBLE`, `RUPTURE`, `PRODUCTION`, `ABANDON`
  - `OrderStatus` : `CREE`, `ACTIVEE`, `ABANDONNEE`, `EN_PREPARATION`, `EXPEDIEE`, `LIVREE`
- **DTOs, Commandes, Événements et Requêtes :** encapsulés dans `CustomerApi`, `InventoryApi` et `OrderApi`, incluant des wrappers typés (`CustomerListResponse`, `CategoryListResponse`, `ProductListResponse`, `OrderListResponse`) garantissant une sérialisation/désérialisation JSON sans perte de type générique via Jackson et Axon Server.

```mermaid
classDiagram
    class Customer {
        -String id
        -String nom
        -String adresse
        -String email
        -String telephone
    }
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
    }
    Category "1" --> "0..*" Product : contient
    Customer "1" ..> "0..*" Order : passe
    Order "1" *-- "1..*" OrderLine : compose
    OrderLine "0..*" ..> "1" Product : reference
```

---

## 3. Déploiement de l'Infrastructure (Axon Server, Kafka Broker & MySQL)

L'infrastructure socle est définie dans `docker/docker-compose.infra.yml` :
- **Axon Server (`axoniq/axonserver:2024.2.0-jdk-17`)** : exposé sur `8024` (interface web de supervision) et `8124` (gRPC pour le routage des commandes, événements et requêtes).
- **Apache Kafka (`apache/kafka:3.8.0`)** : configuré en mode **KRaft** (sans Zookeeper) sur le port `9092`, avec création automatique de topics activée.
- **MySQL 8.0 (`mysql:8.0`)** : exposé sur `3306`, initialisé au démarrage via `docker/mysql/init.sql` pour créer les 4 bases isolées : `customer_db`, `inventory_db`, `order_db`, et `auth_db`.

![Topologie Axon Server](screenshots/07-axon-server.png)

---

## 4. Micro-Service `customer-service` (Port `8081`)

### 4.1 Partie Command
- **`CustomerAggregate`** (`@Aggregate`) : traite `CreateCustomerCommand`, `UpdateCustomerCommand` et `DeleteCustomerCommand`. Vérifie la présence du nom et de l'email, empêche la modification d'un client supprimé, puis émet `CustomerCreatedEvent`, `CustomerUpdatedEvent` ou `CustomerDeletedEvent`.
- **`CustomerCommandController`** : expose `POST /api/customers/commands`, `PUT /api/customers/commands/{id}` et `DELETE /api/customers/commands/{id}` via `CommandGateway`.

### 4.2 Partie Query
- **`CustomerEntity`** (table `customers` dans `customer_db`) et **`CustomerRepository`**.
- **`CustomerEventHandler`** (`@ProcessingGroup("customer-query")`) : écoute les événements Axon pour synchroniser MySQL.
- **`CustomerQueryHandler`** & **`CustomerQueryController`** : exposent `GET /api/customers/queries` et `GET /api/customers/queries/{id}`.

---

## 5. Micro-Service `inventory-service` (Port `8082`)

### 5.1 Partie Command
- **`CategoryAggregate`** : gère `CreateCategoryCommand` → `CategoryCreatedEvent`.
- **`ProductAggregate`** : gère `CreateProductCommand`, `UpdateProductCommand`, `UpdateProductStockCommand` et `UpdateProductStatusCommand`. Lors d'un ajustement de stock, l'agrégat vérifie la disponibilité et bascule automatiquement l'état du produit vers `RUPTURE` lorsque le stock atteint `0` (et inversement vers `DISPONIBLE` lors d'un réapprovisionnement).
- **`InventoryCommandController`** : expose `/api/inventory/commands/categories`, `/api/inventory/commands/products`, `PATCH /products/{id}/stock?delta=...` et `PATCH /products/{id}/status?status=...`.

### 5.2 Partie Query
- **`CategoryEntity`** (`categories`) et **`ProductEntity`** (`products`, relation `@ManyToOne` vers `CategoryEntity`).
- **`InventoryEventHandler`** (`@ProcessingGroup("inventory-query")`) et **`InventoryQueryHandler`** exposant les catégories, les produits et le filtrage par catégorie (`/api/inventory/queries/categories/{categoryId}/products`).

---

## 6. Micro-Service `order-service` (Port `8083`)

### 6.1 Partie Command
- **`OrderAggregate`** : valide la présence d'au moins une ligne de commande et de quantités positives pour `CreateOrderCommand`, normalise les identifiants de `OrderLineDTO` et applique `OrderCreatedEvent`. Pour `UpdateOrderStatusCommand`, bloque la transition si la commande est déjà `ABANDONNEE` ou `LIVREE`.
- **`OrderCommandController`** : expose `POST /api/orders/commands` et `PATCH /api/orders/commands/{id}/status?status=...`.

### 6.2 Partie Query & Intégration Kafka
- **`OrderEntity`** (`orders`) et **`OrderLineEntity`** (`order_lines`, relation `@OneToMany` / `@ManyToOne`).
- **`OrderEventHandler`** (`@ProcessingGroup("order-query")`) : projette la commande et ses lignes dans `order_db`, calcule le montant total tenant compte des remises en pourcentage (`quantite * prixUnitaire * (1 - remise / 100.0)`), puis publie un événement **`OrderAnalyticsEvent`** sur le topic Kafka **`orders-events`** via `KafkaTemplate`.
- **`OrderQueryController`** : expose `GET /api/orders/queries`, `GET /api/orders/queries/{id}` et `GET /api/orders/queries/customer/{customerId}`.

---

## 7. Services Techniques (`config-service`, `discovery-service`, `gateway-service`)

- **`config-service` (`:8888`)** : serveur Spring Cloud Config (`@EnableConfigServer`) utilisant le profil `native` sur `classpath:/config-repo/application.yml` pour centraliser les paramètres communs (sérialisation Jackson, exposition Actuator, configuration Eureka).
- **`discovery-service` (`:8761`)** : annuaire Netflix Eureka (`@EnableEurekaServer`) enregistrant dynamiquement tous les micro-services métiers et techniques.
- **`gateway-service` (`:8080`)** : passerelle réactive Spring Cloud Gateway configurée avec CORS global et routage par découverte de service (`lb://auth-service`, `lb://customer-service`, `lb://inventory-service`, `lb://order-service`, `lb://analytics-service`).

![Registre Netflix Eureka](screenshots/06-eureka-discovery.png)

---

## 8. Real-Time Data Analytics avec Kafka Streams (`analytics-service`, Port `8084`)

La topologie **`OrderAnalyticsTopology`** (`@EnableKafkaStreams`) implémente un traitement streaming temps réel :
1. Consommation du topic **`orders-events`** (`OrderAnalyticsEvent`).
2. Regroupement sous une clé d'agrégation globale (`ALL_ORDERS`).
3. Fenêtrage temporel tumbling de **5 secondes** : `TimeWindows.ofSizeWithNoGrace(Duration.ofSeconds(5))`.
4. Agrégation continue dans **`OrderWindowStats`** (`orderCount`, `totalAmount`) matérialisée dans le State Store RocksDB **`orders-analytics-store`** (rétention 24h) et publiée dans le topic de sortie **`orders-analytics-5s`**.

**`AnalyticsController`** expose trois endpoints :
- `GET /api/analytics/windows` : interrogation interactive du State Store et des fenêtres récentes.
- `GET /api/analytics/summary` : résumé consolidé (nombre de fenêtres actives, dernière fenêtre de 5s).
- `GET /api/analytics/stream` : flux **Server-Sent Events (SSE)** alimentant les graphiques en temps réel.

---

## 9. Application Frontend React (`:5173`)

L'interface utilisateur a été développée en **React 18 + TypeScript + Vite + Tailwind CSS v4 + Recharts** avec une identité visuelle **claire, moderne et innovante** :
- **Écran de connexion (`LoginView`)** : design épuré à deux panneaux présentant l'architecture CQRS/Kafka et offrant connexion et inscription JWT.
- **Dashboard & Analytics (`DashboardTab`)** : bandeau visuel du pipeline événementiel (`Command REST -> Axon Event Store -> Read Projection MySQL -> Kafka Streams 5s`), 4 cartes KPIs, bouton de simulation de rafale de commandes, et double visualisation Recharts (histogramme du nombre de commandes par 5s + aire du chiffre d'affaires par 5s).
- **Clients (`CustomersTab`)** : recherche instantanée, cartes clients et formulaire de création CQRS.
- **Inventaire (`InventoryTab`)** : filtrage par catégorie, badges d'état colorés et ajustement direct du stock (`-` / `+5`).
- **Commandes (`OrdersTab`)** : vue maître-détail dépliable des lignes de commande, création multi-lignes avec calcul dynamique du total après remise, et changement de statut.

| Connexion JWT | Dashboard & Kafka Streams 5s |
| :---: | :---: |
| ![Login](screenshots/01-login.png) | ![Dashboard](screenshots/02-dashboard-analytics.png) |

| Clients | Inventaire & Produits | Commandes |
| :---: | :---: | :---: |
| ![Clients](screenshots/03-customers.png) | ![Inventaire](screenshots/04-inventory.png) | ![Commandes](screenshots/05-orders.png) |

---

## 10. Sécurisation du Système (Spring Security & JWT)

La sécurité repose sur un micro-service dédié **`auth-service` (`:8085`)** et un filtre global sur la passerelle :
- **`auth-service`** :
  - Persiste les utilisateurs (`AppUser`) dans `auth_db` avec hachage **BCrypt** (`BCryptPasswordEncoder`).
  - Fonctionne en mode stateless (`SessionCreationPolicy.STATELESS`).
  - Génère des jetons **JWT** signés HMAC-SHA256 (`JwtService`) contenant `sub` (username), `email`, `role` et une durée de validité de 24h (`86400000 ms`).
  - Pré-initialise via `DataInitializer` les comptes `imane` (`ADMIN`, mot de passe `password123`) et `user` (`USER`, mot de passe `password123`).
- **`gateway-service` (`JwtAuthenticationFilter`)** :
  - Laisse passer `/api/auth/**`, `/actuator/**` et les requêtes `OPTIONS`.
  - Exige et vérifie `Authorization: Bearer <token>` pour toutes les routes métiers (`/api/customers/**`, `/api/inventory/**`, `/api/orders/**`, `/api/analytics/**`), renvoie `401 Unauthorized` en cas d'absence ou d'invalidité, et propage `X-Auth-User` et `X-Auth-Role`.

---

## 11. Conteneurisation Complète (`docker-compose.yml`)

Le fichier `docker-compose.yml` à la racine orchestre les **12 conteneurs** sur le réseau isolé `orderflow-net` :
- Infrastructure : `axon-server`, `kafka`, `mysql` (avec healthchecks).
- Services Java 21 : construits via le `Dockerfile` multi-stage mutualisé `docker/Dockerfile.service` prenant `SERVICE_NAME` en argument (`config-service`, `discovery-service`, `gateway-service`, `auth-service`, `customer-service`, `inventory-service`, `order-service`, `analytics-service`).
- Frontend : construit via `frontend/Dockerfile` (Node 20 build + Nginx 1.27 servant l'application SPA sur le port `5173:80` et proxyfiant `/api/` vers `gateway-service:8080`).

La validité du fichier Compose a été vérifiée par `docker compose config --quiet`.

---

## 12. Validation, Tests et Vérification de Bout en Bout

### 12.1 Tests Unitaires (`mvn test`)
Exécution réussie sur l'ensemble des 10 modules Maven (`BUILD SUCCESS`) :
- `CustomerAggregateTest` (Axon `AggregateTestFixture`) : **2 tests passés** (création et mise à jour client).
- `ProductAggregateTest` (Axon `AggregateTestFixture`) : **1 test passé** (transition automatique `DISPONIBLE` → `RUPTURE` à stock nul).
- `OrderAggregateTest` (Axon `AggregateTestFixture`) : **1 test passé** (création commande multi-lignes).
- `OrderAnalyticsTopologyTest` (Kafka Streams `TopologyTestDriver`) : **1 test passé** (agrégation de 2 commandes sur fenêtre de 5s : `orderCount = 2`, `totalAmount = 2000.0`).

### 12.2 Tests d'Intégration API & Navigateur (Chrome)
- Vérification du rejet `401 Unauthorized` sur l'API Gateway sans jeton JWT.
- Authentification réussie pour `imane` (`ADMIN`) et propagation des requêtes Command/Query vers Axon Server et MySQL.
- Validation du streaming Kafka Streams sur plusieurs fenêtres consécutives de 5 secondes (ex. `2`, `1`, `1`, `2`, `1`, `3` commandes par fenêtre).
- Parcours complet de l'application React dans Google Chrome (`http://localhost:5173`) sans aucune erreur console/page (`0 errors`), incluant la simulation en direct de commandes depuis le Dashboard et l'inspection des interfaces Eureka (`:8761`) et Axon Server (`:8024`).

---

## Conclusion

Ce projet démontre l'intégration complète et opérationnelle d'une architecture micro-services moderne combinant **CQRS**, **Event Sourcing (Axon)**, **Streaming temps réel (Kafka Streams)**, **Spring Cloud (Config, Eureka, Gateway)**, **Sécurité JWT**, **Frontend React** et **déploiement Docker**. Tous les objectifs fonctionnels et techniques du cahier des charges ont été implémentés, documentés et validés sur une plateforme en cours d'exécution.
