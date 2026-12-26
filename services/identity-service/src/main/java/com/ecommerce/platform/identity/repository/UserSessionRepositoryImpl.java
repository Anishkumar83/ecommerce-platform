package com.ecommerce.platform.identity.repository;

import com.ecommerce.platform.data.jdbc.query.JdbcQueryExecutor;
import com.ecommerce.platform.data.jdbc.update.JdbcUpdateExecutor;
import com.ecommerce.platform.data.pagination.PageRequest;
import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.data.pagination.PaginationExecutor;
import com.ecommerce.platform.identity.domain.IamUserSession;
import com.ecommerce.platform.identity.util.DataSanitizer;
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
public class UserSessionRepositoryImpl implements UserSessionRepository {

    private JdbcQueryExecutor jdbcQueryExecutor;
    private JdbcUpdateExecutor jdbcUpdateExecutor;
    private PaginationExecutor paginationExecutor;

    public static final RowMapper<IamUserSession> ROW_MAPPER = (rs, rowNum) -> {
        IamUserSession s = new IamUserSession();
        s.setId(rs.getLong("id"));
        s.setReferenceId(rs.getString("reference_id"));
        s.setUserId(rs.getLong("user_id"));
        s.setRefreshTokenReferenceId(rs.getString("refresh_token_reference_id"));
        s.setDeviceId(rs.getString("device_id"));
        s.setDeviceType(rs.getString("device_type"));
        s.setIpAddress(rs.getString("ip_address"));
        s.setUserAgent(rs.getString("user_agent"));
        Timestamp loginAt = rs.getTimestamp("login_at");
        s.setLoginAt(loginAt != null ? loginAt.toInstant() : null);
        Timestamp lastActivityAt = rs.getTimestamp("last_activity_at");
        s.setLastActivityAt(lastActivityAt != null ? lastActivityAt.toInstant() : null);
        Timestamp logoutAt = rs.getTimestamp("logout_at");
        s.setLogoutAt(logoutAt != null ? logoutAt.toInstant() : null);
        Timestamp expiresAt = rs.getTimestamp("expires_at");
        s.setExpiresAt(expiresAt != null ? expiresAt.toInstant() : null);
        s.setStatusCode(rs.getString("status_code"));
        s.setActiveCode(rs.getString("active_code"));
        s.setVersion(rs.getLong("version"));
        Timestamp createdAt = rs.getTimestamp("created_at");
        s.setCreatedAt(createdAt != null ? createdAt.toInstant() : null);
        Timestamp updatedAt = rs.getTimestamp("updated_at");
        s.setUpdatedAt(updatedAt != null ? updatedAt.toInstant() : null);
        return s;
    };

    @Override
    public IamUserSession save(IamUserSession session) {
        String sql = "INSERT INTO identity.iam_user_session (reference_id, user_id, refresh_token_reference_id, " +
                "device_id, device_type, ip_address, user_agent, login_at, last_activity_at, expires_at, " +
                "status_code, active_code, version, created_at, updated_at) " +
                "VALUES (?, ?, ?, ?, ?, NULLIF(?, '')::inet, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id";

        Instant now = Instant.now();
        if (session.getCreatedAt() == null) {
            session.setCreatedAt(now);
        }
        if (session.getLoginAt() == null) {
            session.setLoginAt(now);
        }
        if (session.getLastActivityAt() == null) {
            session.setLastActivityAt(now);
        }
        if (session.getStatusCode() == null) {
            session.setStatusCode("ACTIVE");
        }
        if (session.getActiveCode() == null) {
            session.setActiveCode("ACTV");
        }
        if (session.getVersion() == null) {
            session.setVersion(0L);
        }

        Long id = jdbcQueryExecutor.queryForObject(sql, (rs, rowNum) -> rs.getLong(1),
                session.getReferenceId(),
                session.getUserId(),
                session.getRefreshTokenReferenceId(),
                session.getDeviceId(),
                session.getDeviceType(),
                DataSanitizer.sanitizeIp(session.getIpAddress()),
                session.getUserAgent(),
                Timestamp.from(session.getLoginAt()),
                Timestamp.from(session.getLastActivityAt()),
                Timestamp.from(session.getExpiresAt()),
                session.getStatusCode(),
                session.getActiveCode(),
                session.getVersion(),
                Timestamp.from(session.getCreatedAt()),
                Timestamp.from(now)
        );

        session.setId(id);
        return session;
    }

    @Override
    public Optional<IamUserSession> findByReferenceId(String referenceId) {
        String sql = "SELECT * FROM identity.iam_user_session WHERE reference_id = ?";
        return jdbcQueryExecutor.queryForOptional(sql, ROW_MAPPER, referenceId);
    }

    @Override
    public Optional<IamUserSession> findBySessionTokenHash(String sessionTokenHash) {
        String sql = "SELECT * FROM identity.iam_user_session WHERE refresh_token_reference_id = ?";
        return jdbcQueryExecutor.queryForOptional(sql, ROW_MAPPER, sessionTokenHash);
    }

    @Override
    public PageResult<IamUserSession> findByUserId(Long userId, PageRequest pageRequest, Boolean activeOnly) {
        StringBuilder sql = new StringBuilder("SELECT * FROM identity.iam_user_session WHERE user_id = ?");
        List<Object> params = new ArrayList<>();
        params.add(userId);

        if (Boolean.TRUE.equals(activeOnly)) {
            sql.append(" AND status_code = 'ACTIVE' AND expires_at > CURRENT_TIMESTAMP");
        }

        sql.append(" ORDER BY id DESC");
        return paginationExecutor.paginate(sql.toString(), pageRequest, ROW_MAPPER, params.toArray());
    }

    @Override
    public PageResult<IamUserSession> findByUserReferenceId(String userReferenceId, PageRequest pageRequest, Boolean activeOnly) {
        StringBuilder sql = new StringBuilder("SELECT s.* FROM identity.iam_user_session s " +
                "INNER JOIN identity.iam_user u ON s.user_id = u.id " +
                "WHERE u.reference_id = ?");
        List<Object> params = new ArrayList<>();
        params.add(userReferenceId);

        if (Boolean.TRUE.equals(activeOnly)) {
            sql.append(" AND s.status_code = 'ACTIVE' AND s.expires_at > CURRENT_TIMESTAMP");
        }

        sql.append(" ORDER BY id DESC");
        return paginationExecutor.paginate(sql.toString(), pageRequest, ROW_MAPPER, params.toArray());
    }

    @Override
    public void touchSession(String sessionTokenHash, Instant lastAccessedAt) {
        String sql = "UPDATE identity.iam_user_session SET last_activity_at = ?, updated_at = ? WHERE refresh_token_reference_id = ? AND status_code = 'ACTIVE'";
        Instant now = Instant.now();
        jdbcUpdateExecutor.update(sql, Timestamp.from(lastAccessedAt), Timestamp.from(now), sessionTokenHash);
    }

    @Override
    public void revokeSession(String referenceId) {
        String sql = "UPDATE identity.iam_user_session SET status_code = 'REVOKED', active_code = 'INAC', logout_at = ?, updated_at = ? WHERE reference_id = ? AND status_code = 'ACTIVE'";
        Instant now = Instant.now();
        jdbcUpdateExecutor.update(sql, Timestamp.from(now), Timestamp.from(now), referenceId);
    }

    @Override
    public void revokeAllUserSessions(Long userId) {
        String sql = "UPDATE identity.iam_user_session SET status_code = 'REVOKED', active_code = 'INAC', logout_at = ?, updated_at = ? WHERE user_id = ? AND status_code = 'ACTIVE'";
        Instant now = Instant.now();
        jdbcUpdateExecutor.update(sql, Timestamp.from(now), Timestamp.from(now), userId);
    }
}
