package com.ecommerce.platform.data.filter;

import java.util.Collection;
import java.util.Objects;

/**
 * Single filter criterion comparing a field against values using an operator.
 */
public record FilterCriteria(
        String field,
        FilterOperator operator,
        Object value,
        Object secondValue
) {
    public FilterCriteria {
        Objects.requireNonNull(field, "Filter field must not be null");
        Objects.requireNonNull(operator, "Filter operator must not be null");
    }

    public static FilterCriteria of(String field, FilterOperator operator, Object value) {
        return new FilterCriteria(field, operator, value, null);
    }

    public static FilterCriteria eq(String field, Object value) {
        return new FilterCriteria(field, FilterOperator.EQ, value, null);
    }

    public static FilterCriteria ne(String field, Object value) {
        return new FilterCriteria(field, FilterOperator.NE, value, null);
    }

    public static FilterCriteria gt(String field, Object value) {
        return new FilterCriteria(field, FilterOperator.GT, value, null);
    }

    public static FilterCriteria gte(String field, Object value) {
        return new FilterCriteria(field, FilterOperator.GTE, value, null);
    }

    public static FilterCriteria lt(String field, Object value) {
        return new FilterCriteria(field, FilterOperator.LT, value, null);
    }

    public static FilterCriteria lte(String field, Object value) {
        return new FilterCriteria(field, FilterOperator.LTE, value, null);
    }

    public static FilterCriteria like(String field, String pattern) {
        return new FilterCriteria(field, FilterOperator.LIKE, pattern, null);
    }

    public static FilterCriteria likeIgnoreCase(String field, String pattern) {
        return new FilterCriteria(field, FilterOperator.LIKE_IGNORE_CASE, pattern, null);
    }

    public static FilterCriteria in(String field, Collection<?> values) {
        return new FilterCriteria(field, FilterOperator.IN, values, null);
    }

    public static FilterCriteria notIn(String field, Collection<?> values) {
        return new FilterCriteria(field, FilterOperator.NOT_IN, values, null);
    }

    public static FilterCriteria isNull(String field) {
        return new FilterCriteria(field, FilterOperator.IS_NULL, null, null);
    }

    public static FilterCriteria isNotNull(String field) {
        return new FilterCriteria(field, FilterOperator.IS_NOT_NULL, null, null);
    }

    public static FilterCriteria between(String field, Object lower, Object upper) {
        return new FilterCriteria(field, FilterOperator.BETWEEN, lower, upper);
    }
}
