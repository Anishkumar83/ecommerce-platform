package com.ecommerce.platform.data.jdbc;

import com.ecommerce.platform.data.testapp.OrderTransactionService;
import com.ecommerce.platform.data.testapp.TestApplication;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(classes = TestApplication.class)
class TransactionParticipationIntegrationTest {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private OrderTransactionService orderService;

    @BeforeEach
    void setupDatabase() {
        jdbcTemplate.execute("CREATE TABLE IF NOT EXISTS tx_orders (id VARCHAR(50) PRIMARY KEY, amount DECIMAL(10,2))");
        jdbcTemplate.execute("DELETE FROM tx_orders");
    }

    @Test
    @DisplayName("Executors participate in transaction boundary and commit with service")
    void testTransactionCommit() {
        orderService.executeSuccessfulOrder("ORD-101", 99.50);

        Integer count = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM tx_orders WHERE id = 'ORD-101'", Integer.class);
        assertEquals(1, count);
    }

    @Test
    @DisplayName("Executors roll back automatically when service transaction rolls back")
    void testTransactionRollback() {
        assertThrows(RuntimeException.class, () ->
                orderService.executeFailingOrderWithRollback("ORD-ERR", 500.0));

        Integer count = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM tx_orders WHERE id = 'ORD-ERR'", Integer.class);
        assertEquals(0, count, "Row inserted before exception must be rolled back by Spring transaction manager");
    }
}
