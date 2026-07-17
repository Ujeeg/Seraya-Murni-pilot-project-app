---
name: database-development
description: Guides database design, schema modeling, migrations, queries, indexing, and ORM setup for PostgreSQL, MySQL, SQLite, MongoDB, and Supabase. Covers normalization, relationships, performance optimization, backup, and security. Use when designing schemas, writing migrations, optimizing queries, setting up databases, or integrating data layers in applications.
---

# Database Development

## When to Apply

Use for schema design, migrations, query writing, performance tuning, data modeling, and backend data layer setup in any application.

## Database Selection

| Need | Default | Alternatives |
|------|---------|--------------|
| Production web/SaaS | PostgreSQL | MySQL 8 |
| Serverless / edge | Supabase (Postgres) | PlanetScale, Neon |
| Embedded / desktop / mobile | SQLite | — |
| Document / flexible schema | MongoDB | PostgreSQL JSONB |
| Real-time + auth built-in | Supabase | Firebase |
| Cache / sessions | Redis | — |

Default to **PostgreSQL** unless constraints dictate otherwise.

## Schema Design Workflow

### 1. Model Entities
- Identify nouns: User, Order, Product, etc.
- Define attributes and types
- Map relationships: 1:1, 1:N, N:M (junction table)

### 2. Normalize (3NF baseline)
- No repeating groups
- Each non-key attribute depends on the whole primary key
- No transitive dependencies

Denormalize only for proven performance needs (with documentation).

### 3. Conventions
```
Tables:     snake_case, plural (users, order_items)
Columns:    snake_case (created_at, user_id)
PK:         id (UUID or BIGINT)
Timestamps: created_at, updated_at (always)
Soft delete: deleted_at (nullable) when needed
```

### 4. Common Patterns

```sql
-- Users
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Orders with FK
CREATE TABLE orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status VARCHAR(50) NOT NULL DEFAULT 'pending',
  total DECIMAL(12,2) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Junction table (N:M)
CREATE TABLE user_roles (
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  role_id UUID REFERENCES roles(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, role_id)
);
```

## Migrations

Never edit production schema manually. Use migration tools:

| Stack | Tool |
|-------|------|
| Node/TS | Prisma Migrate, Drizzle Kit, Knex |
| Python | Alembic |
| Ruby | Rails migrations |
| .NET | EF Core Migrations |
| Raw SQL | Flyway, golang-migrate |

Rules:
- One logical change per migration
- Migrations are immutable once deployed
- Always write `down` / rollback when possible
- Test migrations on copy of production data

## Indexing Strategy

```sql
-- Foreign keys (almost always index)
CREATE INDEX idx_orders_user_id ON orders(user_id);

-- Frequent filters
CREATE INDEX idx_orders_status ON orders(status);

-- Composite for common query patterns
CREATE INDEX idx_orders_user_status ON orders(user_id, status);

-- Partial index
CREATE INDEX idx_active_users ON users(email) WHERE deleted_at IS NULL;
```

- Index columns in WHERE, JOIN, ORDER BY
- Avoid over-indexing (slows writes)
- Use `EXPLAIN ANALYZE` to verify query plans

## Query Best Practices

- Select only needed columns (`SELECT *` only in dev)
- Use parameterized queries (never string concatenation)
- Paginate large results: `LIMIT` + `OFFSET` or cursor-based
- Batch inserts for bulk data
- Use transactions for multi-step operations

```sql
BEGIN;
  UPDATE accounts SET balance = balance - 100 WHERE id = 'from_id';
  UPDATE accounts SET balance = balance + 100 WHERE id = 'to_id';
  INSERT INTO transactions (...) VALUES (...);
COMMIT;
```

## ORM Setup (Prisma example)

```prisma
model User {
  id        String   @id @default(uuid())
  email     String   @unique
  orders    Order[]
  createdAt DateTime @default(now()) @map("created_at")
  @@map("users")
}

model Order {
  id     String @id @default(uuid())
  userId String @map("user_id")
  user   User   @relation(fields: [userId], references: [id])
  @@index([userId])
  @@map("orders")
}
```

## Security

- Least privilege: app user ≠ superuser
- Encrypt sensitive columns (PII) at rest
- Row Level Security (RLS) in Supabase/Postgres for multi-tenant
- Audit log for sensitive operations
- Regular backups with tested restore procedure
- Never log passwords or tokens

## Performance Checklist

- [ ] Indexes on FK and frequent filter columns
- [ ] Connection pooling (PgBouncer, Prisma pool)
- [ ] N+1 queries eliminated (JOIN or eager load)
- [ ] Slow query log monitored
- [ ] Vacuum/analyze scheduled (Postgres)

## Backup & Recovery

| DB | Method |
|----|--------|
| PostgreSQL | pg_dump, WAL archiving, managed snapshots |
| SQLite | File copy while app paused, or `.backup` |
| MongoDB | mongodump, Atlas backups |

Test restore monthly. Document RPO/RTO targets.

## Pair With

- **web-app-development**: API layer consuming database
- **mobile-app-development**: offline sync schema design
- **desktop-app-development**: local SQLite integration
