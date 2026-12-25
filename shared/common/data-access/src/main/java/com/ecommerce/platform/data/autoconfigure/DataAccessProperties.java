package com.ecommerce.platform.data.autoconfigure;

import com.ecommerce.platform.data.cache.FailMode;
import org.springframework.boot.context.properties.ConfigurationProperties;

import java.time.Duration;

/**
 * Configuration properties for the data-access capability library.
 * Binds to {@code data-access.*} in application configuration.
 */
@ConfigurationProperties(prefix = "data-access")
public class DataAccessProperties {

    private Retry retry = new Retry();
    private Pagination pagination = new Pagination();
    private Cache cache = new Cache();
    private Dialect dialect = new Dialect();
    private Logging logging = new Logging();
    private Timeout timeout = new Timeout();

    public Retry getRetry() {
        return retry;
    }

    public void setRetry(Retry retry) {
        this.retry = retry;
    }

    public Pagination getPagination() {
        return pagination;
    }

    public void setPagination(Pagination pagination) {
        this.pagination = pagination;
    }

    public Cache getCache() {
        return cache;
    }

    public void setCache(Cache cache) {
        this.cache = cache;
    }

    public Dialect getDialect() {
        return dialect;
    }

    public void setDialect(Dialect dialect) {
        this.dialect = dialect;
    }

    public Logging getLogging() {
        return logging;
    }

    public void setLogging(Logging logging) {
        this.logging = logging;
    }

    public Timeout getTimeout() {
        return timeout;
    }

    public void setTimeout(Timeout timeout) {
        this.timeout = timeout;
    }

    public static class Retry {
        private boolean enabled = true;
        private int maxAttempts = 3;
        private String backoffType = "exponential";
        private Duration initialDelay = Duration.ofMillis(100);
        private Duration maxDelay = Duration.ofSeconds(2);
        private double multiplier = 2.0;

        public boolean isEnabled() { return enabled; }
        public void setEnabled(boolean enabled) { this.enabled = enabled; }
        public int getMaxAttempts() { return maxAttempts; }
        public void setMaxAttempts(int maxAttempts) { this.maxAttempts = maxAttempts; }
        public String getBackoffType() { return backoffType; }
        public void setBackoffType(String backoffType) { this.backoffType = backoffType; }
        public Duration getInitialDelay() { return initialDelay; }
        public void setInitialDelay(Duration initialDelay) { this.initialDelay = initialDelay; }
        public Duration getMaxDelay() { return maxDelay; }
        public void setMaxDelay(Duration maxDelay) { this.maxDelay = maxDelay; }
        public double getMultiplier() { return multiplier; }
        public void setMultiplier(double multiplier) { this.multiplier = multiplier; }
    }

    public static class Pagination {
        private int defaultPageSize = 20;
        private int maxPageSize = 100;

        public int getDefaultPageSize() { return defaultPageSize; }
        public void setDefaultPageSize(int defaultPageSize) { this.defaultPageSize = defaultPageSize; }
        public int getMaxPageSize() { return maxPageSize; }
        public void setMaxPageSize(int maxPageSize) { this.maxPageSize = maxPageSize; }
    }

    public static class Cache {
        private boolean enabled = true;
        private String provider = "local";
        private Duration defaultTtl = Duration.ofMinutes(15);
        private FailMode failMode = FailMode.FAIL_OPEN;
        private int maxSize = 5000;

        public boolean isEnabled() { return enabled; }
        public void setEnabled(boolean enabled) { this.enabled = enabled; }
        public String getProvider() { return provider; }
        public void setProvider(String provider) { this.provider = provider; }
        public Duration getDefaultTtl() { return defaultTtl; }
        public void setDefaultTtl(Duration defaultTtl) { this.defaultTtl = defaultTtl; }
        public FailMode getFailMode() { return failMode; }
        public void setFailMode(FailMode failMode) { this.failMode = failMode; }
        public int getMaxSize() { return maxSize; }
        public void setMaxSize(int maxSize) { this.maxSize = maxSize; }
    }

    public static class Dialect {
        private String databaseType;

        public String getDatabaseType() { return databaseType; }
        public void setDatabaseType(String databaseType) { this.databaseType = databaseType; }
    }

    public static class Logging {
        private boolean enabled = true;
        private boolean logSql = false;

        public boolean isEnabled() { return enabled; }
        public void setEnabled(boolean enabled) { this.enabled = enabled; }
        public boolean isLogSql() { return logSql; }
        public void setLogSql(boolean logSql) { this.logSql = logSql; }
    }

    public static class Timeout {
        private Duration defaultQueryTimeout;
        private Duration defaultUpdateTimeout;

        public Duration getDefaultQueryTimeout() { return defaultQueryTimeout; }
        public void setDefaultQueryTimeout(Duration defaultQueryTimeout) { this.defaultQueryTimeout = defaultQueryTimeout; }
        public Duration getDefaultUpdateTimeout() { return defaultUpdateTimeout; }
        public void setDefaultUpdateTimeout(Duration defaultUpdateTimeout) { this.defaultUpdateTimeout = defaultUpdateTimeout; }
    }
}
