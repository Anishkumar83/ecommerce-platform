package com.ecommerce.platform.identity.repository;

import com.ecommerce.platform.data.exception.DataAccessOptimisticLockException;
import com.ecommerce.platform.data.filter.FieldWhitelist;
import com.ecommerce.platform.data.filter.FilterCriteria;
import com.ecommerce.platform.data.filter.FilterEngine;
import com.ecommerce.platform.data.filter.FilterGroup;
import com.ecommerce.platform.data.filter.FilterResult;
import com.ecommerce.platform.data.jdbc.crud.CrudExecutor;
import com.ecommerce.platform.data.jdbc.crud.TableMetadata;
import com.ecommerce.platform.data.jdbc.query.JdbcQueryExecutor;
import com.ecommerce.platform.data.jdbc.update.JdbcUpdateExecutor;
import com.ecommerce.platform.data.pagination.PageRequest;
import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.data.pagination.PaginationExecutor;
import com.ecommerce.platform.data.support.Timestamps;
import com.ecommerce.platform.identity.domain.IamUser;
import com.ecommerce.platform.identity.exception.OptimisticLockException;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.jdbc.core.RowMapper;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

@Setter
@NoArgsConstructor
public class UserRepositoryImpl implements UserRepository {

    private static final FilterEngine FILTER_ENGINE = new FilterEngine();
    private static final FieldWhitelist SEARCH_FIELDS = FieldWhitelist.of(
            "active_code", "email", "status_code", "username");

    private CrudExecutor<IamUser, Long> crudExecutor;
    private JdbcQueryExecutor jdbcQueryExecutor;
    private JdbcUpdateExecutor jdbcUpdateExecutor;
    private PaginationExecutor paginationExecutor;

    public static final RowMapper<IamUser> ROW_MAPPER = (rs, rowNum) -> {
        IamUser u = new IamUser();
        u.setId(rs.getLong("id"));
        u.setReferenceId(rs.getString("reference_id"));
        u.setUsername(rs.getString("username"));
        u.setEmail(rs.getString("email"));
        u.setPasswordHash(rs.getString("password_hash"));
        u.setStatusCode(rs.getString("status_code"));
        u.setActiveCode(rs.getString("active_code"));
        u.setEmailVerified(rs.getBoolean("email_verified"));
        Timestamp lastLogin = rs.getTimestamp("last_login_at");
        u.setLastLoginAt(lastLogin != null ? lastLogin.toInstant() : null);
        u.setFailedLoginCount(rs.getInt("failed_login_count"));
        Timestamp lockedUntil = rs.getTimestamp("locked_until");
        u.setLockedUntil(lockedUntil != null ? lockedUntil.toInstant() : null);
        u.setVersion(rs.getLong("version"));
        Timestamp createdAt = rs.getTimestamp("created_at");
        u.setCreatedAt(createdAt != null ? createdAt.toInstant() : null);
        Timestamp updatedAt = rs.getTimestamp("updated_at");
        u.setUpdatedAt(updatedAt != null ? updatedAt.toInstant() : null);
        return u;
    };

    private static final TableMetadata<IamUser, Long> INSERT_METADATA = TableMetadata.<IamUser, Long>builder()
            .tableName("identity.iam_user")
            .idExtractor(IamUser::getId)
            .versionColumnName("version")
            .versionExtractor(IamUser::getVersion)
            .columnExtractor(UserRepositoryImpl::insertColumns)
            .rowMapper(ROW_MAPPER)
            .build();

    // Only caller-editable columns: anything else on a possibly stale entity must not be written back.
    private static final TableMetadata<IamUser, Long> UPDATE_METADATA = TableMetadata.<IamUser, Long>builder()
            .tableName("identity.iam_user")
            .idExtractor(IamUser::getId)
            .versionColumnName("version")
            .versionExtractor(IamUser::getVersion)
            .columnExtractor(UserRepositoryImpl::updateColumns)
            .rowMapper(ROW_MAPPER)
            .build();

    private static Map<String, Object> insertColumns(IamUser user) {
        Map<String, Object> columns = new HashMap<>();
        columns.put("reference_id", user.getReferenceId());
        columns.put("username", user.getUsername());
        columns.put("email", user.getEmail());
        columns.put("password_hash", user.getPasswordHash());
        columns.put("status_code", user.getStatusCode() != null ? user.getStatusCode() : "ACTIVE");
        columns.put("active_code", user.getActiveCode() != null ? user.getActiveCode() : "ACTV");
        columns.put("email_verified", user.isEmailVerified());
        columns.put("last_login_at", Timestamps.toTimestamp(user.getLastLoginAt()));
        columns.put("failed_login_count", user.getFailedLoginCount());
        columns.put("locked_until", Timestamps.toTimestamp(user.getLockedUntil()));
        columns.put("version", user.getVersion());
        columns.put("created_at", Timestamps.toTimestamp(user.getCreatedAt()));
        columns.put("updated_at", Timestamps.toTimestamp(user.getUpdatedAt()));
        return columns;
    }

    private static Map<String, Object> updateColumns(IamUser user) {
        Map<String, Object> columns = new HashMap<>();
        columns.put("username", user.getUsername());
        columns.put("email", user.getEmail());
        columns.put("status_code", user.getStatusCode() != null ? user.getStatusCode() : "ACTIVE");
        columns.put("active_code", user.getActiveCode() != null ? user.getActiveCode() : "ACTV");
        columns.put("email_verified", user.isEmailVerified());
        columns.put("updated_at", Timestamps.toTimestamp(user.getUpdatedAt()));
        return columns;
    }

    @Override
    public IamUser save(IamUser user) {
        Instant now = Instant.now();
        if (user.getCreatedAt() == null) {
            user.setCreatedAt(now);
        }
        if (user.getUpdatedAt() == null) {
            user.setUpdatedAt(now);
        }
        if (user.getVersion() == null) {
            user.setVersion(0L);
        }

        user.setId(crudExecutor.create(user, INSERT_METADATA));
        return user;
    }

    @Override
    public int update(IamUser user) {
        Instant now = Instant.now();
        user.setUpdatedAt(now);
        int updated;
        try {
            updated = crudExecutor.update(user, UPDATE_METADATA, true);
        } catch (DataAccessOptimisticLockException ex) {
            throw new OptimisticLockException("Concurrent modification detected for user ID: " + user.getId());
        }
        user.setVersion(user.getVersion() + 1);
        return updated;
    }

    @Override
    public Optional<IamUser> findById(Long id) {
        return crudExecutor.findById(id, INSERT_METADATA);
    }

    @Override
    public Optional<IamUser> findByReferenceId(String referenceId) {
        String sql = "SELECT * FROM identity.iam_user WHERE reference_id = ?";
        return jdbcQueryExecutor.queryForOptional(sql, ROW_MAPPER, referenceId);
    }

    @Override
    public Optional<IamUser> findByUsername(String username) {
        String sql = "SELECT * FROM identity.iam_user WHERE username = ?";
        return jdbcQueryExecutor.queryForOptional(sql, ROW_MAPPER, username);
    }

    @Override
    public Optional<IamUser> findByEmail(String email) {
        String sql = "SELECT * FROM identity.iam_user WHERE email = ?";
        return jdbcQueryExecutor.queryForOptional(sql, ROW_MAPPER, email);
    }

    @Override
    public Optional<IamUser> findByUsernameOrEmail(String identifier) {
        String sql = "SELECT * FROM identity.iam_user WHERE username = ? OR email = ?";
        return jdbcQueryExecutor.queryForOptional(sql, ROW_MAPPER, identifier, identifier);
    }

    @Override
    public boolean existsByUsername(String username) {
        String sql = "SELECT COUNT(*) FROM identity.iam_user WHERE username = ?";
        Long count = jdbcQueryExecutor.queryForObject(sql, (rs, rowNum) -> rs.getLong(1), username);
        return count != null && count > 0;
    }

    @Override
    public boolean existsByEmail(String email) {
        String sql = "SELECT COUNT(*) FROM identity.iam_user WHERE email = ?";
        Long count = jdbcQueryExecutor.queryForObject(sql, (rs, rowNum) -> rs.getLong(1), email);
        return count != null && count > 0;
    }

    @Override
    public PageResult<IamUser> findAll(PageRequest pageRequest, String search, String status, String active, String roleCode) {
        FilterGroup.Builder filters = FilterGroup.all();
        if (search != null && !search.isBlank()) {
            String pattern = "%" + search.trim() + "%";
            filters.addGroup(FilterGroup.any(
                    FilterCriteria.likeIgnoreCase("username", pattern),
                    FilterCriteria.likeIgnoreCase("email", pattern)));
        }
        if (status != null && !status.isBlank()) {
            filters.add(FilterCriteria.eq("status_code", status.trim()));
        }
        if (active != null && !active.isBlank()) {
            filters.add(FilterCriteria.eq("active_code", active.trim()));
        }
        FilterResult filter = FILTER_ENGINE.build(filters.build(), SEARCH_FIELDS);

        if (roleCode == null || roleCode.isBlank()) {
            return paginationExecutor.paginate("SELECT * FROM identity.iam_user " + filter.whereClause() + " ORDER BY id", pageRequest, filter.parameters(), ROW_MAPPER);
        }
        Map<String, Object> parameters = new HashMap<>(filter.parameters());
        parameters.put("roleCode", roleCode.trim());
        String and = filter.whereClause().isBlank() ? " WHERE" : filter.whereClause() + " AND";
        return paginationExecutor.paginate("SELECT * FROM identity.iam_user " + and + " id IN (SELECT ur.user_id FROM identity.iam_user_role ur "
                + "JOIN identity.iam_role r ON r.id = ur.role_id WHERE r.role_code = :roleCode AND ur.active_code = 'ACTV') ORDER BY id DESC", pageRequest, parameters, ROW_MAPPER);
    }

    @Override
    public void updatePassword(Long userId, String passwordHash) {
        String sql = "UPDATE identity.iam_user SET password_hash = ?, updated_at = ? WHERE id = ?";
        jdbcUpdateExecutor.update(sql, passwordHash, Timestamp.from(Instant.now()), userId);
    }

    @Override
    public void updateLastLogin(Long userId, Instant loginTime) {
        String sql = "UPDATE identity.iam_user SET last_login_at = ?, failed_login_count = 0, locked_until = NULL, updated_at = ? WHERE id = ?";
        jdbcUpdateExecutor.update(sql, Timestamp.from(loginTime), Timestamp.from(Instant.now()), userId);
    }

    @Override
    public void incrementFailedLogin(Long userId, Instant lockedUntil) {
        String sql = "UPDATE identity.iam_user SET failed_login_count = failed_login_count + 1, locked_until = ?, updated_at = ? WHERE id = ?";
        jdbcUpdateExecutor.update(sql, lockedUntil != null ? Timestamp.from(lockedUntil) : null, Timestamp.from(Instant.now()), userId);
    }

    @Override
    public void resetFailedLogin(Long userId) {
        String sql = "UPDATE identity.iam_user SET failed_login_count = 0, locked_until = NULL, updated_at = ? WHERE id = ?";
        jdbcUpdateExecutor.update(sql, Timestamp.from(Instant.now()), userId);
    }

    @Override
    public void updateStatus(Long userId, String status) {
        String sql = "UPDATE identity.iam_user SET status_code = ?, updated_at = ? WHERE id = ?";
        jdbcUpdateExecutor.update(sql, status, Timestamp.from(Instant.now()), userId);
    }
}
