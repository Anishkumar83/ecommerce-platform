package com.ecommerce.platform.product;

import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;

import static org.junit.jupiter.api.Assertions.assertEquals;

/** V3 and V7 on a database that already holds products. */
class MigrationUpgradeTest extends AbstractIntegrationTest {

    @Test
    void existingProductsSurviveV3() {
        new JdbcTemplate(database("ecommerce_test")).execute("CREATE DATABASE upgrade_test");
        DriverManagerDataSource database = database("upgrade_test");
        JdbcTemplate jdbc = new JdbcTemplate(database);
        migrate(database, "2");
        jdbc.update("INSERT INTO product.category (reference_id, name) VALUES ('PCAT-MEN', 'Men'), ('PCAT-SHOES', 'Shoes')");
        jdbc.update("INSERT INTO product.product (reference_id, seller_party_reference_id, seller_name, category_id, sku, name, price, currency_code, status_code) "
                + "VALUES ('P-1', 'S-1', 'Shop', 1, 'A', 'Shirt', 10, 'USD', 'ACTIVE')");
        migrate(database, "3");
        assertEquals(2, jdbc.queryForObject("SELECT COUNT(*) FROM product.category WHERE parent_id IS NULL", Integer.class));
        assertEquals("Men", jdbc.queryForObject("SELECT c.name FROM product.product p JOIN product.category c ON c.id = p.category_id", String.class));
        jdbc.update("INSERT INTO product.category (reference_id, name, parent_id) VALUES ('X', 'Shoes', 1)");

        // V7 turns dollars into rupees, and a deal stays cheaper than the ordinary price.
        migrate(database, "6");
        jdbc.update("UPDATE product.product SET price = 24.50, deal_price = 24.49, deal_starts_at = now(), deal_ends_at = now() + INTERVAL '1 day'");
        migrate(database, "8");
        assertEquals("2079.00 2078.00 INR", jdbc.queryForObject("SELECT price || ' ' || deal_price || ' ' || currency_code FROM product.product", String.class));
        assertEquals("Bengaluru, Karnataka", jdbc.queryForObject("SELECT city || ', ' || state FROM product.pincode WHERE pincode = '560034'", String.class));
        assertEquals(36, jdbc.queryForObject("SELECT COUNT(DISTINCT state) FROM product.pincode", Integer.class));
    }

    private static DriverManagerDataSource database(String name) {
        return new DriverManagerDataSource(POSTGRES.getJdbcUrl().replace("ecommerce_test", name), POSTGRES.getUsername(), POSTGRES.getPassword());
    }

    private static void migrate(DriverManagerDataSource database, String version) {
        Flyway.configure().dataSource(database).schemas("product").defaultSchema("product").locations("classpath:db/migration").target(version).load().migrate();
    }
}
