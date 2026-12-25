package com.ecommerce.platform.data.exception;

import java.util.Objects;
import java.util.regex.Pattern;

/**
 * Root unchecked exception for all failures originating from the data-access library.
 * Preserves root cause and safe contextual metadata while strictly sanitizing sensitive information.
 */
public class PlatformDataAccessException extends DataAccessException {

    private static final Pattern SENSITIVE_PATTERN = Pattern.compile("(?i)(password|secret|key|token|credential)(\\s*=\\s*|\\s+)(['\"][^'\"]*['\"]|[^\\s,;]+)");

    private final String operation;
    private final String sql;

    public PlatformDataAccessException(String message) {
        super(sanitize(message));
        this.operation = "UNKNOWN";
        this.sql = null;
    }

    public PlatformDataAccessException(String message, Throwable cause) {
        super(sanitize(message), cause);
        this.operation = "UNKNOWN";
        this.sql = null;
    }

    public PlatformDataAccessException(String operation, String sql, String message, Throwable cause) {
        super(formatMessage(operation, sql, message), cause);
        this.operation = operation != null ? operation : "UNKNOWN";
        this.sql = sanitize(sql);
    }

    public String getOperation() {
        return operation;
    }

    public String getSql() {
        return sql;
    }

    private static String formatMessage(String operation, String sql, String message) {
        StringBuilder sb = new StringBuilder();
        if (operation != null && !operation.isBlank()) {
            sb.append("[").append(operation).append("] ");
        }
        sb.append(sanitize(message));
        return sb.toString();
    }

    public static String sanitize(String input) {
        if (input == null) {
            return null;
        }
        return SENSITIVE_PATTERN.matcher(input).replaceAll("$1$2*****");
    }
}
