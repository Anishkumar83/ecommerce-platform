# Transactions & Service Boundary Ownership

A core architectural invariant of the `data-access` library is that **all transaction boundaries and lifecycle decisions belong exclusively to the consuming service**.

---

## 1. Why the Library Does Not Manage Transactions

Managing transactions at the shared library level leads to severe design defects:
1. **Premature Commit:** Library commits before domain business validation completes.
2. **Double Rollback Issues:** Nested transaction conflicts with outer service business workflows.
3. **Inability to Support Sagas / Outbox:** Consuming services need to control transactional outbox tables and atomic event emissions within the same unit of work.

---

## 2. How Library Executors Participate in Service Transactions

All library executors (`JdbcQueryExecutorImpl`, `JdbcUpdateExecutorImpl`, `JdbcBatchExecutorImpl`, `CrudExecutorImpl`) interact with the database through Spring's `JdbcTemplate`.

Spring's `JdbcTemplate` internally uses `DataSourceUtils.getConnection(DataSource)`. This guarantees that:
- If a service method is annotated with `@Transactional`, Spring's `TransactionInterceptor` opens a transaction and binds the physical connection to `TransactionSynchronizationManager`.
- When `JdbcTemplate` requests a connection, it receives the *existing transactionally-bound connection*.
- All SQL operations executed by the library occur inside the active transaction.
- When an exception propagates out of a service method, Spring's transaction manager performs a full `ROLLBACK`.
- When the service method completes normally, Spring's transaction manager performs a `COMMIT`.

---

## 3. Example: Declarative Service Transaction

```java
@Service
public class CheckoutService {

    private final JdbcUpdateExecutor updateExecutor;
    private final JdbcQueryExecutor queryExecutor;

    public CheckoutService(JdbcUpdateExecutor updateExecutor, JdbcQueryExecutor queryExecutor) {
        this.updateExecutor = updateExecutor;
        this.queryExecutor = queryExecutor;
    }

    @Transactional(rollbackFor = Exception.class, isolation = Isolation.READ_COMMITTED)
    public void processCheckout(String orderId, String productId, int quantity, double amount) {
        // 1. Deduct stock using library executor
        int updated = updateExecutor.update(
                "UPDATE inventory SET stock = stock - ? WHERE product_id = ? AND stock >= ?",
                quantity, productId, quantity
        ).getRowsAffected();

        if (updated == 0) {
            throw new InsufficientInventoryException("Stock insufficient for product: " + productId);
        }

        // 2. Insert order using library executor
        updateExecutor.update(
                "INSERT INTO orders (id, product_id, quantity, amount, status) VALUES (?, ?, ?, ?, 'CREATED')",
                orderId, productId, quantity, amount
        );

        // 3. Emit transactional outbox record
        updateExecutor.update(
                "INSERT INTO outbox_events (aggregate_id, event_type) VALUES (?, 'ORDER_CREATED')",
                orderId
        );

        // If any step throws an exception, all three updates are automatically rolled back!
    }
}
```

---

## 4. Programmatic Transactions with `TransactionTemplate`

When finer-grained control over transaction boundaries is required:

```java
@Service
public class OrderBatchService {

    private final TransactionTemplate transactionTemplate;
    private final JdbcBatchExecutor batchExecutor;

    public OrderBatchService(PlatformTransactionManager txManager, JdbcBatchExecutor batchExecutor) {
        this.transactionTemplate = new TransactionTemplate(txManager);
        this.batchExecutor = batchExecutor;
    }

    public void processChunkedBatches(List<Object[]> allOrderBatches) {
        transactionTemplate.execute(status -> {
            try {
                batchExecutor.batchUpdate("INSERT INTO orders (id, amount) VALUES (?, ?)", allOrderBatches);
                return true;
            } catch (Exception ex) {
                status.setRollbackOnly();
                throw ex;
            }
        });
    }
}
```
