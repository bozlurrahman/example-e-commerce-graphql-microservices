# 🛒 E-Commerce SaaS — Apollo Federation v2 + NestJS Microservices

A production-ready GraphQL microservices architecture using Apollo Federation v2, NestJS, Prisma, Redis, and PostgreSQL.

---

## 📐 Architecture Overview

```
                        ┌─────────────────────────────────────┐
                        │           API Gateway                │
         Client ──────► │        (Port 3000)                   │
     Bearer Token        │  • JWT verification                  │
                        │  • Token blacklist (Redis)           │
                        │  • Forwards x-user-id header         │
                        └────────┬──────────┬──────────┬───────┘
                                 │          │          │
               ┌─────────────────▼──┐  ┌───▼────┐  ┌─▼──────────────────┐
               │   User Service     │  │ Order  │  │  Product Service    │
               │   (Port 3001)      │  │Service │  │  (Port 3003)        │
               │                    │  │(3002)  │  │                     │
               │  • register        │  │        │  │  • products (public)│
               │  • login / logout  │  │  • my  │  │  • categories       │
               │  • me              │  │  Orders│  │  • createProduct    │
               │  • users (admin)   │  │  • cre-│  │  • updateProduct    │
               │                    │  │  ateOr │  │  • deleteProduct    │
               │  PostgreSQL DB 1   │  │  der   │  │                     │
               │  Redis (sessions,  │  │        │  │  PostgreSQL DB 3    │
               │  blacklist)        │  │  Post- │  │  Redis (cache)      │
               └────────────────────┘  │  greSQL│  └─────────────────────┘
                                       │  DB 2  │
                                       │  Redis │
                                       │ (cache)│
                                       └────────┘
```

### How Federation Works

```
Query: order.user.name + order.items[].product.sku

1. Gateway  →  Order Service   : resolve Order { id, userId, items[].productId }
2. Gateway  →  User Service    : _entities({ __typename: "User",    id: userId    })
3. Gateway  →  Product Service : _entities({ __typename: "Product", id: productId })
4. Gateway  →  Client          : merged single response
```

No direct HTTP calls between services. No cross-database joins. Federation handles everything.

---

## 🧩 Services

| Service         | Port | Database        | Responsibility                        |
|-----------------|------|-----------------|---------------------------------------|
| Gateway         | 3000 | —               | JWT auth, request routing, schema federation |
| User Service    | 3001 | PostgreSQL (DB1)| Registration, login, logout, user management |
| Order Service   | 3002 | PostgreSQL (DB2)| Order creation, status tracking       |
| Product Service | 3003 | PostgreSQL (DB3)| Product catalog, categories, inventory |
| Redis           | 6379 | —               | Token blacklist, session cache, query cache |

---

## 🔐 Authentication Flow

```
1. Client calls login mutation  →  User Service issues JWT
2. Client sends Bearer token    →  Gateway verifies JWT + checks Redis blacklist
3. Gateway extracts userId      →  Forwards x-user-id + x-user-role headers
4. Subgraphs trust the header   →  Never verify JWT themselves
5. Client calls logout          →  Token added to Redis blacklist until expiry
```

> Services are protected from direct access via `x-internal-secret` header that only the gateway sends.

---

## 📁 Project Structure

```
ecommerce-federation/
├── docker-compose.yml
├── README.md
│
├── gateway/
│   ├── Dockerfile
│   ├── package.json
│   ├── tsconfig.json
│   └── src/
│       ├── main.ts
│       └── gateway.module.ts        # JWT verify + Redis blacklist + subgraph routing
│
├── user-service/
│   ├── Dockerfile
│   ├── package.json
│   ├── tsconfig.json
│   ├── .env
│   ├── prisma/
│   │   └── schema.prisma            # User, Role enum
│   └── src/
│       ├── main.ts
│       ├── app.module.ts
│       ├── prisma/                  # PrismaService (global)
│       ├── auth/
│       │   ├── auth.module.ts
│       │   ├── auth.service.ts      # register, login, logout + Redis
│       │   └── gateway-auth.guard.ts
│       └── user/
│           ├── user.module.ts
│           ├── user.resolver.ts     # @ResolveReference for Federation
│           ├── user.service.ts      # findById with Redis cache
│           ├── entities/
│           │   └── user.entity.ts   # @key(fields:"id") @shareable
│           └── dto/
│               ├── login.input.ts
│               ├── register.input.ts
│               └── auth-payload.model.ts
│
├── order-service/
│   ├── Dockerfile
│   ├── package.json
│   ├── tsconfig.json
│   ├── .env
│   ├── prisma/
│   │   └── schema.prisma            # Order, OrderItem, OrderStatus enum
│   └── src/
│       ├── main.ts
│       ├── app.module.ts
│       ├── prisma/
│       ├── auth/
│       │   └── gateway-auth.guard.ts
│       └── order/
│           ├── order.module.ts
│           ├── order.resolver.ts    # @ResolveField user + product via Federation
│           ├── order.service.ts     # CRUD + Redis cache invalidation
│           ├── entities/
│           │   ├── order.entity.ts
│           │   ├── order-item.entity.ts
│           │   ├── user.entity.ts   # Federation stub (@extends @key @external)
│           │   └── product.entity.ts# Federation stub (@extends @key @external)
│           └── dto/
│               ├── create-order.input.ts
│               └── update-order-status.input.ts
│
└── product-service/
    ├── Dockerfile
    ├── package.json
    ├── tsconfig.json
    ├── tsconfig.seed.json
    ├── .env
    ├── prisma/
    │   ├── schema.prisma            # Product, Category, ProductImage, ProductStatus
    │   └── seed.ts
    └── src/
        ├── main.ts
        ├── app.module.ts
        ├── prisma/
        ├── auth/
        │   └── gateway-auth.guard.ts
        └── product/
            ├── product.module.ts
            ├── product.resolver.ts  # Public queries + Admin mutations
            ├── product.service.ts   # CRUD + filtering + Redis cache
            ├── entities/
            │   └── product.entity.ts# @key(fields:"id") @shareable
            └── dto/
                ├── create-product.input.ts
                ├── update-product.input.ts
                ├── product-filter.input.ts
                └── paginated-product.model.ts
```

---

## 🚀 Getting Started

### Prerequisites

- Node.js 20+
- Docker + Docker Compose V2 (`docker compose` not `docker-compose`)
- npm 10+

### 1. Clone & Install Dependencies

```bash
git clone <your-repo-url>
cd ecommerce-federation

# Install dependencies for all services
cd gateway         && npm install && cd ..
cd user-service    && npm install && cd ..
cd order-service   && npm install && cd ..
cd product-service && npm install && cd ..
```

### 2. Configure Environment Variables

**`gateway/.env`**
```env
JWT_SECRET=super-secret-jwt-key-change-in-prod
INTERNAL_SECRET=internal-secret-change-in-prod
REDIS_URL=redis://localhost:6380
USER_SERVICE_URL=http://localhost:3001/graphql
ORDER_SERVICE_URL=http://localhost:3002/graphql
PRODUCT_SERVICE_URL=http://localhost:3003/graphql
```

**`user-service/.env`**
```env
USER_DATABASE_URL=postgresql://postgres:postgres@localhost:5433/users_db
JWT_SECRET=super-secret-jwt-key-change-in-prod
INTERNAL_SECRET=internal-secret-change-in-prod
REDIS_URL=redis://localhost:6380
```

**`order-service/.env`**
```env
ORDER_DATABASE_URL=postgresql://postgres:postgres@localhost:5434/orders_db
INTERNAL_SECRET=internal-secret-change-in-prod
REDIS_URL=redis://localhost:6380
```

**`product-service/.env`**
```env
PRODUCT_DATABASE_URL=postgresql://postgres:postgres@localhost:5435/products_db
INTERNAL_SECRET=internal-secret-change-in-prod
REDIS_URL=redis://localhost:6380
```

> **Note:** Redis is mapped to host port `6380` to avoid conflicts with any existing Redis on `6379`.

### 3. Start Infrastructure (Databases + Redis)

```bash
docker compose up -d user-db order-db product-db redis
```

Wait until all services are healthy:

```bash
watch docker compose ps
# All should show: Up (healthy)
```

### 4. Run Database Migrations

```bash
# User Service
cd user-service
npx prisma migrate dev --name init
npx prisma generate

# Order Service
cd ../order-service
npx prisma migrate dev --name init
npx prisma generate

# Product Service
cd ../product-service
npx prisma migrate dev --name init
npx prisma generate

cd ..
```

### 5. Seed Product Data

```bash
cd product-service
npx ts-node --project tsconfig.seed.json prisma/seed.ts
```

Expected output:
```
🌱 Seeding...
✅ Category created: Electronics
✅ Category created: Accessories
✅ Product created: Pro Laptop 15"
✅ Product created: Wireless Mouse
✅ Product created: Mechanical Keyboard

🎉 Seed complete!
   Laptop   ID: xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
   Mouse    ID: xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
   Keyboard ID: xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
```

### 6. Start All Services (Development)

Open 4 terminals:

```bash
# Terminal 1 — User Service
cd user-service && npm run start:dev

# Terminal 2 — Order Service
cd order-service && npm run start:dev

# Terminal 3 — Product Service
cd product-service && npm run start:dev

# Terminal 4 — Gateway (start LAST after all services are running)
cd gateway && npm run start:dev
```

Open GraphQL Playground: **http://localhost:3000/graphql**

---

## 🐳 Docker — Full Stack

```bash
# Build and start everything
docker compose up --build -d

# Run migrations inside containers (first time only)
docker compose exec user-service    npx prisma migrate deploy
docker compose exec order-service   npx prisma migrate deploy
docker compose exec product-service npx prisma migrate deploy

# Seed products
docker compose exec product-service \
  npx ts-node --project tsconfig.seed.json prisma/seed.ts

# View logs
docker compose logs -f

# View logs for a specific service
docker compose logs -f gateway
```

---

## 📡 GraphQL API

### Public Endpoints (No Auth Required)

#### Browse Products
```graphql
query {
  products(filter: { limit: 10, page: 1, search: "laptop" }) {
    total
    totalPages
    items {
      id
      name
      sku
      price
      stock
      status
      category { name slug }
      images { url isPrimary }
    }
  }
}
```

#### Get Single Product
```graphql
query {
  product(id: "product-uuid") {
    id name sku price stock
    category { name }
    images { url isPrimary }
  }
}
```

#### List Categories
```graphql
query {
  categories { id name slug description }
}
```

---

### Auth Endpoints

#### Register
```graphql
mutation {
  register(input: {
    email: "user@example.com"
    name: "John Doe"
    password: "secret123"
  }) {
    accessToken
    user { id name email role }
  }
}
```

#### Login
```graphql
mutation {
  login(input: {
    email: "user@example.com"
    password: "secret123"
  }) {
    accessToken
    user { id name email role }
  }
}
```

#### Logout
```graphql
# Header: Authorization: Bearer <token>
mutation {
  logout
}
```

#### Get Current User
```graphql
# Header: Authorization: Bearer <token>
query {
  me { id name email role createdAt }
}
```

---

### Order Endpoints (Auth Required)

#### Create Order
```graphql
# Header: Authorization: Bearer <token>
mutation {
  createOrder(input: {
    items: [
      { productId: "laptop-uuid", name: "Pro Laptop 15\"", price: 999.99, quantity: 1 }
      { productId: "mouse-uuid",  name: "Wireless Mouse",  price: 29.99,  quantity: 2 }
    ]
  }) {
    id
    status
    totalPrice
    user {
      id name email          # ← from User Service via Federation
    }
    items {
      name price quantity
      product {
        id name sku stock    # ← from Product Service via Federation
        category { name }
      }
    }
  }
}
```

#### My Orders
```graphql
# Header: Authorization: Bearer <token>
query {
  myOrders {
    id status totalPrice createdAt
    user { name email }
    items {
      name quantity price
      product { name sku }
    }
  }
}
```

#### Update Order Status (Admin)
```graphql
# Header: Authorization: Bearer <admin-token>
mutation {
  updateOrderStatus(input: {
    id: "order-uuid"
    status: CONFIRMED
  }) {
    id status updatedAt
  }
}
```

---

### Admin Endpoints (ADMIN role required)

#### Create Category
```graphql
mutation {
  createCategory(input: {
    name: "Keyboards"
    slug: "keyboards"
    description: "Mechanical and membrane keyboards"
  }) {
    id name slug
  }
}
```

#### Create Product
```graphql
mutation {
  createProduct(input: {
    name: "Gaming Keyboard"
    sku: "KB-GAMING-001"
    price: 199.99
    stock: 30
    categoryId: "category-uuid"
    description: "RGB gaming keyboard"
    images: [
      { url: "https://example.com/kb.jpg", alt: "Gaming Keyboard", isPrimary: true }
    ]
  }) {
    id name sku price stock
    category { name }
  }
}
```

#### Update Product
```graphql
mutation {
  updateProduct(input: {
    id: "product-uuid"
    price: 179.99
    stock: 25
    status: ACTIVE
  }) {
    id name price stock status
  }
}
```

#### List All Users
```graphql
query {
  users { id name email role isActive createdAt }
}
```

---

## 🔑 Key Design Decisions

### 1. JWT Verified Once at Gateway
Services never touch the JWT. The gateway verifies it, checks Redis blacklist, then forwards `x-user-id` and `x-user-role` as trusted internal headers. This avoids duplicating JWT logic and keeps services focused on their domain.

### 2. No Cross-Database Joins
Each service owns its PostgreSQL database exclusively. `userId` in the Order table and `productId` in OrderItem are plain strings with no foreign key constraints. Cross-entity data is resolved by Apollo Federation at the gateway level, not by Prisma.

### 3. Federation Entity References
```
Order Service returns:  { __typename: "User",    id: order.userId    }
                        { __typename: "Product", id: item.productId  }

Gateway automatically calls:
  User Service    → @ResolveReference({ id }) → full User object
  Product Service → @ResolveReference({ id }) → full Product object
```

### 4. Redis Usage Per Service

| Key Pattern            | Service  | TTL    | Purpose                        |
|------------------------|----------|--------|--------------------------------|
| `blacklist:<token>`    | Gateway  | JWT TTL| Revoked tokens (logout)        |
| `session:<userId>`     | User     | 24h    | Active session info            |
| `user:<id>`            | User     | 5min   | Full user object cache         |
| `orders:user:<userId>` | Order    | 60s    | User's order list cache        |
| `product:<id>`         | Product  | 5min   | Single product cache           |
| `categories:all`       | Product  | 5min   | Full category list cache       |

### 5. `prisma-nestjs-graphql` Usage
Auto-generates GraphQL input/output types from Prisma schema. Custom DTOs are created only for cross-service concerns (Federation stubs, auth payloads) or when the generated types need augmentation.

### 6. Internal Secret
Every subgraph validates `x-internal-secret` header to prevent direct access bypassing the gateway. Only the gateway sends this header.

---

## 🐞 Troubleshooting

### Port Already in Use
```bash
# Find what's using the port
sudo lsof -i :<port>

# Kill the process
sudo kill -9 <pid>
```

### Docker Permission Denied
```bash
sudo usermod -aG docker $USER
newgrp docker
```

### Prisma Client Not Generated
```bash
cd <service>
npx prisma generate
```

### Gateway Schema Composition Error — `@shareable`
Fields appearing in multiple subgraphs must be marked `@shareable` in the owning subgraph and `@external` in referencing subgraphs. Only `@key` fields need `@external` in stub entities.

### `Cannot return null for non-nullable field User.name`
Ensure `@ResolveField user()` returns `{ __typename: 'User', id: order.userId }` — the `__typename` property is required for Federation entity resolution.

### Redis Connection Refused
```bash
# Check if Redis container is running
docker compose ps redis

# Check Redis is reachable
docker compose exec redis redis-cli ping
# Expected: PONG
```

---

## 🛠️ Useful Commands

```bash
# Docker
docker compose up -d                          # Start all services
docker compose down                           # Stop all services
docker compose down -v                        # Stop + wipe all volumes (fresh DB)
docker compose logs -f <service>              # Stream logs
docker compose exec <service> sh              # Shell into container
docker compose up -d --build <service>        # Rebuild single service

# Prisma (run inside service directory)
npx prisma migrate dev --name <migration>     # Create + apply migration
npx prisma migrate deploy                     # Apply migrations (production)
npx prisma generate                           # Regenerate client + GraphQL types
npx prisma studio                             # Open DB GUI at localhost:5555
npx prisma db push                            # Push schema without migration file

# Seed
npx ts-node --project tsconfig.seed.json prisma/seed.ts
```

---

## 📦 Tech Stack

| Technology             | Version  | Purpose                                      |
|------------------------|----------|----------------------------------------------|
| NestJS                 | ^10.3    | Node.js framework for all services           |
| Apollo Federation      | v2       | GraphQL schema federation / stitching        |
| @nestjs/apollo         | ^12.1    | Apollo Server integration for NestJS         |
| @apollo/gateway        | ^2.7     | Federation gateway                           |
| Prisma                 | ^5.9     | ORM + migrations for all PostgreSQL DBs      |
| prisma-nestjs-graphql  | ^20.0    | Auto-generate GraphQL types from Prisma schema|
| PostgreSQL             | 16       | Separate database per service                |
| Redis (ioredis)        | ^5.3     | Token blacklist + query caching              |
| jsonwebtoken           | ^9.0     | JWT signing and verification (gateway only)  |
| bcrypt                 | ^5.1     | Password hashing                             |
| class-validator        | ^0.14    | Input validation                             |
| TypeScript             | ^5.3     | Type safety across all services              |
| Docker Compose V2      | latest   | Container orchestration                      |

---

## 📄 License

MIT
