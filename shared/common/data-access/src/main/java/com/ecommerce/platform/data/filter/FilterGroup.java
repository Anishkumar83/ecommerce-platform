package com.ecommerce.platform.data.filter;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Objects;

/**
 * Composite group of filter criteria and nested sub-groups combined via ALL (AND) or ANY (OR).
 */
public final class FilterGroup {

    private final LogicalOperator operator;
    private final List<FilterCriteria> criteria;
    private final List<FilterGroup> groups;

    private FilterGroup(LogicalOperator operator, List<FilterCriteria> criteria, List<FilterGroup> groups) {
        this.operator = Objects.requireNonNull(operator, "LogicalOperator must not be null");
        this.criteria = criteria != null ? Collections.unmodifiableList(new ArrayList<>(criteria)) : Collections.emptyList();
        this.groups = groups != null ? Collections.unmodifiableList(new ArrayList<>(groups)) : Collections.emptyList();
    }

    public static FilterGroup all(FilterCriteria... criteria) {
        return new FilterGroup(LogicalOperator.ALL, criteria != null ? List.of(criteria) : Collections.emptyList(), Collections.emptyList());
    }

    public static FilterGroup any(FilterCriteria... criteria) {
        return new FilterGroup(LogicalOperator.ANY, criteria != null ? List.of(criteria) : Collections.emptyList(), Collections.emptyList());
    }

    public static Builder builder(LogicalOperator operator) {
        return new Builder(operator);
    }

    public static Builder all() {
        return new Builder(LogicalOperator.ALL);
    }

    public static Builder any() {
        return new Builder(LogicalOperator.ANY);
    }

    public LogicalOperator getOperator() {
        return operator;
    }

    public List<FilterCriteria> getCriteria() {
        return criteria;
    }

    public List<FilterGroup> getGroups() {
        return groups;
    }

    public boolean isEmpty() {
        return criteria.isEmpty() && groups.isEmpty();
    }

    public static final class Builder {
        private final LogicalOperator operator;
        private final List<FilterCriteria> criteria = new ArrayList<>();
        private final List<FilterGroup> groups = new ArrayList<>();

        public Builder(LogicalOperator operator) {
            this.operator = Objects.requireNonNull(operator, "LogicalOperator must not be null");
        }

        public Builder add(FilterCriteria criterion) {
            if (criterion != null) {
                this.criteria.add(criterion);
            }
            return this;
        }

        public Builder addGroup(FilterGroup group) {
            if (group != null && !group.isEmpty()) {
                this.groups.add(group);
            }
            return this;
        }

        public FilterGroup build() {
            return new FilterGroup(operator, criteria, groups);
        }
    }
}
