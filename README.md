# OrderFlow CQRS — Système Distribué de Gestion des Commandes

<div align="center">

![Java](https://img.shields.io/badge/Java-21-orange?style=for-the-badge&logo=openjdk)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.3.5-6DB33F?style=for-the-badge&logo=springboot)
![Spring Cloud](https://img.shields.io/badge/Spring%20Cloud-2023.0.3-6DB33F?style=for-the-badge&logo=spring)
![Axon Framework](https://img.shields.io/badge/Axon%20Framework-4.10.2-007ACC?style=for-the-badge)
![Apache Kafka](https://img.shields.io/badge/Kafka%20Streams-3.8.0-231F20?style=for-the-badge&logo=apachekafka)
![React](https://img.shields.io/badge/React-18%20%2B%20TypeScript-61DAFB?style=for-the-badge&logo=react)
![Docker](https://img.shields.io/badge/Docker%20Compose-Ready-2496ED?style=for-the-badge&logo=docker)

**Plateforme distribuée orientée événements respectant les patterns CQRS & Event Sourcing, avec analytique temps réel via Kafka Streams et interface React moderne.**

</div>

---

## Informations Académiques

| Champ | Détail |
| :--- | :--- |
| **Étudiante** | **Imane Mekkaoui** |
| **Formation** | **Master SDIA** (Sciences des Données et Intelligence Artificielle) |
| **Module** | **Systèmes Distribués** |
| **Établissement** | ENSET Mohammedia — Université Hassan II de Casablanca |
| **Dépôt GitHub** | [ImaneMekkaoui1/distributed-order-management](https://github.com/ImaneMekkaoui1/distributed-order-management) |

---

## Table des Matières

1. [Architecture Technique](#-1-architecture-technique)
2. [Diagramme de Classe Global](#-2-diagramme-de-classe-global)
3. [Services & Infrastructure](#-3-cartographie-des-services--ports)
4. [Captures d'Écran & Démonstration](#-4-captures-décran--démonstration)
5. [Endpoints API (API Gateway)](#-5-endpoints-api-principaux-via-gateway-8080)
6. [Lancement & Déploiement Docker](#-6-guide-de-démarrage--déploiement)
7. [Tests Automatisés](#-7-tests-automatisés)
8. [Structure du Projet](#-8-structure-du-dépôt)

---

## 1. Architecture Technique

Le système est conçu selon une **Architecture Orientée Événements (EDA)** basée sur la séparation stricte entre la partie **Command (Write Side)** et la partie **Query (Read Side)** pour chaque micro-service fonctionnel (**CQRS**) ainsi que la persistance immuable des événements métier dans **Axon Server** (**Event Sourcing**).

```mermaid
flowchart TB
    Client["Frontend React + TypeScript + Tailwind (Port 5173)"]
    Gateway["Gateway-Service — Spring Cloud Gateway + Filtre JWT (Port 8080)"]
    Auth["Auth-Service — Spring Security & JWT (Port 8085)"]
    Eureka["Discovery-Service — Netflix Eureka Server (Port 8761)"]
    Config["Config-Service — Spring Cloud Config Server (Port 8888)"]

    subgraph Functional["Micro-Services Fonctionnels (CQRS & Event Sourcing)"]
        Customer["Customer-Service (8081)\n[Command | Query]"]
        Inventory["Inventory-Service (8082)\n[Command | Query]"]
        Order["Order-Service (8083)\n[Command | Query]"]
    end

    subgraph Streaming["Real-Time Data Analytics"]
        Kafka["Apache Kafka Broker KRaft (9092)"]
        Analytics["Analytics-Service — Kafka Streams Fenêtre 5s (8084)"]
    end

    subgraph Storage["Event Store & Projections MySQL"]
        Axon["Axon Server (HTTP 8024 / gRPC 8124)"]
        MySQL[("MySQL 8.0 (3306)\ncustomer_db | inventory_db | order_db | auth_db")]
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

    Customer -->|Projections JPA| MySQL
    Inventory -->|Projections JPA| MySQL
    Order -->|Projections JPA| MySQL
    Auth -->|Users & Roles| MySQL

    Order -->|OrderAnalyticsEvent| Kafka
    Kafka -->|orders-events| Analytics
```

> Documentation complète disponible dans [docs/architecture.md](docs/architecture.md).

### Principes Clés Implémentés
- **Découplage Command / Query :** Chaque service (`customer-service`, `inventory-service`, `order-service`) sépare les agrégats (`@Aggregate`, `@CommandHandler`, `@EventSourcingHandler`) des projections de lecture JPA/MySQL (`@ProcessingGroup`, `@EventHandler`, `@QueryHandler`).
- **Event Sourcing avec Axon Server :** Tous les événements (`CustomerCreatedEvent`, `ProductStockUpdatedEvent`, `OrderCreatedEvent`, `OrderStatusUpdatedEvent`, etc.) sont stockés en JSON dans l'Event Store Axon Server.
- **Analytique Temps Réel avec Kafka Streams :** `order-service` publie chaque commande sur le topic Kafka `orders-events`. `analytics-service` agrège en continu le **nombre de commandes** et le **montant total** sur une **fenêtre temporelle tumbling de 5 secondes** (`TimeWindows.ofSizeWithNoGrace(Duration.ofSeconds(5))`).
- **Sécurité Centralisée (Spring Security & JWT) :** `auth-service` gère l'inscription, l'authentification BCrypt et la signature de jetons JWT (HMAC-SHA256). `gateway-service` intercepte toutes les requêtes via `JwtAuthenticationFilter` et rejette tout appel non authentifié (`401 Unauthorized`).

---

## 2. Diagramme de Classe Global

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

    class ProductStatus {
        <<enumeration>>
        DISPONIBLE
        RUPTURE
        PRODUCTION
        ABANDON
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

    class OrderStatus {
        <<enumeration>>
        CREE
        ACTIVEE
        ABANDONNEE
        EN_PREPARATION
        EXPEDIEE
        LIVREE
    }

    Category "1" --> "0..*" Product : contient
    Product --> ProductStatus : etat
    Customer "1" ..> "0..*" Order : passe
    Order "1" *-- "1..*" OrderLine : compose
    OrderLine "0..*" ..> "1" Product : reference
    Order --> OrderStatus : statut
```

> Diagramme complet incluant les Agrégats, Commandes, Événements et DTOs dans [docs/class-diagram.md](docs/class-diagram.md).

---

## 3. Cartographie des Services & Ports

| Service | Rôle | Stack Technique | Port |
| :--- | :--- | :--- | :--- |
| **`axon-server`** | Event Store & Bus distribué Axon | Axon Server 2024.2 | `8024` (UI), `8124` (gRPC) |
| **`kafka`** | Broker de messages distribué (KRaft) | Apache Kafka 3.8.0 | `9092` |
| **`mysql`** | Bases relationnelles (vues Query & Auth) | MySQL 8.0 | `3306` |
| **`config-service`** | Serveur de configuration centralisée | Spring Cloud Config | `8888` |
| **`discovery-service`** | Annuaire & découverte de services | Netflix Eureka Server | `8761` |
| **`gateway-service`** | Point d'entrée unique, routage & filtre JWT | Spring Cloud Gateway | `8080` |
| **`customer-service`** | Gestion des clients (CQRS / ES) | Spring Boot + Axon + MySQL | `8081` |
| **`inventory-service`** | Gestion des catégories & produits (CQRS / ES) | Spring Boot + Axon + MySQL | `8082` |
| **`order-service`** | Gestion des commandes & producteur Kafka | Spring Boot + Axon + Kafka | `8083` |
| **`analytics-service`** | Real-Time Analytics (fenêtre 5s) | Kafka Streams + RocksDB + SSE | `8084` |
| **`auth-service`** | Authentification & émission de tokens JWT | Spring Security + JJWT | `8085` |
| **`frontend`** | Application web SPA claire et interactive | React 18 + TS + Tailwind + Recharts | `5173` |

---

## 4. Captures d'Écran & Démonstration

### Authentification Sécurisée (Spring Security & JWT)
Interface d'authentification claire et moderne communiquant avec `auth-service` via l'API Gateway (`POST /api/auth/login` et `POST /api/auth/register`).

![Écran de Connexion JWT](docs/screenshots/01-login.png)

---

### Dashboard & Real-Time Analytics (Kafka Streams — Fenêtre 5 secondes)
Vue de supervision en temps réel affichant le pipeline événementiel actif, les KPIs consolidés ainsi que l'évolution par fenêtre de 5 secondes du **nombre de commandes** et du **chiffre d'affaires (MAD)**.

![Dashboard et Kafka Streams Analytics](docs/screenshots/02-dashboard-analytics.png)

---

### Micro-Service Clients (`customer-service`)
Gestion des clients via commandes Axon (`CreateCustomerCommand`, `UpdateCustomerCommand`, `DeleteCustomerCommand`) et lectures projetées depuis MySQL (`GetAllCustomersQuery`).

![Gestion des Clients](docs/screenshots/03-customers.png)

---

### Micro-Service Inventaire (`inventory-service`)
Gestion des catégories et des produits avec filtrage dynamique, suivi des états (`DISPONIBLE`, `RUPTURE`, `PRODUCTION`, `ABANDON`) et ajustement temps réel du stock.

![Gestion de l'Inventaire](docs/screenshots/04-inventory.png)

---

### Micro-Service Commandes (`order-service`)
Suivi complet du cycle de vie des commandes (`CREE`, `ACTIVEE`, `EN_PREPARATION`, `EXPEDIEE`, `LIVREE`, `ABANDONNEE`) avec détail des lignes de commande, prix unitaires et remises.

![Gestion des Commandes](docs/screenshots/05-orders.png)

---

### Registre Netflix Eureka (`discovery-service`) & Event Store Axon Server
Visualisation de l'enregistrement dynamique de tous les micro-services sur Eureka et de la topologie connectée à Axon Server.

| Registre Eureka (`:8761`) | Topologie Axon Server (`:8024`) |
| :---: | :---: |
| ![Eureka Server](docs/screenshots/06-eureka-discovery.png) | ![Axon Server](docs/screenshots/07-axon-server.png) |

---

## 5. Endpoints API Principaux (via Gateway `:8080`)

Toutes les routes métiers requièrent le header `Authorization: Bearer <jwt_token>`.

| Domaine | Méthode | Endpoint | Description |
| :--- | :--- | :--- | :--- |
| **Auth** | `POST` | `/api/auth/login` | Authentifie un utilisateur et génère un token JWT |
| **Auth** | `POST` | `/api/auth/register` | Crée un compte utilisateur (`USER` ou `ADMIN`) |
| **Customer** | `POST` | `/api/customers/commands` | Crée un client (`CreateCustomerCommand`) |
| **Customer** | `GET` | `/api/customers/queries` | Liste tous les clients (`GetAllCustomersQuery`) |
| **Inventory** | `POST` | `/api/inventory/commands/categories` | Crée une catégorie (`CreateCategoryCommand`) |
| **Inventory** | `POST` | `/api/inventory/commands/products` | Crée un produit (`CreateProductCommand`) |
| **Inventory** | `PATCH` | `/api/inventory/commands/products/{id}/stock?delta=-1` | Ajuste le stock et met à jour l'état (`RUPTURE`/`DISPONIBLE`) |
| **Inventory** | `GET` | `/api/inventory/queries/products` | Liste les produits avec leur catégorie |
| **Order** | `POST` | `/api/orders/commands` | Crée une commande + lignes et publie sur Kafka |
| **Order** | `PATCH` | `/api/orders/commands/{id}/status?status=EXPEDIEE` | Met à jour le statut de la commande |
| **Order** | `GET` | `/api/orders/queries` | Liste toutes les commandes et leurs lignes |
| **Analytics** | `GET` | `/api/analytics/windows` | Retourne les métriques agrégées par fenêtre de 5s |
| **Analytics** | `GET` | `/api/analytics/summary` | Retourne le résumé analytique courant |
| **Analytics** | `GET` | `/api/analytics/stream` | Flux Server-Sent Events (SSE) temps réel |

---

## 6. Guide de Démarrage & Déploiement

### Option A — Déploiement Complet via Docker Compose
```bash
# Construire et démarrer les 12 conteneurs (Infra + Micro-services + Frontend)
docker compose up --build -d

# Vérifier l'état des conteneurs
docker compose ps
```

### Option B — Développement Local (Infra Docker + Services Java 21 / Vite)
```bash
# 1. Lancer l'infrastructure (Axon Server, Kafka KRaft, MySQL 8.0)
docker compose -f docker/docker-compose.infra.yml up -d

# 2. Compiler et packager tous les modules Maven
mvn clean package -DskipTests

# 3. Démarrer les services dans l'ordre :
#    config-service (8888) -> discovery-service (8761) ->
#    auth-service, customer-service, inventory-service, order-service, analytics-service, gateway-service

# 4. Lancer le Frontend React
cd frontend && npm install && npm run dev
```

### Accès & Identifiants de Démonstration
- **Application Web React :** http://localhost:5173
- **API Gateway :** http://localhost:8080
- **Eureka Dashboard :** http://localhost:8761
- **Axon Server UI :** http://localhost:8024
- **Compte Administrateur pré-configuré :** `imane` / `password123` (`ADMIN`)
- **Compte Utilisateur standard :** `user` / `password123` (`USER`)

---

## 7. Tests Automatisés

Chaque agrégat Axon (`AggregateTestFixture`) ainsi que la topologie Kafka Streams (`TopologyTestDriver`) disposent de tests unitaires automatisés :

```bash
mvn test
```

- `CustomerAggregateTest` : validation de l'émission de `CustomerCreatedEvent` et `CustomerUpdatedEvent`.
- `ProductAggregateTest` : validation de la transition automatique `DISPONIBLE` → `RUPTURE` lorsque le stock atteint `0`.
- `OrderAggregateTest` : validation de la création de commandes multi-lignes.
- `OrderAnalyticsTopologyTest` : validation de l'agrégation Kafka Streams sur fenêtre de 5 secondes (`orderCount` et `totalAmount`).

---

## 8. Structure du Dépôt

```text
distributed-order-management/
├── pom.xml                        # POM parent Maven multi-modules (Java 21)
├── docker-compose.yml             # Orchestration complète (12 services)
├── docker/
│   ├── Dockerfile.service         # Dockerfile multi-stage pour les micro-services Spring Boot
│   ├── docker-compose.infra.yml   # Infrastructure seule (Axon Server, Kafka, MySQL)
│   └── mysql/init.sql             # Initialisation des schémas customer_db, inventory_db, order_db, auth_db
├── docs/
│   ├── architecture.md            # Architecture technique détaillée
│   ├── class-diagram.md           # Diagramme de classe global UML
│   └── screenshots/               # Captures d'écran de l'application en fonctionnement
├── common-api/                    # Commands, Events, Queries, Enums et DTOs partagés
├── config-service/                # Spring Cloud Config Server (:8888)
├── discovery-service/             # Netflix Eureka Server (:8761)
├── gateway-service/               # Spring Cloud Gateway + Filtre JWT (:8080)
├── auth-service/                  # Spring Security + JWT (:8085)
├── customer-service/              # Micro-service Clients CQRS/ES (:8081)
├── inventory-service/             # Micro-service Inventaire CQRS/ES (:8082)
├── order-service/                 # Micro-service Commandes CQRS/ES + Kafka Producer (:8083)
├── analytics-service/             # Kafka Streams Analytics fenêtre 5s (:8084)
└── frontend/                      # Application SPA React + TypeScript + Tailwind (:5173)
```
