package com.ecommerce.platform.data.dialect;

import com.ecommerce.platform.data.exception.DataAccessDialectException;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.SQLException;
import java.util.Map;
import java.util.Objects;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Resolves the appropriate {@link DatabaseDialect} from DataSource metadata or explicit configuration.
 */
public class DialectResolver {

    private final Map<String, DatabaseDialect> customDialects = new ConcurrentHashMap<>();

    public DialectResolver() {
    }

    public void registerDialect(String name, DatabaseDialect dialect) {
        Objects.requireNonNull(name, "Dialect name must not be null");
        Objects.requireNonNull(dialect, "Dialect must not be null");
        customDialects.put(name.toLowerCase(), dialect);
    }

    public DatabaseDialect resolve(DataSource dataSource) {
        Objects.requireNonNull(dataSource, "DataSource must not be null");
        try (Connection connection = dataSource.getConnection()) {
            String productName = connection.getMetaData().getDatabaseProductName();
            return resolveByName(productName);
        } catch (SQLException ex) {
            throw new DataAccessDialectException("Failed to inspect DataSource metadata for dialect resolution", ex);
        }
    }

    public DatabaseDialect resolveByName(String databaseName) {
        if (databaseName == null || databaseName.isBlank()) {
            throw new DataAccessDialectException("Database name must not be blank for dialect resolution");
        }

        String normalized = databaseName.toLowerCase().trim();

        // Check custom dialects first
        if (customDialects.containsKey(normalized)) {
            return customDialects.get(normalized);
        }

        if (normalized.contains("postgres") || normalized.contains("h2")) {
            return new PostgresDialect();
        } else if (normalized.contains("mysql") || normalized.contains("mariadb")) {
            return new MySqlDialect();
        } else if (normalized.contains("oracle")) {
            return new OracleDialect();
        }

        throw new DataAccessDialectException("Unsupported database product: " + databaseName +
                ". Register a custom DatabaseDialect implementation via DialectResolver.");
    }
}
