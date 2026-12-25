package com.ecommerce.platform.data.testapp;

import com.ecommerce.platform.data.jdbc.query.JdbcQueryExecutor;
import com.ecommerce.platform.data.jdbc.update.JdbcUpdateExecutor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class OrderTransactionService {

    private final JdbcUpdateExecutor updateExecutor;
    private final JdbcQueryExecutor queryExecutor;

    public OrderTransactionService(JdbcUpdateExecutor updateExecutor, JdbcQueryExecutor queryExecutor) {
        this.updateExecutor = updateExecutor;
        this.queryExecutor = queryExecutor;
    }

    @Transactional
    public void executeSuccessfulOrder(String orderId, double amount) {
        updateExecutor.update("INSERT INTO tx_orders (id, amount) VALUES (?, ?)", orderId, amount);
    }

    @Transactional
    public void executeFailingOrderWithRollback(String orderId, double amount) {
        updateExecutor.update("INSERT INTO tx_orders (id, amount) VALUES (?, ?)", orderId, amount);
        throw new RuntimeException("Simulated business failure triggering rollback");
    }

    public JdbcQueryExecutor getQueryExecutor() {
        return queryExecutor;
    }

    public JdbcUpdateExecutor getUpdateExecutor() {
        return updateExecutor;
    }
}
