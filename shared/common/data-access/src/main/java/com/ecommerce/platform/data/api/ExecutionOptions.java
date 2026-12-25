package com.ecommerce.platform.data.api;

import java.time.Duration;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;

/**
 * Execution options for data-access operations.
 * Allows configuring per-operation timeout, read-only mode, write-retry override,
 * caching directives, and arbitrary contextual attributes.
 */
public final class ExecutionOptions {

    public static final ExecutionOptions DEFAULT = ExecutionOptions.builder().build();

    private final Duration timeout;
    private final boolean readOnly;
    private final boolean allowWriteRetry;
    private final String cacheKey;
    private final Duration cacheTtl;
    private final boolean bypassCache;
    private final Map<String, Object> attributes;

    private ExecutionOptions(Builder builder) {
        this.timeout = builder.timeout;
        this.readOnly = builder.readOnly;
        this.allowWriteRetry = builder.allowWriteRetry;
        this.cacheKey = builder.cacheKey;
        this.cacheTtl = builder.cacheTtl;
        this.bypassCache = builder.bypassCache;
        this.attributes = Collections.unmodifiableMap(new HashMap<>(builder.attributes));
    }

    public Optional<Duration> getTimeout() {
        return Optional.ofNullable(timeout);
    }

    public boolean isReadOnly() {
        return readOnly;
    }

    public boolean isAllowWriteRetry() {
        return allowWriteRetry;
    }

    public Optional<String> getCacheKey() {
        return Optional.ofNullable(cacheKey);
    }

    public Optional<Duration> getCacheTtl() {
        return Optional.ofNullable(cacheTtl);
    }

    public boolean isBypassCache() {
        return bypassCache;
    }

    public Map<String, Object> getAttributes() {
        return attributes;
    }

    @SuppressWarnings("unchecked")
    public <V> Optional<V> getAttribute(String key, Class<V> type) {
        Object val = attributes.get(key);
        if (val != null && type.isInstance(val)) {
            return Optional.of((V) val);
        }
        return Optional.empty();
    }

    public static Builder builder() {
        return new Builder();
    }

    public static final class Builder {
        private Duration timeout;
        private boolean readOnly = false;
        private boolean allowWriteRetry = false;
        private String cacheKey;
        private Duration cacheTtl;
        private boolean bypassCache = false;
        private final Map<String, Object> attributes = new HashMap<>();

        public Builder timeout(Duration timeout) {
            this.timeout = timeout;
            return this;
        }

        public Builder readOnly(boolean readOnly) {
            this.readOnly = readOnly;
            return this;
        }

        public Builder allowWriteRetry(boolean allowWriteRetry) {
            this.allowWriteRetry = allowWriteRetry;
            return this;
        }

        public Builder cacheKey(String cacheKey) {
            this.cacheKey = cacheKey;
            return this;
        }

        public Builder cacheTtl(Duration cacheTtl) {
            this.cacheTtl = cacheTtl;
            return this;
        }

        public Builder bypassCache(boolean bypassCache) {
            this.bypassCache = bypassCache;
            return this;
        }

        public Builder attribute(String key, Object value) {
            Objects.requireNonNull(key, "Attribute key must not be null");
            this.attributes.put(key, value);
            return this;
        }

        public Builder attributes(Map<String, Object> attributes) {
            if (attributes != null) {
                this.attributes.putAll(attributes);
            }
            return this;
        }

        public ExecutionOptions build() {
            return new ExecutionOptions(this);
        }
    }
}
