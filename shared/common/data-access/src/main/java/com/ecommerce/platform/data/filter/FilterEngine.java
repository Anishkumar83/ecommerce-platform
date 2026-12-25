package com.ecommerce.platform.data.filter;

import com.ecommerce.platform.data.exception.DataAccessFilterException;

import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Platform filter engine that transforms abstract filter trees into safe parameterized SQL expressions.
 * Guarantees complete SQL injection immunity through parameter binding and whitelist verification.
 */
public class FilterEngine {

    public FilterResult build(FilterGroup rootGroup, FieldWhitelist whitelist) {
        Objects.requireNonNull(whitelist, "FieldWhitelist must not be null");
        if (rootGroup == null || rootGroup.isEmpty()) {
            return FilterResult.empty();
        }

        Map<String, Object> parameters = new HashMap<>();
        AtomicInteger counter = new AtomicInteger(0);

        String sql = compileGroup(rootGroup, whitelist, parameters, counter);
        return new FilterResult(sql, parameters);
    }

    private String compileGroup(FilterGroup group, FieldWhitelist whitelist, Map<String, Object> parameters, AtomicInteger counter) {
        List<String> clauses = new ArrayList<>();

        // 1. Process criteria
        for (FilterCriteria criteria : group.getCriteria()) {
            String clause = compileCriteria(criteria, whitelist, parameters, counter);
            if (clause != null && !clause.isBlank()) {
                clauses.add(clause);
            }
        }

        // 2. Process nested sub-groups
        for (FilterGroup subGroup : group.getGroups()) {
            if (!subGroup.isEmpty()) {
                String subSql = compileGroup(subGroup, whitelist, parameters, counter);
                if (!subSql.isBlank()) {
                    clauses.add("(" + subSql + ")");
                }
            }
        }

        if (clauses.isEmpty()) {
            return "";
        }

        return String.join(group.getOperator().getSqlToken(), clauses);
    }

    private String compileCriteria(FilterCriteria criteria, FieldWhitelist whitelist, Map<String, Object> parameters, AtomicInteger counter) {
        String column = whitelist.resolveColumn(criteria.field());
        FilterOperator op = criteria.operator();

        switch (op) {
            case IS_NULL:
                return column + " IS NULL";

            case IS_NOT_NULL:
                return column + " IS NOT NULL";

            case BETWEEN:
                if (criteria.value() == null || criteria.secondValue() == null) {
                    throw new DataAccessFilterException("BETWEEN operator requires two non-null values for field: " + criteria.field());
                }
                String p1 = "flt_" + counter.getAndIncrement();
                String p2 = "flt_" + counter.getAndIncrement();
                parameters.put(p1, criteria.value());
                parameters.put(p2, criteria.secondValue());
                return column + " BETWEEN :" + p1 + " AND :" + p2;

            case IN:
                return compileInClause(column, criteria.value(), false, parameters, counter);

            case NOT_IN:
                return compileInClause(column, criteria.value(), true, parameters, counter);

            case EQ:
            case NE:
            case GT:
            case GTE:
            case LT:
            case LTE:
            case LIKE:
            case LIKE_IGNORE_CASE:
                if (criteria.value() == null) {
                    // Null value with EQ/NE
                    if (op == FilterOperator.EQ) {
                        return column + " IS NULL";
                    } else if (op == FilterOperator.NE) {
                        return column + " IS NOT NULL";
                    }
                    throw new DataAccessFilterException("Operator " + op + " cannot be applied to null value on field: " + criteria.field());
                }
                String paramName = "flt_" + counter.getAndIncrement();
                parameters.put(paramName, criteria.value());
                if (op == FilterOperator.LIKE_IGNORE_CASE) {
                    return "LOWER(" + column + ") LIKE LOWER(:" + paramName + ")";
                }
                return column + " " + op.getSqlToken() + " :" + paramName;

            default:
                throw new DataAccessFilterException("Unsupported filter operator: " + op);
        }
    }

    private String compileInClause(String column, Object val, boolean isNotIn, Map<String, Object> parameters, AtomicInteger counter) {
        if (val == null) {
            return isNotIn ? "1 = 1" : "1 = 0";
        }

        Collection<?> collection;
        if (val instanceof Collection<?> col) {
            collection = col;
        } else if (val.getClass().isArray()) {
            collection = List.of((Object[]) val);
        } else {
            collection = List.of(val);
        }

        if (collection.isEmpty()) {
            return isNotIn ? "1 = 1" : "1 = 0";
        }

        String paramName = "flt_" + counter.getAndIncrement();
        parameters.put(paramName, collection);
        return column + (isNotIn ? " NOT IN (:" : " IN (:") + paramName + ")";
    }
}
