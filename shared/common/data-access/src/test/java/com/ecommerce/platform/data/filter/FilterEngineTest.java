package com.ecommerce.platform.data.filter;

import com.ecommerce.platform.data.exception.DataAccessFilterException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.Collections;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class FilterEngineTest {

    private FilterEngine filterEngine;
    private FieldWhitelist whitelist;

    @BeforeEach
    void setup() {
        filterEngine = new FilterEngine();
        whitelist = FieldWhitelist.builder()
                .allow("status", "p.status")
                .allow("category", "p.category")
                .allow("price", "p.price")
                .allow("name", "p.name")
                .allow("deleted_at", "p.deleted_at")
                .build();
    }

    @Test
    @DisplayName("Compiles case-insensitive LIKE portably with a bound parameter")
    void testLikeIgnoreCase() {
        FilterResult result = filterEngine.build(
                FilterGroup.all(FilterCriteria.likeIgnoreCase("name", "%Shoe%")), whitelist);
        assertEquals("LOWER(p.name) LIKE LOWER(:flt_0)", result.sql());
        assertEquals("%Shoe%", result.parameters().get("flt_0"));
    }

    @Test
    @DisplayName("Compiles all basic operators accurately with parameter bindings")
    void testBasicOperators() {
        FilterGroup group = FilterGroup.all(
                FilterCriteria.eq("status", "ACTIVE"),
                FilterCriteria.gt("price", 100.0),
                FilterCriteria.like("name", "%Shoe%"),
                FilterCriteria.isNull("deleted_at"),
                FilterCriteria.between("price", 50.0, 150.0),
                FilterCriteria.in("category", List.of("APPAREL", "FOOTWEAR"))
        );

        FilterResult result = filterEngine.build(group, whitelist);
        assertTrue(result.hasFilters());

        String sql = result.sql();
        assertTrue(sql.contains("p.status = :flt_0"));
        assertTrue(sql.contains("p.price > :flt_1"));
        assertTrue(sql.contains("p.name LIKE :flt_2"));
        assertTrue(sql.contains("p.deleted_at IS NULL"));
        assertTrue(sql.contains("p.price BETWEEN :flt_3 AND :flt_4"));
        assertTrue(sql.contains("p.category IN (:flt_5)"));

        assertEquals("ACTIVE", result.parameters().get("flt_0"));
        assertEquals(100.0, result.parameters().get("flt_1"));
        assertEquals("%Shoe%", result.parameters().get("flt_2"));
        assertEquals(50.0, result.parameters().get("flt_3"));
        assertEquals(150.0, result.parameters().get("flt_4"));
        assertEquals(List.of("APPAREL", "FOOTWEAR"), result.parameters().get("flt_5"));
    }

    @Test
    @DisplayName("Compiles nested ALL and ANY filters matching specification requirement")
    void testNestedFilters() {
        // Requirement 7:
        // ALL
        //   status = ACTIVE
        //   ANY
        //     category = SHIRT
        //     category = PANT
        FilterGroup nestedAny = FilterGroup.any(
                FilterCriteria.eq("category", "SHIRT"),
                FilterCriteria.eq("category", "PANT")
        );

        FilterGroup root = FilterGroup.all()
                .add(FilterCriteria.eq("status", "ACTIVE"))
                .addGroup(nestedAny)
                .build();

        FilterResult result = filterEngine.build(root, whitelist);
        String expectedSqlPattern = "p.status = :flt_0 AND (p.category = :flt_1 OR p.category = :flt_2)";
        assertEquals(expectedSqlPattern, result.sql());
        assertEquals("WHERE " + expectedSqlPattern, result.whereClause());
        assertEquals("ACTIVE", result.parameters().get("flt_0"));
        assertEquals("SHIRT", result.parameters().get("flt_1"));
        assertEquals("PANT", result.parameters().get("flt_2"));
    }

    @Test
    @DisplayName("Rejects unknown field not in whitelist")
    void testUnknownFieldRejected() {
        FilterGroup group = FilterGroup.all(FilterCriteria.eq("credit_card_number", "1234"));
        DataAccessFilterException ex = assertThrows(DataAccessFilterException.class, () ->
                filterEngine.build(group, whitelist));
        assertTrue(ex.getMessage().contains("Unknown or unpermitted filter field"));
    }

    @Test
    @DisplayName("Handles empty IN list gracefully as 1=0 without SQL syntax errors")
    void testEmptyInList() {
        FilterGroup group = FilterGroup.all(FilterCriteria.in("category", Collections.emptyList()));
        FilterResult result = filterEngine.build(group, whitelist);
        assertEquals("1 = 0", result.sql());
        assertTrue(result.parameters().isEmpty());

        FilterGroup notInGroup = FilterGroup.all(FilterCriteria.notIn("category", Collections.emptyList()));
        FilterResult notInResult = filterEngine.build(notInGroup, whitelist);
        assertEquals("1 = 1", notInResult.sql());
    }

    @Test
    @DisplayName("Prevents SQL injection attempts in parameter values and field names")
    void testSqlInjectionAttempts() {
        // Value with SQL fragment: must be bound as parameter, not concatenated into SQL
        String injectionAttempt = "' OR '1'='1; DROP TABLE products; --";
        FilterGroup group = FilterGroup.all(FilterCriteria.eq("name", injectionAttempt));
        FilterResult result = filterEngine.build(group, whitelist);

        assertFalse(result.sql().contains("DROP TABLE"));
        assertEquals(injectionAttempt, result.parameters().get("flt_0"));

        // Malicious field name attempted
        FilterGroup maliciousField = FilterGroup.all(FilterCriteria.eq("name; DROP TABLE products", "val"));
        assertThrows(DataAccessFilterException.class, () -> filterEngine.build(maliciousField, whitelist));
    }

    @Test
    @DisplayName("Handles null value for EQ as IS NULL")
    void testNullValueEq() {
        FilterGroup group = FilterGroup.all(FilterCriteria.eq("deleted_at", null));
        FilterResult result = filterEngine.build(group, whitelist);
        assertEquals("p.deleted_at IS NULL", result.sql());
        assertTrue(result.parameters().isEmpty());
    }
}
