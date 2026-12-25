package com.ecommerce.platform.data.filter;

import com.ecommerce.platform.data.exception.DataAccessFilterException;

import java.util.Collections;
import java.util.HashMap;
import java.util.Map;
import java.util.Objects;
import java.util.regex.Pattern;

/**
 * Whitelist registry mapping external requested field names to safe internal database column expressions.
 * Provides strict SQL injection defense by forbidding unknown or malformed field names.
 */
public final class FieldWhitelist {

    private static final Pattern SAFE_COLUMN_PATTERN = Pattern.compile("^[a-zA-Z_][a-zA-Z0-9_]*(\\.[a-zA-Z_][a-zA-Z0-9_]*)?$");

    private final Map<String, String> fieldToColumnMap;

    private FieldWhitelist(Map<String, String> mappings) {
        this.fieldToColumnMap = Collections.unmodifiableMap(new HashMap<>(mappings));
    }

    public static Builder builder() {
        return new Builder();
    }

    public static FieldWhitelist of(String... fields) {
        Builder b = builder();
        if (fields != null) {
            for (String f : fields) {
                b.allow(f);
            }
        }
        return b.build();
    }

    public String resolveColumn(String field) {
        if (field == null || field.isBlank()) {
            throw new DataAccessFilterException("Filter field name must not be blank");
        }
        String column = fieldToColumnMap.get(field.toLowerCase().trim());
        if (column == null) {
            throw new DataAccessFilterException("Unknown or unpermitted filter field: '" + field +
                    "'. Permitted fields: " + fieldToColumnMap.keySet());
        }
        return column;
    }

    public boolean isAllowed(String field) {
        if (field == null) return false;
        return fieldToColumnMap.containsKey(field.toLowerCase().trim());
    }

    public static final class Builder {
        private final Map<String, String> mappings = new HashMap<>();

        public Builder allow(String field) {
            return allow(field, field);
        }

        public Builder allow(String field, String sqlColumnExpression) {
            Objects.requireNonNull(field, "Field name must not be null");
            Objects.requireNonNull(sqlColumnExpression, "Column expression must not be null");
            if (!SAFE_COLUMN_PATTERN.matcher(sqlColumnExpression).matches()) {
                throw new DataAccessFilterException("Invalid SQL column expression in whitelist: " + sqlColumnExpression);
            }
            this.mappings.put(field.toLowerCase().trim(), sqlColumnExpression);
            return this;
        }

        public FieldWhitelist build() {
            return new FieldWhitelist(mappings);
        }
    }
}
