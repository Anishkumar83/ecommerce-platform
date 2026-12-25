package com.ecommerce.platform.data.cache;

import com.ecommerce.platform.data.api.ExecutionOptions;
import com.ecommerce.platform.data.exception.DataAccessCacheException;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.*;

class CacheCoordinatorTest {

    @Test
    @DisplayName("Cache miss loads from database and subsequent read is a cache hit")
    void testCacheMissAndHit() {
        LocalCacheProvider provider = new LocalCacheProvider();
        CacheCoordinator coordinator = new CacheCoordinator(provider, CachePolicy.DEFAULT);

        AtomicInteger dbHits = new AtomicInteger(0);

        String result1 = coordinator.getOrCompute("user:100", String.class, ExecutionOptions.DEFAULT, () -> {
            dbHits.incrementAndGet();
            return "User-Alice";
        });
        assertEquals("User-Alice", result1);
        assertEquals(1, dbHits.get());

        // Cache hit
        String result2 = coordinator.getOrCompute("user:100", String.class, ExecutionOptions.DEFAULT, () -> {
            dbHits.incrementAndGet();
            return "User-Alice-ShouldNotBeCalled";
        });
        assertEquals("User-Alice", result2);
        assertEquals(1, dbHits.get()); // DB not called again
    }

    @Test
    @DisplayName("Eviction removes entry and causes subsequent call to query database")
    void testEviction() {
        LocalCacheProvider provider = new LocalCacheProvider();
        CacheCoordinator coordinator = new CacheCoordinator(provider, CachePolicy.DEFAULT);

        AtomicInteger dbHits = new AtomicInteger(0);
        coordinator.getOrCompute("product:5", String.class, ExecutionOptions.DEFAULT, () -> {
            dbHits.incrementAndGet();
            return "Product-5-v1";
        });
        assertEquals(1, dbHits.get());

        // Invalidate write
        coordinator.evict("product:5");

        // Next read must hit DB
        coordinator.getOrCompute("product:5", String.class, ExecutionOptions.DEFAULT, () -> {
            dbHits.incrementAndGet();
            return "Product-5-v2";
        });
        assertEquals(2, dbHits.get());
    }

    @Test
    @DisplayName("Bypass cache forces database execution even when cached")
    void testBypassCache() {
        LocalCacheProvider provider = new LocalCacheProvider();
        CacheCoordinator coordinator = new CacheCoordinator(provider, CachePolicy.DEFAULT);

        coordinator.getOrCompute("key", String.class, ExecutionOptions.DEFAULT, () -> "Original");

        ExecutionOptions bypass = ExecutionOptions.builder().bypassCache(true).build();
        AtomicInteger dbHits = new AtomicInteger(0);

        String result = coordinator.getOrCompute("key", String.class, bypass, () -> {
            dbHits.incrementAndGet();
            return "FreshFromDB";
        });

        assertEquals("FreshFromDB", result);
        assertEquals(1, dbHits.get());
    }

    @Test
    @DisplayName("FAIL_OPEN continues with database when cache provider throws")
    void testFailOpenResilience() {
        CacheProvider failingProvider = new CacheProvider() {
            @Override
            public <T> Optional<T> get(String key, Class<T> targetClass) {
                throw new RuntimeException("Redis connection refused");
            }
            @Override public void put(String key, Object value, Duration ttl) {
                throw new RuntimeException("Redis timeout");
            }
            @Override public void evict(String key) {}
            @Override public void clear() {}
        };

        CachePolicy failOpenPolicy = CachePolicy.builder().failMode(FailMode.FAIL_OPEN).build();
        CacheCoordinator coordinator = new CacheCoordinator(failingProvider, failOpenPolicy);

        String result = coordinator.getOrCompute("key", String.class, ExecutionOptions.DEFAULT, () -> "FromDatabaseSuccess");
        assertEquals("FromDatabaseSuccess", result);
    }

    @Test
    @DisplayName("FAIL_CLOSED aborts operation with DataAccessCacheException when cache provider throws")
    void testFailClosedResilience() {
        CacheProvider failingProvider = new CacheProvider() {
            @Override
            public <T> Optional<T> get(String key, Class<T> targetClass) {
                throw new RuntimeException("Redis cluster down");
            }
            @Override public void put(String key, Object value, Duration ttl) {}
            @Override public void evict(String key) {}
            @Override public void clear() {}
        };

        CachePolicy failClosedPolicy = CachePolicy.builder().failMode(FailMode.FAIL_CLOSED).build();
        CacheCoordinator coordinator = new CacheCoordinator(failingProvider, failClosedPolicy);

        assertThrows(DataAccessCacheException.class, () ->
                coordinator.getOrCompute("key", String.class, ExecutionOptions.DEFAULT, () -> "ShouldNotReachHere"));
    }

    @Test
    @DisplayName("LocalCacheProvider enforces TTL expiration")
    void testLocalCacheTtl() throws InterruptedException {
        LocalCacheProvider provider = new LocalCacheProvider();
        provider.put("tempKey", "TempValue", Duration.ofMillis(30));

        assertTrue(provider.get("tempKey", String.class).isPresent());
        Thread.sleep(50);
        assertTrue(provider.get("tempKey", String.class).isEmpty());
    }
}
