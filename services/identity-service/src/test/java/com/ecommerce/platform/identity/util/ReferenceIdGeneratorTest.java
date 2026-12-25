package com.ecommerce.platform.identity.util;

import com.ecommerce.platform.identity.constants.ReferenceIdPrefix;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.Collections;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

import static org.junit.jupiter.api.Assertions.*;

@DisplayName("ReferenceIdGenerator Tests")
class ReferenceIdGeneratorTest {

    @Test
    @DisplayName("Should generate valid reference ID with correct prefix and format")
    void testGenerateValidFormat() {
        String id = ReferenceIdGenerator.generate(ReferenceIdPrefix.USER);
        assertNotNull(id);
        assertTrue(id.startsWith(ReferenceIdPrefix.USER));
        // USR (3) + timestamp (14) + 8 hex chars = 25 chars
        assertEquals(25, id.length());
    }

    @Test
    @DisplayName("Should reject null prefix")
    void testRejectNullPrefix() {
        assertThrows(NullPointerException.class, () -> ReferenceIdGenerator.generate(null));
    }

    @Test
    @DisplayName("Should generate unique IDs concurrently without collisions")
    void testConcurrentUniqueness() throws InterruptedException {
        int threadCount = 10;
        int idsPerThread = 100;
        int totalIds = threadCount * idsPerThread;

        Set<String> generatedIds = Collections.newSetFromMap(new ConcurrentHashMap<>());
        ExecutorService executor = Executors.newFixedThreadPool(threadCount);
        CountDownLatch latch = new CountDownLatch(threadCount);

        for (int i = 0; i < threadCount; i++) {
            executor.submit(() -> {
                try {
                    for (int j = 0; j < idsPerThread; j++) {
                        generatedIds.add(ReferenceIdGenerator.generate(ReferenceIdPrefix.ROLE));
                    }
                } finally {
                    latch.countDown();
                }
            });
        }

        latch.await();
        executor.shutdown();

        assertEquals(totalIds, generatedIds.size(), "All generated IDs must be unique");
    }
}
