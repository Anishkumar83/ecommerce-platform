package com.ecommerce.platform.data.cache;

import java.time.Duration;
import java.util.Optional;

/**
 * Pluggable cache provider abstraction.
 * Allows local in-memory caching or external distributed backends (e.g. Redis)
 * without coupling the platform data access layer.
 */
public interface CacheProvider {

    /**
     * Retrieves an entry from cache.
     *
     * @param key         Cache key
     * @param targetClass Expected value type
     * @return Optional containing cached value if present and unexpired
     */
    <T> Optional<T> get(String key, Class<T> targetClass);

    /**
     * Stores an entry in cache with a time-to-live expiration.
     *
     * @param key   Cache key
     * @param value Value to cache
     * @param ttl   Time-to-live duration
     */
    void put(String key, Object value, Duration ttl);

    /**
     * Evicts a single entry from cache.
     *
     * @param key Cache key
     */
    void evict(String key);

    /**
     * Clears all entries from cache.
     */
    void clear();

    /**
     * Returns the name of the cache provider implementation.
     */
    default String getName() {
        return getClass().getSimpleName();
    }
}
