package com.ecommerce.platform.data.cache;

/**
 * Strategy dictating how cache infrastructure failures (e.g. timeout, connection failure)
 * should affect data access operations.
 */
public enum FailMode {
    /**
     * If cache access fails, bypass the cache, log the incident, and continue with database execution.
     * Prioritizes availability over strict cache consistency.
     */
    FAIL_OPEN,

    /**
     * If cache access fails, abort the operation immediately by throwing DataAccessCacheException.
     * Prioritizes strict consistency and circuit breaking over availability.
     */
    FAIL_CLOSED
}
