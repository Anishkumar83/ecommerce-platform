package com.ecommerce.platform.data.exception;

/**
 * Thrown when a cache provider error occurs under FAIL_CLOSED resilience mode.
 */
public class CacheException extends DataAccessCacheException {

    public CacheException(String message, Throwable cause) {
        super(message, cause);
    }
}
