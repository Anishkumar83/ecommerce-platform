package com.ecommerce.platform.identity.repository;

import com.ecommerce.platform.data.jdbc.query.JdbcQueryExecutor;
import com.ecommerce.platform.data.jdbc.update.JdbcUpdateExecutor;
import com.ecommerce.platform.data.pagination.PageRequest;
import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.data.pagination.PaginationExecutor;
import com.ecommerce.platform.identity.domain.IamUser;
import com.ecommerce.platform.identity.exception.OptimisticLockException;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.jdbc.core.RowMapper;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Setter
@NoArgsConstructor
public class UserRepositoryImpl implements UserRepository {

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

    @Override
    public IamUser save(IamUser user) {
        String sql = "INSERT INTO identity.iam_user (reference_id, username, email, password_hash, status_code, active_code, " +
                "email_verified, last_login_at, failed_login_count, locked_until, version, created_at, updated_at) " +
                "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id";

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

        Long id = jdbcQueryExecutor.queryForObject(sql, (rs, rowNum) -> rs.getLong(1),
                user.getReferenceId(),
                user.getUsername(),
                user.getEmail(),
                user.getPasswordHash(),
                user.getStatusCode() != null ? user.getStatusCode() : "ACTIVE",
                user.getActiveCode() != null ? user.getActiveCode() : "ACTV",
                user.isEmailVerified(),
                user.getLastLoginAt() != null ? Timestamp.from(user.getLastLoginAt()) : null,
                user.getFailedLoginCount(),
                user.getLockedUntil() != null ? Timestamp.from(user.getLockedUntil()) : null,
                user.getVersion(),
                Timestamp.from(user.getCreatedAt()),
                Timestamp.from(user.getUpdatedAt())
        );

        user.setId(id);
        return user;
    }

    @Override
    public int update(IamUser user) {
        String sql = "UPDATE identity.iam_user SET username = ?, email = ?, status_code = ?, active_code = ?, " +
                "email_verified = ?, version = version + 1, updated_at = ? " +
                "WHERE id = ? AND version = ?";

        Instant now = Instant.now();
        int updated = jdbcUpdateExecutor.update(sql,
                user.getUsername(),
                user.getEmail(),
                user.getStatusCode(),
                user.getActiveCode(),
                user.isEmailVerified(),
                Timestamp.from(now),
                user.getId(),
                user.getVersion()
        );

        if (updated == 0) {
            throw new OptimisticLockException("Concurrent modification detected for user ID: " + user.getId());
        }

        user.setVersion(user.getVersion() + 1);
        user.setUpdatedAt(now);
        return updated;
    }

    @Override
    public Optional<IamUser> findById(Long id) {
        String sql = "SELECT * FROM identity.iam_user WHERE id = ?";
        return jdbcQueryExecutor.queryForOptional(sql, ROW_MAPPER, id);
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
    public PageResult<IamUser> findAll(PageRequest pageRequest, String search, String status, String active) {
        StringBuilder sql = new StringBuilder("SELECT id, reference_id, username, email, password_hash, status_code, " +
                "active_code, email_verified, last_login_at, failed_login_count, locked_until, version, created_at, updated_at " +
                "FROM identity.iam_user WHERE 1=1");
        List<Object> params = new ArrayList<>();

        if (search != null && !search.isBlank()) {
            sql.append(" AND (LOWER(username) LIKE ? OR LOWER(email) LIKE ?)");
            String pattern = "%" + search.toLowerCase().trim() + "%";
            params.add(pattern);
            params.add(pattern);
        }
        if (status != null && !status.isBlank()) {
            sql.append(" AND status_code = ?");
            params.add(status.trim());
        }
        if (active != null && !active.isBlank()) {
            sql.append(" AND active_code = ?");
            params.add(active.trim());
        }

        return paginationExecutor.paginate(sql.toString(), pageRequest, ROW_MAPPER, params.toArray());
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
