package com.ecommerce.platform.data.cache;

import com.ecommerce.platform.data.api.ExecutionOptions;
import com.ecommerce.platform.data.exception.DataAccessCacheException;
import lombok.Getter;
import lombok.extern.slf4j.Slf4j;

import java.time.Duration;
import java.util.Objects;
import java.util.Optional;
import java.util.function.Supplier;

/**
 * Coordinates caching interactions, enforcing fail-open / fail-closed resiliency,
 * TTL management, cache bypass, structured production logging, and write invalidation.
 */
@Slf4j
@Getter
public class CacheCoordinator {

    private final CacheProvider cacheProvider;
    private final CachePolicy policy;

    public CacheCoordinator(CacheProvider cacheProvider, CachePolicy policy) {
        this.cacheProvider = cacheProvider != null ? cacheProvider : new LocalCacheProvider();
        this.policy = policy != null ? policy : CachePolicy.DEFAULT;
    }

    public <T> T getOrCompute(String key, Class<T> type, ExecutionOptions options, Supplier<T> dbLoader) {
        Objects.requireNonNull(type, "Target type must not be null");
        Objects.requireNonNull(dbLoader, "Database loader must not be null");

        ExecutionOptions effectiveOptions = options != null ? options : ExecutionOptions.DEFAULT;

        if (!policy.enabled() || key == null || key.isBlank() || effectiveOptions.isBypassCache()) {
            return dbLoader.get();
        }

        // 1. Try cache read
        try {
            Optional<T> cached = cacheProvider.get(key, type);
            if (cached.isPresent()) {
                log.debug("Cache hit for key={}", key);
                return cached.get();
            }
            log.debug("Cache miss for key={}", key);
        } catch (Throwable t) {
            handleCacheFailure("Failed to read from cache key: " + key, t);
        }

        // 2. Cache miss -> load from database
        T loadedValue = dbLoader.get();

        // 3. Put to cache if value is non-null
        if (loadedValue != null) {
            Duration ttl = effectiveOptions.getCacheTtl().orElse(policy.defaultTtl());
            try {
                cacheProvider.put(key, loadedValue, ttl);
            } catch (Throwable t) {
                handleCacheFailure("Failed to put value to cache key: " + key, t);
            }
        }

        return loadedValue;
    }

    public void invalidateOnMutation(String key, Runnable mutation) {
        Objects.requireNonNull(mutation, "Mutation must not be null");
        mutation.run();
        evict(key);
    }

    public void evict(String key) {
        if (!policy.enabled() || key == null || key.isBlank()) {
            return;
        }
        try {
            cacheProvider.evict(key);
            log.debug("Evicted cache key={}", key);
        } catch (Throwable t) {
            handleCacheFailure("Failed to evict cache key: " + key, t);
        }
    }

    public void clear() {
        if (!policy.enabled()) {
            return;
        }
        try {
            cacheProvider.clear();
            log.info("Cleared cache provider");
        } catch (Throwable t) {
            handleCacheFailure("Failed to clear cache", t);
        }
    }

    private void handleCacheFailure(String message, Throwable cause) {
        if (policy.failMode() == FailMode.FAIL_CLOSED) {
            throw new DataAccessCacheException(message, cause);
        } else {
            log.warn("{}. Continuing with database operation (FAIL_OPEN mode): {}", message, cause.getMessage());
        }
    }
}
