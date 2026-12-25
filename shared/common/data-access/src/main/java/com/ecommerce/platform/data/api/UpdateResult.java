package com.ecommerce.platform.data.api;

import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * Result of an update, insert, or delete operation.
 */
public final class UpdateResult {

    private final int affectedRows;
    private final List<Map<String, Object>> generatedKeys;

    public UpdateResult(int affectedRows, List<Map<String, Object>> generatedKeys) {
        this.affectedRows = affectedRows;
        this.generatedKeys = generatedKeys != null ? Collections.unmodifiableList(generatedKeys) : Collections.emptyList();
    }

    public static UpdateResult of(int affectedRows) {
        return new UpdateResult(affectedRows, Collections.emptyList());
    }

    public static UpdateResult of(int affectedRows, List<Map<String, Object>> generatedKeys) {
        return new UpdateResult(affectedRows, generatedKeys);
    }

    public int getAffectedRows() {
        return affectedRows;
    }

    public List<Map<String, Object>> getGeneratedKeys() {
        return generatedKeys;
    }

    public Optional<Object> getFirstGeneratedKey() {
        if (generatedKeys.isEmpty() || generatedKeys.get(0).isEmpty()) {
            return Optional.empty();
        }
        return Optional.ofNullable(generatedKeys.get(0).values().iterator().next());
    }

    public Optional<Object> getGeneratedKey() {
        return getFirstGeneratedKey();
    }

    @SuppressWarnings("unchecked")
    public <K> Optional<K> getGeneratedKey(String column, Class<K> type) {
        if (generatedKeys.isEmpty()) {
            return Optional.empty();
        }
        for (Map<String, Object> keyMap : generatedKeys) {
            for (Map.Entry<String, Object> entry : keyMap.entrySet()) {
                if (entry.getKey().equalsIgnoreCase(column) && entry.getValue() != null) {
                    if (type.isInstance(entry.getValue())) {
                        return Optional.of((K) entry.getValue());
                    } else if (Number.class.isAssignableFrom(type) && entry.getValue() instanceof Number num) {
                        return Optional.of(convertNumber(num, type));
                    }
                }
            }
        }
        return Optional.empty();
    }

    @SuppressWarnings("unchecked")
    private <K> K convertNumber(Number num, Class<K> type) {
        if (type == Long.class) {
            return (K) Long.valueOf(num.longValue());
        } else if (type == Integer.class) {
            return (K) Integer.valueOf(num.intValue());
        } else if (type == Short.class) {
            return (K) Short.valueOf(num.shortValue());
        } else if (type == Double.class) {
            return (K) Double.valueOf(num.doubleValue());
        }
        return (K) num;
    }
}
