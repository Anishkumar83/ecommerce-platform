package com.ecommerce.platform.data.jdbc.update;

import com.ecommerce.platform.data.api.UpdateRequest;
import com.ecommerce.platform.data.api.UpdateResult;
import com.ecommerce.platform.data.exception.DataAccessConstraintException;
import com.ecommerce.platform.data.observability.DataAccessListener;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.embedded.EmbeddedDatabaseBuilder;
import org.springframework.jdbc.datasource.embedded.EmbeddedDatabaseType;

import javax.sql.DataSource;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class JdbcUpdateExecutorTest {

    private JdbcTemplate jdbcTemplate;
    private JdbcUpdateExecutor updateExecutor;

    @BeforeEach
    void setup() {
        DataSource dataSource = new EmbeddedDatabaseBuilder()
                .setType(EmbeddedDatabaseType.H2)
                .generateUniqueName(true)
                .build();
        this.jdbcTemplate = new JdbcTemplate(dataSource);
        this.updateExecutor = new JdbcUpdateExecutorImpl(jdbcTemplate, new DataAccessListener() {});

        jdbcTemplate.execute("CREATE TABLE products (id BIGINT AUTO_INCREMENT PRIMARY KEY, sku VARCHAR(50) UNIQUE, price DECIMAL(10,2))");
        jdbcTemplate.execute("INSERT INTO products(sku, price) VALUES ('SKU-1', 99.99)");
    }

    @Test
    @DisplayName("Update row count matches and succeeds")
    void testUpdateSimple() {
        int affected = updateExecutor.update("UPDATE products SET price = ? WHERE sku = ?", 79.99, "SKU-1");
        assertEquals(1, affected);

        Double price = jdbcTemplate.queryForObject("SELECT price FROM products WHERE sku = 'SKU-1'", Double.class);
        assertEquals(79.99, price);
    }

    @Test
    @DisplayName("Insert with generated keys returns primary key")
    void testInsertGeneratedKeys() {
        UpdateResult result = updateExecutor.update(UpdateRequest.builder()
                .sql("INSERT INTO products(sku, price) VALUES (:sku, :price)")
                .param("sku", "SKU-2")
                .param("price", 149.50)
                .keyColumnNames("id")
                .build());

        assertEquals(1, result.getAffectedRows());
        assertTrue(result.getFirstGeneratedKey().isPresent());
        assertEquals(2L, result.getGeneratedKey("id", Long.class).orElseThrow());
    }

    @Test
    @DisplayName("Expected affected rows throws when mismatched")
    void testExpectedAffectedRowsMismatch() {
        UpdateRequest req = UpdateRequest.builder()
                .sql("UPDATE products SET price = :price WHERE sku = :sku")
                .param("price", 50.0)
                .param("sku", "NON-EXISTENT")
                .expectedAffectedRows(1)
                .build();

        DataAccessConstraintException ex = assertThrows(DataAccessConstraintException.class, () -> updateExecutor.update(req));
        assertTrue(ex.getMessage().contains("affected 0") && ex.getMessage().contains("1 rows"));
    }

    @Test
    @DisplayName("Duplicate key throws DataAccessConstraintException")
    void testDuplicateKey() {
        UpdateRequest req = UpdateRequest.builder()
                .sql("INSERT INTO products(sku, price) VALUES (:sku, :price)")
                .param("sku", "SKU-1") // Duplicate sku
                .param("price", 10.0)
                .build();

        assertThrows(DataAccessConstraintException.class, () -> updateExecutor.update(req));
    }
}
