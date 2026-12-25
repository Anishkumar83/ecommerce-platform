package com.ecommerce.platform.data.pagination;

import java.io.Serializable;

/**
 * Typed sorting request DTO.
 *
 * @param property     Column or property name to sort by
 * @param direction    Sorting direction (ASC / DESC)
 * @param nullHandling Null values ordering strategy
 */
public record SortRequest(
        String property,
        SortOrder.Direction direction,
        SortOrder.NullHandling nullHandling
) implements Serializable {

    public static SortRequest asc(String property) {
        return new SortRequest(property, SortOrder.Direction.ASC, SortOrder.NullHandling.NATIVE);
    }

    public static SortRequest desc(String property) {
        return new SortRequest(property, SortOrder.Direction.DESC, SortOrder.NullHandling.NATIVE);
    }

    public static SortRequest of(String property, SortOrder.Direction direction) {
        return new SortRequest(property, direction, SortOrder.NullHandling.NATIVE);
    }

    public SortOrder toSortOrder() {
        return SortOrder.of(property, direction, nullHandling);
    }
}
