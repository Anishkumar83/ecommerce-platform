package com.ecommerce.platform.data.cache;

import java.time.Duration;
import java.util.Comparator;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Thread-safe in-memory cache provider with TTL expiration and bounded capacity.
 */
public class LocalCacheProvider implements CacheProvider {

    public static final int DEFAULT_MAX_SIZE = 5000;

    private final int maxCapacity;
    private final ConcurrentHashMap<String, CacheEntry> store = new ConcurrentHashMap<>();

    private record CacheEntry(Object value, long expireAtNanos, long accessNanos) {
        boolean isExpired(long nowNanos) {
            return expireAtNanos > 0 && nowNanos > expireAtNanos;
        }

        CacheEntry withAccess(long nowNanos) {
            return new CacheEntry(value, expireAtNanos, nowNanos);
        }
    }

    public LocalCacheProvider() {
        this(DEFAULT_MAX_SIZE);
    }

    public LocalCacheProvider(int maxCapacity) {
        this.maxCapacity = maxCapacity > 0 ? maxCapacity : DEFAULT_MAX_SIZE;
    }

    @Override
    @SuppressWarnings("unchecked")
    public <T> Optional<T> get(String key, Class<T> targetClass) {
        Objects.requireNonNull(key, "Cache key must not be null");
        Objects.requireNonNull(targetClass, "Target class must not be null");

        long now = System.nanoTime();
        CacheEntry entry = store.get(key);
        if (entry == null) {
            return Optional.empty();
        }

        if (entry.isExpired(now)) {
            store.remove(key, entry);
            return Optional.empty();
        }

        // Update last access time
        store.put(key, entry.withAccess(now));

        if (targetClass.isInstance(entry.value())) {
            return Optional.of((T) entry.value());
        }
        return Optional.empty();
    }

    @Override
    public void put(String key, Object value, Duration ttl) {
        Objects.requireNonNull(key, "Cache key must not be null");
        Objects.requireNonNull(value, "Cached value must not be null");

        if (store.size() >= maxCapacity) {
            evictStaleOrLru();
        }

        long now = System.nanoTime();
        long expireAt = (ttl != null && !ttl.isZero() && !ttl.isNegative()) ? now + ttl.toNanos() : 0L;
        store.put(key, new CacheEntry(value, expireAt, now));
    }

    @Override
    public void evict(String key) {
        if (key != null) {
            store.remove(key);
        }
    }

    @Override
    public void clear() {
        store.clear();
    }

    public int size() {
        cleanUpExpired();
        return store.size();
    }

    public void cleanUpExpired() {
        long now = System.nanoTime();
        store.entrySet().removeIf(e -> e.getValue().isExpired(now));
    }

    private void evictStaleOrLru() {
        cleanUpExpired();
        if (store.size() >= maxCapacity) {
            // Remove least recently used
            store.entrySet().stream()
                    .min(Comparator.comparingLong(e -> e.getValue().accessNanos()))
                    .ifPresent(oldest -> store.remove(oldest.getKey()));
        }
    }
}
