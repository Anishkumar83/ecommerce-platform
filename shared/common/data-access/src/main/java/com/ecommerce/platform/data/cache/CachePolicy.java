package com.ecommerce.platform.data.cache;

import java.time.Duration;
import java.util.Objects;

/**
 * Configuration options for caching behaviors.
 */
public record CachePolicy(
        boolean enabled,
        Duration defaultTtl,
        FailMode failMode
) {
    public static final Duration DEFAULT_TTL = Duration.ofMinutes(15);
    public static final CachePolicy DEFAULT = new CachePolicy(true, DEFAULT_TTL, FailMode.FAIL_OPEN);
    public static final CachePolicy DISABLED = new CachePolicy(false, Duration.ZERO, FailMode.FAIL_OPEN);

    public CachePolicy {
        Objects.requireNonNull(defaultTtl, "Default TTL must not be null");
        Objects.requireNonNull(failMode, "FailMode must not be null");
    }

    public static Builder builder() {
        return new Builder();
    }

    public static final class Builder {
        private boolean enabled = true;
        private Duration defaultTtl = DEFAULT_TTL;
        private FailMode failMode = FailMode.FAIL_OPEN;

        public Builder enabled(boolean enabled) {
            this.enabled = enabled;
            return this;
        }

        public Builder defaultTtl(Duration defaultTtl) {
            this.defaultTtl = defaultTtl;
            return this;
        }

        public Builder failMode(FailMode failMode) {
            this.failMode = failMode;
            return this;
        }

        public CachePolicy build() {
            return new CachePolicy(enabled, defaultTtl, failMode);
        }
    }
}
