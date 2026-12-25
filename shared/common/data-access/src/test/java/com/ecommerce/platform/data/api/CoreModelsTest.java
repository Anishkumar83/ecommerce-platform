package com.ecommerce.platform.data.api;

import com.ecommerce.platform.data.pagination.PageRequest;
import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.data.pagination.SortOrder;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;

class CoreModelsTest {

    @Test
    @DisplayName("ExecutionOptions builder preserves settings and immutability")
    void testExecutionOptions() {
        ExecutionOptions options = ExecutionOptions.builder()
                .timeout(Duration.ofSeconds(5))
                .readOnly(true)
                .allowWriteRetry(true)
                .cacheKey("cache:test:1")
                .cacheTtl(Duration.ofMinutes(10))
                .bypassCache(false)
                .attribute("tenantId", "tenant-123")
                .build();

        assertTrue(options.isReadOnly());
        assertTrue(options.isAllowWriteRetry());
        assertFalse(options.isBypassCache());
        assertEquals(Duration.ofSeconds(5), options.getTimeout().orElseThrow());
        assertEquals("cache:test:1", options.getCacheKey().orElseThrow());
        assertEquals(Duration.ofMinutes(10), options.getCacheTtl().orElseThrow());
        assertEquals("tenant-123", options.getAttribute("tenantId", String.class).orElseThrow());
        assertTrue(options.getAttribute("missing", String.class).isEmpty());

        assertThrows(UnsupportedOperationException.class, () -> options.getAttributes().put("illegal", "val"));
    }

    @Test
    @DisplayName("QueryRequest builds positional and named queries correctly")
    void testQueryRequest() {
        QueryRequest<String> positional = QueryRequest.of("SELECT name FROM users WHERE id = ?", List.of(101L), (rs, rowNum) -> rs.getString("name"));
        assertFalse(positional.isNamedParameters());
        assertEquals(1, positional.getPositionalParameters().size());
        assertEquals(101L, positional.getPositionalParameters().get(0));
        assertTrue(positional.getRowMapper().isPresent());
        assertEquals(ExpectedRows.ANY, positional.getExpectedRows());

        QueryRequest<String> named = QueryRequest.<String>builder()
                .sql("SELECT name FROM users WHERE id = :id")
                .param("id", 202L)
                .expectedRows(ExpectedRows.EXACTLY_ONE)
                .build();
        assertTrue(named.isNamedParameters());
        assertEquals(202L, named.getNamedParameters().get("id"));
        assertEquals(ExpectedRows.EXACTLY_ONE, named.getExpectedRows());
    }

    @Test
    @DisplayName("UpdateRequest and UpdateResult handle keys and affected rows")
    void testUpdateRequestAndResult() {
        UpdateRequest request = UpdateRequest.builder()
                .sql("INSERT INTO users(name) VALUES(:name)")
                .param("name", "Alice")
                .keyColumnNames("id")
                .expectedAffectedRows(1)
                .build();

        assertTrue(request.isReturnGeneratedKeys());
        assertEquals("id", request.getKeyColumnNames()[0]);
        assertEquals(1, request.getExpectedAffectedRows().orElseThrow());

        UpdateResult result = UpdateResult.of(1, List.of(Map.of("id", 42L)));
        assertEquals(1, result.getAffectedRows());
        assertEquals(42L, result.getFirstGeneratedKey().orElseThrow());
        assertEquals(42L, result.getGeneratedKey("id", Long.class).orElseThrow());
        assertEquals(42, result.getGeneratedKey("id", Integer.class).orElseThrow());
    }

    @Test
    @DisplayName("BatchRequest validates batch chunking and parameters")
    void testBatchRequest() {
        BatchRequest batch = BatchRequest.builder()
                .sql("INSERT INTO metrics(k, v) VALUES(?, ?)")
                .addBatch("cpu", 80)
                .addBatch("mem", 60)
                .batchSize(100)
                .build();

        assertEquals(2, batch.size());
        assertEquals(100, batch.getBatchSize());
        assertFalse(batch.isNamedParameters());
        assertEquals("cpu", batch.getPositionalParameterSets().get(0)[0]);

        BatchResult batchResult = new BatchResult(new int[]{1, 1});
        assertEquals(2, batchResult.getTotalAffectedRows());
        assertEquals(2, batchResult.getBatchAffectedRows().length);
    }

    @Test
    @DisplayName("PageRequest and PageResult validate pagination rules")
    void testPaginationModels() {
        assertThrows(IllegalArgumentException.class, () -> PageRequest.of(-1, 10));
        assertThrows(IllegalArgumentException.class, () -> PageRequest.of(0, 0));

        PageRequest pageRequest = PageRequest.of(0, 10, SortOrder.asc("name"), SortOrder.desc("created_at"));
        assertEquals(0, pageRequest.getPage());
        assertEquals(10, pageRequest.getSize());
        assertEquals(0L, pageRequest.getOffset());
        assertEquals(2, pageRequest.getSort().size());

        PageResult<String> pageResult = PageResult.of(List.of("A", "B", "C"), pageRequest, 25L);
        assertEquals(3, pageResult.getNumberOfElements());
        assertEquals(25L, pageResult.getTotalElements());
        assertEquals(3, pageResult.getTotalPages());
        assertTrue(pageResult.isFirst());
        assertFalse(pageResult.isLast());
        assertTrue(pageResult.hasNext());
        assertFalse(pageResult.hasPrevious());

        PageResult<Integer> mapped = pageResult.map(String::length);
        assertEquals(List.of(1, 1, 1), mapped.getContent());
    }
}
