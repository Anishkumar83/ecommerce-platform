# Caching Abstraction & Resilience Guide

The `data-access` library provides a decoupled, fault-tolerant caching coordinator (`CacheCoordinator`) that allows services to accelerate reads without coupling database execution to specific caching technology.

---

## 1. Architectural Independence

- **No Direct Cache Dependency in JDBC Executors:** Core query, update, and batch executors do not require a cache to operate.
- **Pluggable CacheProvider SPI:**
  ```java
  public interface CacheProvider {
      <T> Optional<T> get(String key);
      <T> void put(String key, T value, Duration ttl);
      void evict(String key);
      void clear();
  }
  ```
- **Built-in `LocalCacheProvider`:** A zero-dependency, thread-safe bounded LRU in-memory cache with per-entry TTL expiration.
- **Enterprise Distributed Caches:** Downstream applications can plug in Redis, Memcached, or Hazelcast simply by exposing a `@Bean CacheProvider`.

---

## 2. Resilience Policies: Fail-Open vs. Fail-Closed

Distributed cache outages are a major cause of cascading service failures. The `CacheCoordinator` handles cache exceptions according to the configured `FailMode`:

### `FAIL_OPEN` (Default)
If the cache provider encounters an outage (timeout, connection refused, serialization error), the coordinator logs a warning and falls back to executing the database query directly.
- **Best for:** Most e-commerce reads (product detail pages, reviews, customer profiles). Maintains service availability during cache incidents.

### `FAIL_CLOSED`
If the cache provider fails, the coordinator throws `DataAccessCacheException` immediately without calling the database.
- **Best for:** Extremely high-traffic hot keys (e.g. Flash Sale landing page). Prevents thousands of concurrent requests from overwhelming and crashing the primary relational database.

---

## 3. Invalidation on Mutation

To prevent stale data after database updates, the coordinator provides `invalidateOnMutation(...)`:

```java
public void updateProductPrice(String productId, double newPrice) {
    cacheCoordinator.invalidateOnMutation("product:" + productId, () -> {
        updateExecutor.update(
                "UPDATE products SET price = ? WHERE id = ?",
                newPrice, productId
        );
    });
}
```
The mutation runs inside the runnable, and if successful, the corresponding cache key is evicted.

---

## 4. Bypassing Cache for Critical Consistency

When a caller needs to read directly from the database (e.g. during payment verification):
```java
ExecutionOptions options = ExecutionOptions.builder()
        .bypassCache(true)
        .build();

ProductDto product = cacheCoordinator.getOrLoad(
        "product:P-101",
        cachePolicy,
        options,
        () -> queryExecutor.queryForObject("SELECT * FROM products WHERE id = 'P-101'", productRowMapper).orElseThrow()
);
```
