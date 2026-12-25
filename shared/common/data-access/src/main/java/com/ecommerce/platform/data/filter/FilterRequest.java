package com.ecommerce.platform.data.filter;

import java.io.Serializable;
import java.util.Objects;

/**
 * Strongly typed DTO representing a dynamic filtering condition request.
 *
 * @param field    Target column or entity property name
 * @param operator Relational filter operator (EQ, GT, LIKE, IN, etc.)
 * @param value    Predicate target value or collection of values
 */
public record FilterRequest(
        String field,
        FilterOperator operator,
        Object value
) implements Serializable {

    public FilterRequest {
        Objects.requireNonNull(field, "Field name must not be null");
        Objects.requireNonNull(operator, "FilterOperator must not be null");
    }

    public static FilterRequest of(String field, FilterOperator operator, Object value) {
        return new FilterRequest(field, operator, value);
    }

    public static FilterRequest eq(String field, Object value) {
        return new FilterRequest(field, FilterOperator.EQ, value);
    }

    public FilterCriteria toCriteria() {
        return FilterCriteria.of(field, operator, value);
    }
}
