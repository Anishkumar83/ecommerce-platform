# ADR-009: Decoupled Caching Abstraction and Failure Resilience Policies

## Status
Accepted

## Context
High-traffic reads in e-commerce (e.g., catalog items, active promotions, shipping tiers) frequently rely on caching layers (Redis, Memcached, Hazelcast, local memory). However:
- Hardcoding Redis or specific cache clients inside the core JDBC execution engine creates heavy dependencies, tight coupling, and prevents services from choosing their own caching infrastructure.
- In distributed environments, cache clusters experience network partitions, latency spikes, or outages. If a cache failure brings down the entire application, caching becomes an availability liability rather than an optimization.

## Decision
We decouple caching from the core JDBC engine through a dedicated `CacheCoordinator` and `CacheProvider` SPI:

1. **Independent Caching Layer:**
   - Core JDBC executors have zero direct dependency on caching.
   - `CacheProvider` defines the cache store SPI (`get`, `put`, `evict`, `clear`).
   - Default built-in implementation: `LocalCacheProvider` providing bounded thread-safe LRU caching with per-entry TTL expiration.
   - Consuming services can supply a distributed cache provider (e.g., Redis or Hazelcast) simply by registering a `@Bean CacheProvider`.
2. **Explicit Resilience Policies (Fail-Open vs Fail-Closed):**
   - Configured via `FailMode`:
     - `FAIL_OPEN` (default): If the cache provider throws an exception (timeout, connection loss), the error is logged and the operation falls back to executing against the primary database.
     - `FAIL_CLOSED`: If the cache provider throws an exception, the operation immediately aborts with `DataAccessCacheException`, preventing thundering herds from overwhelming the database during an outage.
3. **Invalidation on Mutations:**
   - `CacheCoordinator.invalidateOnMutation(...)` enables clean eviction when write operations occur.
4. **Bypass Capability:**
   - `ExecutionOptions.builder().bypassCache(true).build()` enables forced database reads when up-to-the-millisecond consistency is required.

## Consequences
### Positive
- Core database execution remains completely functional and testable without any cache infrastructure.
- Services can seamlessly switch between local, Redis, or mock caches without altering application code.
- Predictable resilience behavior during cache outages configured via external YAML properties.

### Negative
- Developers must orchestrate calls through `CacheCoordinator` when caching is desired, rather than relying on opaque bytecode weaving.
