package com.ecommerce.platform.data.pagination;

import java.util.Objects;

/**
 * Immutable sorting directive for pagination.
 */
public record SortOrder(String property, Direction direction, NullHandling nullHandling) {

    public enum Direction {
        ASC, DESC;

        public boolean isAscending() {
            return this == ASC;
        }

        public boolean isDescending() {
            return this == DESC;
        }
    }

    public enum NullHandling {
        NATIVE,
        NULLS_FIRST,
        NULLS_LAST
    }

    public SortOrder {
        Objects.requireNonNull(property, "Property name must not be null");
        Objects.requireNonNull(direction, "Direction must not be null");
        Objects.requireNonNull(nullHandling, "NullHandling must not be null");
    }

    public static SortOrder asc(String property) {
        return new SortOrder(property, Direction.ASC, NullHandling.NATIVE);
    }

    public static SortOrder desc(String property) {
        return new SortOrder(property, Direction.DESC, NullHandling.NATIVE);
    }

    public static SortOrder of(String property, Direction direction) {
        return new SortOrder(property, direction, NullHandling.NATIVE);
    }

    public static SortOrder of(String property, Direction direction, NullHandling nullHandling) {
        return new SortOrder(property, direction, nullHandling);
    }
}
