package com.ecommerce.platform.data.api;

import com.ecommerce.platform.data.dialect.PostgresDialect;
import com.ecommerce.platform.data.filter.FilterCriteria;
import com.ecommerce.platform.data.filter.FilterOperator;
import com.ecommerce.platform.data.filter.FilterRequest;
import com.ecommerce.platform.data.jdbc.batch.JdbcBatchExecutor;
import com.ecommerce.platform.data.jdbc.batch.JdbcBatchExecutorImpl;
import com.ecommerce.platform.data.jdbc.crud.CrudExecutor;
import com.ecommerce.platform.data.jdbc.crud.CrudExecutorImpl;
import com.ecommerce.platform.data.jdbc.crud.CrudRequest;
import com.ecommerce.platform.data.jdbc.crud.CrudResponse;
import com.ecommerce.platform.data.jdbc.crud.TableMetadata;
import com.ecommerce.platform.data.jdbc.query.JdbcQueryExecutor;
import com.ecommerce.platform.data.jdbc.query.JdbcQueryExecutorImpl;
import com.ecommerce.platform.data.jdbc.update.JdbcUpdateExecutor;
import com.ecommerce.platform.data.jdbc.update.JdbcUpdateExecutorImpl;
import com.ecommerce.platform.data.observability.DataAccessListener;
import com.ecommerce.platform.data.pagination.PageRequest;
import com.ecommerce.platform.data.pagination.PageResponse;
import com.ecommerce.platform.data.pagination.PaginationExecutor;
import com.ecommerce.platform.data.pagination.PaginationExecutorImpl;
import com.ecommerce.platform.data.pagination.SortOrder;
import com.ecommerce.platform.data.pagination.SortRequest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.embedded.EmbeddedDatabaseBuilder;
import org.springframework.jdbc.datasource.embedded.EmbeddedDatabaseType;

import javax.sql.DataSource;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class DtoFirstApiTest {

    record Product(Long id, String name, Double price) {}

    private JdbcTemplate jdbcTemplate;
    private JdbcQueryExecutor queryExecutor;
    private JdbcUpdateExecutor updateExecutor;
    private JdbcBatchExecutor batchExecutor;
    private PaginationExecutor paginationExecutor;
    private CrudExecutor<Product, Long> crudExecutor;
    private TableMetadata<Product, Long> metadata;

    @BeforeEach
    void setup() {
        DataSource dataSource = new EmbeddedDatabaseBuilder()
                .setType(EmbeddedDatabaseType.H2)
                .generateUniqueName(true)
                .build();
        this.jdbcTemplate = new JdbcTemplate(dataSource);
        DataAccessListener listener = new DataAccessListener() {};

        this.queryExecutor = new JdbcQueryExecutorImpl(jdbcTemplate, listener);
        this.updateExecutor = new JdbcUpdateExecutorImpl(jdbcTemplate, listener);
        this.batchExecutor = new JdbcBatchExecutorImpl(jdbcTemplate, listener);
        this.paginationExecutor = new PaginationExecutorImpl(queryExecutor, new PostgresDialect(), 50);

        this.crudExecutor = new CrudExecutorImpl<>(queryExecutor, updateExecutor, new PostgresDialect());
        this.metadata = TableMetadata.<Product, Long>builder()
                .tableName("products")
                .idColumnName("id")
                .idGenerated(true)
                .idExtractor(Product::id)
                .columnExtractor(p -> Map.of("name", p.name(), "price", p.price()))
                .rowMapper((rs, n) -> new Product(rs.getLong("id"), rs.getString("name"), rs.getDouble("price")))
                .build();

        jdbcTemplate.execute("CREATE TABLE products (id BIGINT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(100), price DOUBLE)");
        jdbcTemplate.execute("INSERT INTO products (name, price) VALUES ('Widget A', 19.99)");
        jdbcTemplate.execute("INSERT INTO products (name, price) VALUES ('Widget B', 29.99)");
        jdbcTemplate.execute("INSERT INTO products (name, price) VALUES ('Widget C', 39.99)");
    }

    @Test
    @DisplayName("QueryResponse wraps data and execution metadata successfully")
    void testQueryResponseDirect() {
        ExecutionMetadata meta = ExecutionMetadata.builder()
                .executionId("exec-101")
                .correlationId("corr-202")
                .operation("QUERY")
                .duration(Duration.ofMillis(15))
                .success(true)
                .timestamp(Instant.now())
                .build();

        QueryResponse<String> response = QueryResponse.of(List.of("A", "B"), meta);

        assertTrue(response.isSuccess());
        assertTrue(response.hasData());
        assertEquals(2, response.getData().size());
        assertEquals("exec-101", response.getExecutionMetadata().getExecutionId());
        assertEquals("corr-202", response.getExecutionMetadata().getCorrelationId());
        assertEquals("QUERY", response.getExecutionMetadata().getOperation());
    }

    @Test
    @DisplayName("QueryResponse empty factory works properly")
    void testQueryResponseEmpty() {
        ExecutionMetadata meta = ExecutionMetadata.builder().executionId("exec-0").build();
        QueryResponse<String> response = QueryResponse.empty(meta);
        assertFalse(response.hasData());
        assertTrue(response.getData().isEmpty());
        assertNotNull(response.getExecutionMetadata());
    }

    @Test
    @DisplayName("JdbcQueryExecutor queryForResponse and queryForMap return structured DTOs")
    void testQueryExecutorDtoMethods() {
        QueryRequest<Product> request = QueryRequest.of(
                "SELECT * FROM products WHERE price > ? ORDER BY id",
                List.of(20.0),
                (rs, n) -> new Product(rs.getLong("id"), rs.getString("name"), rs.getDouble("price"))
        );

        QueryResponse<Product> response = queryExecutor.queryForResponse(request);

        assertNotNull(response);
        assertTrue(response.isSuccess());
        assertEquals(2, response.getData().size());
        assertEquals("Widget B", response.getData().get(0).name());
        assertNotNull(response.getExecutionMetadata());
        assertNotNull(response.getExecutionMetadata().getExecutionId());
        assertEquals("QUERY", response.getExecutionMetadata().getOperation());

        // queryForMap test
        QueryRequest<?> singleReq = QueryRequest.builder()
                .sql("SELECT * FROM products WHERE id = ?")
                .params(1L)
                .build();
        Map<String, Object> mapResponse = queryExecutor.queryForMap(singleReq);
        assertNotNull(mapResponse);
        assertEquals("Widget A", mapResponse.get("NAME"));
    }

    @Test
    @DisplayName("JdbcUpdateExecutor executeUpdate returns UpdateResponse with metadata and keys")
    void testUpdateExecutorDtoMethod() {
        UpdateRequest request = UpdateRequest.builder()
                .sql("INSERT INTO products (name, price) VALUES (?, ?)")
                .positionalParameters(List.of("Widget D", 49.99))
                .returnGeneratedKeys(true)
                .build();

        UpdateResponse response = updateExecutor.executeUpdate(request);

        assertNotNull(response);
        assertEquals(1, response.getRowsAffected());
        assertTrue(response.isSuccess());
        assertNotNull(response.getExecutionMetadata());
        assertNotNull(response.getExecutionMetadata().getExecutionId());
        assertTrue(response.getGeneratedKeys().isPresent());
    }

    @Test
    @DisplayName("JdbcBatchExecutor executeBatchResponse returns BatchResponse with chunk metadata")
    void testBatchExecutorDtoMethod() {
        BatchRequest request = BatchRequest.builder()
                .sql("INSERT INTO products (name, price) VALUES (?, ?)")
                .addBatch("Batch 1", 10.0)
                .addBatch("Batch 2", 20.0)
                .addBatch("Batch 3", 30.0)
                .batchSize(2)
                .build();

        BatchResponse response = batchExecutor.executeBatchResponse(request);

        assertNotNull(response);
        assertTrue(response.isSuccess());
        assertEquals(3, response.getTotalUpdated());
        assertEquals(3, response.getBatchCounts().length);
        assertNotNull(response.getExecutionMetadata());
        assertEquals("BATCH", response.getExecutionMetadata().getOperation());
    }

    @Test
    @DisplayName("PaginationExecutor paginateResponse returns PageResponse DTO")
    void testPaginationExecutorDtoMethod() {
        PageRequest pageRequest = PageRequest.of(0, 2, SortOrder.asc("id"));
        PageResponse<Product> response = paginationExecutor.paginateResponse(
                "SELECT * FROM products",
                pageRequest,
                (rs, n) -> new Product(rs.getLong("id"), rs.getString("name"), rs.getDouble("price"))
        );

        assertNotNull(response);
        assertEquals(2, response.getContent().size());
        assertEquals(0, response.getPageNumber());
        assertEquals(2, response.getPageSize());
        assertEquals(3L, response.getTotalElements());
        assertEquals(2, response.getTotalPages());
        assertTrue(response.isHasNext());
        assertFalse(response.isHasPrevious());
        assertNotNull(response.getExecutionMetadata());
    }

    @Test
    @DisplayName("CrudExecutor execute(CrudRequest) executes CRUD operations with CrudResponse")
    void testCrudExecutorDtoMethod() {
        Product newProduct = new Product(null, "Created via CrudRequest", 99.99);
        CrudRequest<Product, Long> createReq = CrudRequest.forCreate(metadata, newProduct);

        CrudResponse<Product, Long> createResp = crudExecutor.execute(createReq);
        assertNotNull(createResp);
        assertTrue(createResp.isSuccess());
        assertTrue(createResp.getId().isPresent());
        Long generatedId = createResp.getId().get();
        assertNotNull(createResp.getExecutionMetadata());

        // Read via CrudRequest
        CrudRequest<Product, Long> readReq = CrudRequest.forId(metadata, generatedId);
        CrudResponse<Product, Long> readResp = crudExecutor.execute(readReq);
        assertTrue(readResp.isSuccess());
        assertTrue(readResp.getEntity().isPresent());
        assertEquals("Created via CrudRequest", readResp.getEntity().get().name());

        // Update via CrudRequest
        Product updatedProduct = new Product(generatedId, "Updated via CrudRequest", 119.99);
        CrudRequest<Product, Long> updateReq = CrudRequest.forUpdate(metadata, updatedProduct, generatedId);
        CrudResponse<Product, Long> updateResp = crudExecutor.execute(updateReq);
        assertTrue(updateResp.isSuccess());
        assertEquals(1, updateResp.getAffectedRows());
    }

    @Test
    @DisplayName("SortRequest and SortOrder provide expressive sorting specification")
    void testSortRequest() {
        SortRequest sortAsc = SortRequest.asc("price");
        SortRequest sortDesc = SortRequest.desc("name");

        assertEquals("price", sortAsc.property());
        assertEquals(SortOrder.Direction.ASC, sortAsc.direction());

        assertEquals("name", sortDesc.property());
        assertEquals(SortOrder.Direction.DESC, sortDesc.direction());

        SortOrder sortOrder = sortAsc.toSortOrder();
        assertEquals("price", sortOrder.property());
        assertEquals(SortOrder.Direction.ASC, sortOrder.direction());
    }

    @Test
    @DisplayName("FilterRequest models query filters cleanly")
    void testFilterRequest() {
        FilterRequest filter = FilterRequest.of("status", FilterOperator.EQ, "ACTIVE");

        assertEquals("status", filter.field());
        assertEquals(FilterOperator.EQ, filter.operator());
        assertEquals("ACTIVE", filter.value());

        FilterCriteria criteria = filter.toCriteria();
        assertEquals("status", criteria.field());
        assertEquals(FilterOperator.EQ, criteria.operator());
        assertEquals("ACTIVE", criteria.value());

        FilterRequest eqFilter = FilterRequest.eq("category", "Electronics");
        assertEquals("category", eqFilter.field());
        assertEquals("Electronics", eqFilter.value());
    }

    @Test
    @DisplayName("DataAccessErrorResponse captures error traceability details")
    void testDataAccessErrorResponse() {
        DataAccessErrorResponse error = DataAccessErrorResponse.builder()
                .errorCode("ERR_SQL_CONSTRAINT")
                .message("Unique key violation on index idx_email")
                .executionId("exec-999")
                .correlationId("corr-888")
                .operation("UPDATE")
                .timestamp(Instant.now())
                .build();

        assertEquals("ERR_SQL_CONSTRAINT", error.getErrorCode());
        assertEquals("exec-999", error.getExecutionId());
        assertEquals("corr-888", error.getCorrelationId());
        assertEquals("UPDATE", error.getOperation());
        assertNotNull(error.getTimestamp());
    }
}
