---
title: Redis Guide
description: Enterprise standards for Redis 7+ caching and data structures
sidebar_position: 2
category: Databases
tags:
  - redis
  - cache
  - session
  - elasticache
  - best-practices
---

# Redis Guide

Enterprise standards for Redis 7+ deployment on AWS ElastiCache for caching, session storage, and rate limiting.

## Redis Version Standard

**Current Version**: Redis 7+
**Deployment**: AWS ElastiCache for Redis
**Minimum Version**: Redis 7.0
**Recommended**: Latest stable 7.x release

### Why Redis 7+?

- Redis Functions (alternative to Lua scripts)
- Improved memory efficiency
- Better replication performance
- Redis on Flash support
- Enhanced security features
- ACL improvements

## When to Use Redis

### Primary Use Cases:

✅ **Caching**: Reduce database load, speed up reads
✅ **Session Storage**: Distributed session management
✅ **Rate Limiting**: API throttling, user quotas
✅ **Pub/Sub**: Real-time messaging, notifications
✅ **Leaderboards**: Sorted sets for rankings
✅ **Queues**: Simple job queues (use with caution)
✅ **Distributed Locks**: Coordination across services

### Not Ideal For:

❌ **Primary Data Store**: Not durable by default
❌ **Complex Queries**: Use PostgreSQL for JOINs
❌ **Large Objects**: Keep values < 1MB
❌ **Long-Term Storage**: Use PostgreSQL or S3

## AWS ElastiCache Configuration

### Production Cluster Setup

```hcl
# Terraform configuration
resource "aws_elasticache_replication_group" "redis" {
  replication_group_id       = "myapp-redis"
  replication_group_description = "Redis cluster for myapp"

  # Engine
  engine         = "redis"
  engine_version = "7.0"

  # Node configuration
  node_type            = "cache.r6g.large"  # 13.07 GB memory
  num_cache_clusters   = 3                   # 1 primary + 2 replicas
  parameter_group_name = aws_elasticache_parameter_group.redis7.name

  # Network
  subnet_group_name  = aws_elasticache_subnet_group.redis.name
  security_group_ids = [aws_security_group.redis.id]
  port               = 6379

  # High Availability
  automatic_failover_enabled = true
  multi_az_enabled          = true

  # Backup
  snapshot_retention_limit = 5
  snapshot_window         = "03:00-05:00"
  maintenance_window      = "sun:05:00-sun:07:00"

  # Encryption
  at_rest_encryption_enabled = true
  transit_encryption_enabled = true
  auth_token_enabled        = true

  # Logging
  log_delivery_configuration {
    destination      = aws_cloudwatch_log_group.redis_slow_log.name
    destination_type = "cloudwatch-logs"
    log_format       = "json"
    log_type         = "slow-log"
  }

  tags = {
    Environment = "production"
    Application = "myapp"
  }
}

resource "aws_elasticache_parameter_group" "redis7" {
  name   = "myapp-redis7"
  family = "redis7"

  parameter {
    name  = "maxmemory-policy"
    value = "allkeys-lru"
  }

  parameter {
    name  = "timeout"
    value = "300"
  }

  parameter {
    name  = "tcp-keepalive"
    value = "300"
  }
}
```

## Connection Best Practices

### Node.js (ioredis)

```javascript
const Redis = require("ioredis");

// Cluster configuration
const redis = new Redis.Cluster(
  [
    {
      host: process.env.REDIS_HOST,
      port: 6379,
    },
  ],
  {
    redisOptions: {
      password: process.env.REDIS_PASSWORD,
      tls: {
        rejectUnauthorized: true,
      },
    },
    retryStrategy(times) {
      const delay = Math.min(times * 50, 2000);
      return delay;
    },
    enableReadyCheck: true,
    maxRetriesPerRequest: 3,
  }
);

redis.on("error", (err) => {
  console.error("Redis error:", err);
});

redis.on("connect", () => {
  console.log("Redis connected");
});

module.exports = redis;
```

### Python (redis-py)

```python
import redis
from redis.backoff import ExponentialBackoff
from redis.retry import Retry
from redis.exceptions import ConnectionError, TimeoutError

# Connection with retry logic
redis_client = redis.Redis(
    host=os.getenv('REDIS_HOST'),
    port=6379,
    password=os.getenv('REDIS_PASSWORD'),
    ssl=True,
    ssl_cert_reqs='required',
    decode_responses=True,
    retry=Retry(ExponentialBackoff(), 3),
    retry_on_error=[ConnectionError, TimeoutError],
    socket_keepalive=True,
    socket_connect_timeout=5,
    socket_timeout=5,
)

# Connection pool for better performance
pool = redis.ConnectionPool(
    host=os.getenv('REDIS_HOST'),
    port=6379,
    password=os.getenv('REDIS_PASSWORD'),
    ssl=True,
    max_connections=50,
    decode_responses=True,
)

redis_client = redis.Redis(connection_pool=pool)
```

## Common Patterns

### 1. Caching with TTL

```javascript
// Cache-aside pattern
async function getUser(userId) {
  const cacheKey = `user:${userId}`;

  // Try cache first
  const cached = await redis.get(cacheKey);
  if (cached) {
    return JSON.parse(cached);
  }

  // Cache miss - fetch from database
  const user = await db.users.findById(userId);

  // Store in cache with 1 hour TTL
  await redis.setex(cacheKey, 3600, JSON.stringify(user));

  return user;
}

// Update cache on write
async function updateUser(userId, data) {
  const user = await db.users.update(userId, data);

  // Invalidate cache
  await redis.del(`user:${userId}`);

  return user;
}
```

```python
# Python version
import json
from typing import Optional

async def get_user(user_id: str) -> Optional[dict]:
    cache_key = f"user:{user_id}"

    # Try cache first
    cached = await redis_client.get(cache_key)
    if cached:
        return json.loads(cached)

    # Cache miss - fetch from database
    user = await db.users.find_by_id(user_id)

    # Store in cache with 1 hour TTL
    await redis_client.setex(
        cache_key,
        3600,
        json.dumps(user, default=str)
    )

    return user
```

### 2. Session Storage

```javascript
// Store session
async function createSession(userId, sessionData) {
  const sessionId = generateUUID();
  const sessionKey = `session:${sessionId}`;

  await redis.setex(
    sessionKey,
    86400, // 24 hours
    JSON.stringify({
      userId,
      ...sessionData,
      createdAt: Date.now(),
    })
  );

  return sessionId;
}

// Get session
async function getSession(sessionId) {
  const sessionKey = `session:${sessionId}`;
  const session = await redis.get(sessionKey);

  if (!session) {
    return null;
  }

  // Extend TTL on access
  await redis.expire(sessionKey, 86400);

  return JSON.parse(session);
}

// Delete session
async function deleteSession(sessionId) {
  await redis.del(`session:${sessionId}`);
}
```

### 3. Rate Limiting (Fixed Window)

```javascript
async function checkRateLimit(userId, limit = 100, window = 60) {
  const key = `ratelimit:${userId}:${Math.floor(Date.now() / 1000 / window)}`;

  const current = await redis.incr(key);

  // Set expiry on first request
  if (current === 1) {
    await redis.expire(key, window);
  }

  return {
    allowed: current <= limit,
    remaining: Math.max(0, limit - current),
    resetAt: Math.ceil(Date.now() / 1000 / window) * window,
  };
}

// Usage in middleware
app.use(async (req, res, next) => {
  const userId = req.user.id;
  const result = await checkRateLimit(userId);

  res.setHeader("X-RateLimit-Limit", 100);
  res.setHeader("X-RateLimit-Remaining", result.remaining);
  res.setHeader("X-RateLimit-Reset", result.resetAt);

  if (!result.allowed) {
    return res.status(429).json({ error: "Too many requests" });
  }

  next();
});
```

### 4. Rate Limiting (Sliding Window)

```javascript
async function slidingWindowRateLimit(userId, limit = 100, window = 60) {
  const key = `ratelimit:${userId}`;
  const now = Date.now();
  const windowStart = now - window * 1000;

  // Use Redis pipeline for atomic operations
  const pipeline = redis.pipeline();

  // Remove old entries
  pipeline.zremrangebyscore(key, 0, windowStart);

  // Count requests in window
  pipeline.zcard(key);

  // Add current request
  pipeline.zadd(key, now, `${now}-${Math.random()}`);

  // Set expiry
  pipeline.expire(key, window);

  const results = await pipeline.exec();
  const count = results[1][1];

  return {
    allowed: count < limit,
    remaining: Math.max(0, limit - count - 1),
  };
}
```

### 5. Distributed Locks

```javascript
// Redlock implementation
const Redlock = require("redlock");

const redlock = new Redlock([redis], {
  retryCount: 10,
  retryDelay: 200,
  retryJitter: 200,
});

async function withLock(resource, callback) {
  const lock = await redlock.acquire([`lock:${resource}`], 5000); // 5 second TTL

  try {
    return await callback();
  } finally {
    await lock.release();
  }
}

// Usage
await withLock("user:123:update", async () => {
  const user = await getUser("123");
  user.balance += 100;
  await updateUser("123", user);
});
```

### 6. Pub/Sub for Real-time Updates

```javascript
// Publisher
async function publishUserUpdate(userId, data) {
  await redis.publish(
    "user:updates",
    JSON.stringify({ userId, data, timestamp: Date.now() })
  );
}

// Subscriber
const subscriber = redis.duplicate();

subscriber.subscribe("user:updates", (err, count) => {
  console.log(`Subscribed to ${count} channels`);
});

subscriber.on("message", (channel, message) => {
  const update = JSON.parse(message);
  console.log("User update:", update);

  // Handle update (e.g., invalidate cache, notify websocket clients)
});
```

### 7. Sorted Sets for Leaderboards

```javascript
// Add score
async function addScore(userId, score) {
  await redis.zadd("leaderboard", score, userId);
}

// Get top 10
async function getTopPlayers(limit = 10) {
  const results = await redis.zrevrange(
    "leaderboard",
    0,
    limit - 1,
    "WITHSCORES"
  );

  const leaderboard = [];
  for (let i = 0; i < results.length; i += 2) {
    leaderboard.push({
      userId: results[i],
      score: parseInt(results[i + 1]),
      rank: i / 2 + 1,
    });
  }

  return leaderboard;
}

// Get user rank
async function getUserRank(userId) {
  const rank = await redis.zrevrank("leaderboard", userId);
  const score = await redis.zscore("leaderboard", userId);

  return {
    rank: rank !== null ? rank + 1 : null,
    score: score ? parseInt(score) : 0,
  };
}
```

### 8. Cache Patterns

```javascript
// Write-through cache
async function writeThrough(key, value, ttl = 3600) {
  // Write to database
  await db.save(key, value);

  // Write to cache
  await redis.setex(`cache:${key}`, ttl, JSON.stringify(value));
}

// Write-behind cache (async)
async function writeBehind(key, value, ttl = 3600) {
  // Write to cache immediately
  await redis.setex(`cache:${key}`, ttl, JSON.stringify(value));

  // Queue database write
  await queue.add("db-write", { key, value });
}

// Cache warming
async function warmCache(keys) {
  const pipeline = redis.pipeline();

  for (const key of keys) {
    const value = await db.get(key);
    pipeline.setex(`cache:${key}`, 3600, JSON.stringify(value));
  }

  await pipeline.exec();
}
```

## Key Naming Conventions

```javascript
// Good key naming patterns
const KEYS = {
  user: (id) => `user:${id}`,
  userSession: (id) => `session:user:${id}`,
  userCache: (id) => `cache:user:${id}`,
  rateLimit: (userId, endpoint) => `ratelimit:${userId}:${endpoint}`,
  lock: (resource) => `lock:${resource}`,
  queue: (name) => `queue:${name}`,
};

// Use colons to create hierarchy
// user:123:profile
// user:123:settings
// user:123:sessions
```

## Monitoring and Optimization

### Key Metrics

```bash
# Monitor memory usage
INFO memory

# Check keyspace
INFO keyspace

# Monitor slow commands
SLOWLOG GET 10

# Check hit rate
INFO stats
# Look for: keyspace_hits, keyspace_misses
# Hit rate = hits / (hits + misses)
```

### Performance Tips

```javascript
// 1. Use pipelines for multiple commands
const pipeline = redis.pipeline();
pipeline.set("key1", "value1");
pipeline.set("key2", "value2");
pipeline.set("key3", "value3");
await pipeline.exec();

// 2. Use MGET/MSET for multiple keys
await redis.mset("key1", "value1", "key2", "value2");
const values = await redis.mget("key1", "key2");

// 3. Use hashes for related data
await redis.hset("user:123", {
  name: "John Doe",
  email: "john@example.com",
  age: "30",
});
const user = await redis.hgetall("user:123");

// 4. Use scan instead of keys in production
let cursor = "0";
do {
  const [newCursor, keys] = await redis.scan(
    cursor,
    "MATCH",
    "user:*",
    "COUNT",
    100
  );
  cursor = newCursor;
  // Process keys
} while (cursor !== "0");
```

## Data Persistence

### RDB (Snapshots)

```conf
# Redis configuration
save 900 1      # Save after 900 sec if at least 1 key changed
save 300 10     # Save after 300 sec if at least 10 keys changed
save 60 10000   # Save after 60 sec if at least 10000 keys changed
```

### AOF (Append-Only File)

```conf
appendonly yes
appendfsync everysec  # fsync every second (good balance)
```

## Security Best Practices

```javascript
// 1. Use authentication
const redis = new Redis({
  password: process.env.REDIS_PASSWORD,
});

// 2. Use TLS/SSL
const redis = new Redis({
  tls: {
    rejectUnauthorized: true,
  },
});

// 3. Rename dangerous commands (in redis.conf)
// rename-command FLUSHDB ""
// rename-command FLUSHALL ""
// rename-command KEYS ""

// 4. Set maxmemory limit
// maxmemory 2gb
// maxmemory-policy allkeys-lru
```

## Best Practices Checklist

- [ ] Use Redis 7+ for new deployments
- [ ] Enable encryption at rest and in transit
- [ ] Use authentication (AUTH command)
- [ ] Enable Multi-AZ for high availability
- [ ] Use connection pooling
- [ ] Set appropriate TTLs on all keys
- [ ] Use pipelines for bulk operations
- [ ] Avoid using KEYS in production (use SCAN)
- [ ] Monitor memory usage and eviction policy
- [ ] Use proper key naming conventions
- [ ] Handle connection failures gracefully
- [ ] Monitor cache hit rates
- [ ] Use sorted sets for rankings/leaderboards
- [ ] Implement proper error handling
- [ ] Regular backups (RDB snapshots)

## Related Documentation

- [Node.js Guidelines](../languages-frameworks/nodejs-guidelines)
- [Python Guidelines](../languages-frameworks/python-guidelines)
- [PostgreSQL Guide](./postgresql-guide)
- [AWS Architecture](../cloud/aws-architecture)
