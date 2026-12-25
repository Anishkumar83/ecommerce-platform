# Testing Guide for Library Consumers & Contributors

This guide explains how to test code built with the `data-access` library, covering unit testing, repository testing with H2, Spring `@Transactional` rollback tests, and Testcontainers.

---

## 1. Running the Test Suite

The library is verified with 87 automated tests covering all components, DTO-first contracts, traceability, structured logging, and typed exceptions:

```powershell
# Run all tests (87 tests)
.\gradlew.bat test

# Run DTO-first API tests
.\gradlew.bat test --tests "com.ecommerce.platform.data.api.DtoFirstApiTest"

# Run Traceability tests
.\gradlew.bat test --tests "com.ecommerce.platform.data.observability.ExecutionContextTraceabilityTest"

# Run Structured Logging tests
.\gradlew.bat test --tests "com.ecommerce.platform.data.observability.StructuredLoggingTest"

# Run Extended Exception Hierarchy tests
.\gradlew.bat test --tests "com.ecommerce.platform.data.exception.ExtendedExceptionHierarchyTest"

# Run a specific integration test class
.\gradlew.bat test --tests "com.ecommerce.platform.data.jdbc.TransactionParticipationIntegrationTest"

# Generate and view HTML test report
.\gradlew.bat test --info
# Report location: build/reports/tests/test/index.html
```

---

## 2. Unit Testing Repositories with Mockito

Because executors are standard Java interfaces (`JdbcQueryExecutor`, `JdbcUpdateExecutor`), domain repositories can be unit tested without starting a database:

```java
@ExtendWith(MockitoExtension.class)
class OrderRepositoryTest {

    @Mock
    private JdbcQueryExecutor queryExecutor;

    @Mock
    private JdbcUpdateExecutor updateExecutor;

    @InjectMocks
    private OrderRepositoryImpl orderRepository;

    @Test
    void testFindById() {
        OrderDto expected = new OrderDto("ORD-1", "CUST-1", 99.99);
        when(queryExecutor.queryForObject(anyString(), any(RowMapper.class), eq("ORD-1")))
                .thenReturn(Optional.of(expected));

        Optional<OrderDto> result = orderRepository.findById("ORD-1");

        assertTrue(result.isPresent());
        assertEquals("ORD-1", result.get().id());
    }
}
```

---

## 3. Integration Testing with Spring Boot & In-Memory H2

To test repositories with real SQL and schema constraints:

```java
@SpringBootTest(classes = TestApplication.class)
class OrderRepositoryIntegrationTest {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private OrderRepository orderRepository;

    @BeforeEach
    void setUp() {
        jdbcTemplate.execute("CREATE TABLE IF NOT EXISTS orders (id VARCHAR(50) PRIMARY KEY, amount DECIMAL(10,2))");
        jdbcTemplate.execute("DELETE FROM orders");
    }

    @Test
    void testInsertAndQuery() {
        orderRepository.save(new Order("ORD-101", 150.00));
        Optional<Order> order = orderRepository.findById("ORD-101");
        assertTrue(order.isPresent());
        assertEquals(150.00, order.get().getAmount());
    }
}
```

---

## 4. Testing Spring Transaction Rollback & Commit

To verify that library executors participate correctly in Spring transactions:

```java
@SpringBootTest(classes = TestApplication.class)
class TransactionParticipationTest {

    @Autowired
    private OrderTransactionService orderService;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Test
    void testRollbackOnServiceException() {
        assertThrows(RuntimeException.class, () ->
                orderService.executeFailingOrderWithRollback("ORD-FAIL", 200.0));

        Integer count = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM tx_orders WHERE id = 'ORD-FAIL'", Integer.class);
        assertEquals(0, count, "Changes made before the exception must be rolled back by Spring transaction manager");
    }
}
```

---

## 5. Integration Testing with PostgreSQL & Testcontainers

For production-faithful testing against real PostgreSQL:

```java
@SpringBootTest
@Testcontainers
class PostgresIntegrationTest {

    @Container
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16-alpine");

    @DynamicPropertySource
    static void configureProperties(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", postgres::getJdbcUrl);
        registry.add("spring.datasource.username", postgres::getUsername);
        registry.add("spring.datasource.password", postgres::getPassword);
    }

    @Autowired
    private OrderRepository orderRepository;

    @Test
    void testPostgresJsonbAndQueries() {
        // Real PostgreSQL execution
    }
}
```
