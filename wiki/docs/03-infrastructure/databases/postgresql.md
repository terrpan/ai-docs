---
title: PostgreSQL Guide
description: Enterprise standards for PostgreSQL 15+ database management
sidebar_position: 1
category: Databases
tags:
  - postgresql
  - database
  - sql
  - rds
  - best-practices
---

# PostgreSQL Guide

Enterprise standards for PostgreSQL 15+ database management on AWS RDS.

## PostgreSQL Version Standard

**Current Version**: PostgreSQL 15+
**Deployment**: AWS RDS PostgreSQL
**Minimum Version**: PostgreSQL 15.4
**Recommended**: Latest stable 15.x release

### Why PostgreSQL 15+?

- MERGE statement support (SQL standard)
- Improved performance for sorts and in-memory operations
- Better logical replication
- Enhanced security features
- Public schema permissions changes
- Better connection scaling

## When to Use PostgreSQL

### Primary Use Cases:

✅ **Transactional Applications**: ACID compliance required
✅ **Complex Queries**: JOINs, subqueries, CTEs
✅ **JSON Workloads**: JSONB type with indexing
✅ **Full-Text Search**: Built-in text search capabilities
✅ **Geospatial Data**: PostGIS extension
✅ **Time-Series Data**: TimescaleDB extension option

### Consider Alternatives For:

⚠️ **Simple Key-Value**: Use Redis for caching
⚠️ **Document Store**: Consider MongoDB for schema-less data
⚠️ **Real-time Analytics**: Consider ClickHouse for OLAP
⚠️ **Graph Data**: Consider Neo4j for complex relationships

## AWS RDS Configuration

### Production Instance Specs

```hcl
# Terraform configuration
resource "aws_db_instance" "postgresql" {
  identifier = "myapp-prod-db"

  # Engine
  engine         = "postgres"
  engine_version = "15.4"

  # Instance
  instance_class    = "db.r6g.xlarge"  # 4 vCPU, 32 GB RAM
  allocated_storage = 100
  storage_type      = "gp3"
  iops             = 3000
  storage_encrypted = true

  # Database
  db_name  = "myapp"
  username = "admin"
  password = var.db_password  # Use secrets manager
  port     = 5432

  # Backup
  backup_retention_period = 7
  backup_window          = "03:00-04:00"
  maintenance_window     = "sun:04:00-sun:05:00"

  # High Availability
  multi_az               = true

  # Monitoring
  enabled_cloudwatch_logs_exports = ["postgresql", "upgrade"]
  performance_insights_enabled    = true
  performance_insights_retention_period = 7

  # Network
  db_subnet_group_name   = aws_db_subnet_group.database.name
  vpc_security_group_ids = [aws_security_group.database.id]
  publicly_accessible    = false

  # Parameters
  parameter_group_name = aws_db_parameter_group.postgresql15.name

  # Deletion protection
  deletion_protection = true
  skip_final_snapshot = false
  final_snapshot_identifier = "myapp-prod-db-final-snapshot"

  tags = {
    Environment = "production"
    Application = "myapp"
  }
}

resource "aws_db_parameter_group" "postgresql15" {
  name   = "myapp-postgres15"
  family = "postgres15"

  parameter {
    name  = "shared_preload_libraries"
    value = "pg_stat_statements"
  }

  parameter {
    name  = "log_statement"
    value = "ddl"
  }

  parameter {
    name  = "log_min_duration_statement"
    value = "1000"  # Log queries > 1 second
  }

  parameter {
    name  = "max_connections"
    value = "200"
  }
}
```

## Database Design Best Practices

### Schema Design

```sql
-- Create schemas for organization
CREATE SCHEMA IF NOT EXISTS app;
CREATE SCHEMA IF NOT EXISTS audit;
CREATE SCHEMA IF NOT EXISTS analytics;

-- Set search path
ALTER DATABASE myapp SET search_path TO app, public;

-- Users table with proper constraints
CREATE TABLE app.users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) NOT NULL UNIQUE,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    hashed_password VARCHAR(255) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    version INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT email_format CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}$')
);

-- Indexes
CREATE INDEX idx_users_email ON app.users(email);
CREATE INDEX idx_users_is_active ON app.users(is_active) WHERE is_active = true;
CREATE INDEX idx_users_created_at ON app.users(created_at DESC);

-- Audit table
CREATE TABLE audit.user_changes (
    id BIGSERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES app.users(id),
    changed_by UUID REFERENCES app.users(id),
    changed_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    old_values JSONB,
    new_values JSONB,
    operation VARCHAR(10) NOT NULL CHECK (operation IN ('INSERT', 'UPDATE', 'DELETE'))
);

CREATE INDEX idx_user_changes_user_id ON audit.user_changes(user_id);
CREATE INDEX idx_user_changes_changed_at ON audit.user_changes(changed_at DESC);
```

### Automatic Updated_at Trigger

```sql
-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    NEW.version = NEW.version + 1;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply trigger to users table
CREATE TRIGGER update_users_updated_at
    BEFORE UPDATE ON app.users
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
```

### Audit Logging Trigger

```sql
CREATE OR REPLACE FUNCTION audit_user_changes()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'DELETE' THEN
        INSERT INTO audit.user_changes (user_id, operation, old_values)
        VALUES (OLD.id, 'DELETE', to_jsonb(OLD));
        RETURN OLD;
    ELSIF TG_OP = 'UPDATE' THEN
        INSERT INTO audit.user_changes (user_id, operation, old_values, new_values)
        VALUES (NEW.id, 'UPDATE', to_jsonb(OLD), to_jsonb(NEW));
        RETURN NEW;
    ELSIF TG_OP = 'INSERT' THEN
        INSERT INTO audit.user_changes (user_id, operation, new_values)
        VALUES (NEW.id, 'INSERT', to_jsonb(NEW));
        RETURN NEW;
    END IF;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER audit_users
    AFTER INSERT OR UPDATE OR DELETE ON app.users
    FOR EACH ROW
    EXECUTE FUNCTION audit_user_changes();
```

## Performance Optimization

### Indexes

```sql
-- B-tree index (default, good for equality and range queries)
CREATE INDEX idx_users_last_name ON app.users(last_name);

-- Partial index (smaller, faster for specific queries)
CREATE INDEX idx_active_users_email
    ON app.users(email)
    WHERE is_active = true;

-- Composite index (order matters!)
CREATE INDEX idx_users_last_first
    ON app.users(last_name, first_name);

-- GIN index for JSONB
ALTER TABLE app.users ADD COLUMN metadata JSONB;
CREATE INDEX idx_users_metadata ON app.users USING GIN (metadata);

-- Full-text search
ALTER TABLE app.users ADD COLUMN search_vector tsvector;

CREATE INDEX idx_users_search
    ON app.users
    USING GIN (search_vector);

-- Update search vector on changes
CREATE OR REPLACE FUNCTION users_search_vector_update()
RETURNS TRIGGER AS $$
BEGIN
    NEW.search_vector :=
        to_tsvector('english', COALESCE(NEW.first_name, '')) ||
        to_tsvector('english', COALESCE(NEW.last_name, '')) ||
        to_tsvector('english', COALESCE(NEW.email, ''));
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER users_search_vector_trigger
    BEFORE INSERT OR UPDATE ON app.users
    FOR EACH ROW
    EXECUTE FUNCTION users_search_vector_update();
```

### Query Optimization

```sql
-- Use EXPLAIN ANALYZE to understand query plans
EXPLAIN ANALYZE
SELECT * FROM app.users
WHERE email = 'user@example.com';

-- Use CTEs for readability
WITH active_users AS (
    SELECT * FROM app.users WHERE is_active = true
),
recent_users AS (
    SELECT * FROM active_users
    WHERE created_at > CURRENT_DATE - INTERVAL '30 days'
)
SELECT COUNT(*) FROM recent_users;

-- Use window functions instead of subqueries
SELECT
    id,
    email,
    created_at,
    ROW_NUMBER() OVER (PARTITION BY DATE(created_at) ORDER BY created_at) as daily_rank
FROM app.users
WHERE created_at > CURRENT_DATE - INTERVAL '7 days';

-- Use EXISTS instead of IN for large datasets
SELECT u.* FROM app.users u
WHERE EXISTS (
    SELECT 1 FROM app.orders o
    WHERE o.user_id = u.id AND o.total > 1000
);
```

### Connection Pooling

```python
# Python with SQLAlchemy
from sqlalchemy import create_engine
from sqlalchemy.pool import QueuePool

engine = create_engine(
    "postgresql://user:pass@host:5432/db",
    poolclass=QueuePool,
    pool_size=10,        # Normal pool size
    max_overflow=20,     # Can grow to 30 total
    pool_timeout=30,     # Wait up to 30s for connection
    pool_recycle=3600,   # Recycle connections after 1 hour
    pool_pre_ping=True,  # Verify connections before use
)
```

```javascript
// Node.js with pg
const { Pool } = require("pg");

const pool = new Pool({
  host: "localhost",
  port: 5432,
  database: "mydb",
  user: "user",
  password: "pass",
  max: 20, // Max pool size
  idleTimeoutMillis: 30000, // Close idle clients after 30s
  connectionTimeoutMillis: 2000, // Timeout acquiring connection
});
```

## Migrations with Alembic (Python)

### Setup

```bash
# Initialize Alembic
alembic init migrations

# Edit alembic.ini
sqlalchemy.url = postgresql://user:pass@host:5432/db
```

### Create Migration

```bash
# Auto-generate migration from models
alembic revision --autogenerate -m "create users table"

# Create empty migration
alembic revision -m "add custom index"
```

### Migration File

```python
# migrations/versions/001_create_users_table.py
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import UUID

revision = '001'
down_revision = None

def upgrade():
    op.create_table(
        'users',
        sa.Column('id', UUID(as_uuid=True), primary_key=True),
        sa.Column('email', sa.String(255), nullable=False, unique=True),
        sa.Column('first_name', sa.String(100), nullable=False),
        sa.Column('last_name', sa.String(100), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
    )

    op.create_index('idx_users_email', 'users', ['email'])

def downgrade():
    op.drop_index('idx_users_email')
    op.drop_table('users')
```

### Run Migrations

```bash
# Apply migrations
alembic upgrade head

# Rollback one version
alembic downgrade -1

# Show current version
alembic current

# Show migration history
alembic history
```

## Backup and Recovery

### RDS Automated Backups

```hcl
resource "aws_db_instance" "postgresql" {
  # ... other config ...

  # Automated backups
  backup_retention_period = 7
  backup_window          = "03:00-04:00"

  # Point-in-time recovery
  enabled_cloudwatch_logs_exports = ["postgresql"]

  # Final snapshot on deletion
  skip_final_snapshot = false
  final_snapshot_identifier = "myapp-final-snapshot"
}
```

### Manual Backups

```bash
# Dump entire database
pg_dump -h hostname -U username -d database -F c -f backup.dump

# Dump specific schema
pg_dump -h hostname -U username -d database -n app -F c -f app_schema.dump

# Dump data only (no schema)
pg_dump -h hostname -U username -d database --data-only -F c -f data.dump

# Restore from dump
pg_restore -h hostname -U username -d database -F c backup.dump
```

## Monitoring and Maintenance

### Key Metrics to Monitor

```sql
-- Database size
SELECT
    pg_database.datname,
    pg_size_pretty(pg_database_size(pg_database.datname)) AS size
FROM pg_database
ORDER BY pg_database_size(pg_database.datname) DESC;

-- Table sizes
SELECT
    schemaname,
    tablename,
    pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS size
FROM pg_tables
WHERE schemaname NOT IN ('pg_catalog', 'information_schema')
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC
LIMIT 20;

-- Index usage
SELECT
    schemaname,
    tablename,
    indexname,
    idx_scan,
    idx_tup_read,
    idx_tup_fetch
FROM pg_stat_user_indexes
WHERE idx_scan = 0  -- Unused indexes
ORDER BY pg_relation_size(indexrelid) DESC;

-- Long-running queries
SELECT
    pid,
    now() - pg_stat_activity.query_start AS duration,
    query,
    state
FROM pg_stat_activity
WHERE state != 'idle'
    AND query NOT LIKE '%pg_stat_activity%'
ORDER BY duration DESC;

-- Bloat check
SELECT
    schemaname,
    tablename,
    pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS size,
    n_dead_tup,
    n_live_tup,
    ROUND(n_dead_tup::numeric / NULLIF(n_live_tup, 0) * 100, 2) AS dead_percentage
FROM pg_stat_user_tables
WHERE n_dead_tup > 10000
ORDER BY n_dead_tup DESC;
```

### Maintenance Tasks

```sql
-- Vacuum (reclaim space)
VACUUM ANALYZE app.users;

-- Reindex (rebuild indexes)
REINDEX TABLE app.users;

-- Update statistics
ANALYZE app.users;
```

## Security Best Practices

### User Management

```sql
-- Create read-only user
CREATE USER readonly_user WITH PASSWORD 'secure_password';
GRANT CONNECT ON DATABASE myapp TO readonly_user;
GRANT USAGE ON SCHEMA app TO readonly_user;
GRANT SELECT ON ALL TABLES IN SCHEMA app TO readonly_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA app GRANT SELECT ON TABLES TO readonly_user;

-- Create application user with limited permissions
CREATE USER app_user WITH PASSWORD 'secure_password';
GRANT CONNECT ON DATABASE myapp TO app_user;
GRANT USAGE ON SCHEMA app TO app_user;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA app TO app_user;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA app TO app_user;
```

### Row-Level Security

```sql
-- Enable RLS
ALTER TABLE app.users ENABLE ROW LEVEL SECURITY;

-- Policy: users can only see their own data
CREATE POLICY user_isolation ON app.users
    USING (id = current_setting('app.current_user_id')::uuid);

-- Policy: admins can see all
CREATE POLICY admin_all ON app.users
    USING (current_setting('app.user_role') = 'admin');
```

## Best Practices Checklist

- [ ] Use PostgreSQL 15+ for new deployments
- [ ] Enable automated backups with 7-day retention
- [ ] Use Multi-AZ for production databases
- [ ] Enable Performance Insights
- [ ] Use connection pooling
- [ ] Create proper indexes for queries
- [ ] Use UUID for primary keys
- [ ] Add constraints for data integrity
- [ ] Implement audit logging
- [ ] Use prepared statements (prevent SQL injection)
- [ ] Monitor slow queries
- [ ] Regular vacuum and analyze
- [ ] Use schemas for organization
- [ ] Encrypt data at rest and in transit
- [ ] Use least-privilege access

## Related Documentation

- [Node.js Guidelines](../languages-frameworks/nodejs-guidelines)
- [Python Guidelines](../languages-frameworks/python-guidelines)
- [Java Guidelines](../engineering/java-guidelines)
- [AWS Architecture](../cloud/aws-architecture)
