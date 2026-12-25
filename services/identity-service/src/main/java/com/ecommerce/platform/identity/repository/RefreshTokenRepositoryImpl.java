package com.ecommerce.platform.identity.repository;

import com.ecommerce.platform.data.jdbc.query.JdbcQueryExecutor;
import com.ecommerce.platform.data.jdbc.update.JdbcUpdateExecutor;
import com.ecommerce.platform.identity.domain.IamRefreshToken;
import com.ecommerce.platform.identity.util.DataSanitizer;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.jdbc.core.RowMapper;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

@Setter
@NoArgsConstructor
public class RefreshTokenRepositoryImpl implements RefreshTokenRepository {

    private JdbcQueryExecutor jdbcQueryExecutor;
    private JdbcUpdateExecutor jdbcUpdateExecutor;

    public static final RowMapper<IamRefreshToken> ROW_MAPPER = (rs, rowNum) -> {
        IamRefreshToken t = new IamRefreshToken();
        t.setId(rs.getLong("id"));
        t.setReferenceId(rs.getString("reference_id"));
        t.setUserId(rs.getLong("user_id"));
        t.setTokenHash(rs.getString("token_hash"));
        t.setDeviceId(rs.getString("device_id"));
        t.setIpAddress(rs.getString("ip_address"));
        t.setStatusCode(rs.getString("status_code"));
        t.setActiveCode(rs.getString("active_code"));
        Timestamp issuedAt = rs.getTimestamp("issued_at");
        t.setIssuedAt(issuedAt != null ? issuedAt.toInstant() : null);
        Timestamp expiresAt = rs.getTimestamp("expires_at");
        t.setExpiresAt(expiresAt != null ? expiresAt.toInstant() : null);
        Timestamp revokedAt = rs.getTimestamp("revoked_at");
        t.setRevokedAt(revokedAt != null ? revokedAt.toInstant() : null);
        Timestamp createdAt = rs.getTimestamp("created_at");
        t.setCreatedAt(createdAt != null ? createdAt.toInstant() : null);
        return t;
    };

    @Override
    public IamRefreshToken save(IamRefreshToken token) {
        String sql = "INSERT INTO identity.iam_refresh_token (reference_id, user_id, token_hash, issued_at, " +
                "expires_at, revoked_at, status_code, active_code, device_id, ip_address, created_at, updated_at) " +
                "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULLIF(?, '')::inet, ?, ?) RETURNING id";

        Instant now = Instant.now();
        if (token.getCreatedAt() == null) {
            token.setCreatedAt(now);
        }
        if (token.getIssuedAt() == null) {
            token.setIssuedAt(now);
        }
        if (token.getStatusCode() == null) {
            token.setStatusCode("ACTIVE");
        }
        if (token.getActiveCode() == null) {
            token.setActiveCode("ACTV");
        }

        Long id = jdbcQueryExecutor.queryForObject(sql, (rs, rowNum) -> rs.getLong(1),
                token.getReferenceId(),
                token.getUserId(),
                token.getTokenHash(),
                Timestamp.from(token.getIssuedAt()),
                Timestamp.from(token.getExpiresAt()),
                token.getRevokedAt() != null ? Timestamp.from(token.getRevokedAt()) : null,
                token.getStatusCode(),
                token.getActiveCode(),
                token.getDeviceId(),
                DataSanitizer.sanitizeIp(token.getIpAddress()),
                Timestamp.from(token.getCreatedAt()),
                Timestamp.from(now)
        );

        token.setId(id);
        return token;
    }

    @Override
    public Optional<IamRefreshToken> findByTokenHash(String tokenHash) {
        String sql = "SELECT * FROM identity.iam_refresh_token WHERE token_hash = ?";
        return jdbcQueryExecutor.queryForOptional(sql, ROW_MAPPER, tokenHash);
    }

    @Override
    public Optional<IamRefreshToken> findByReferenceId(String referenceId) {
        String sql = "SELECT * FROM identity.iam_refresh_token WHERE reference_id = ?";
        return jdbcQueryExecutor.queryForOptional(sql, ROW_MAPPER, referenceId);
    }

    @Override
    public List<IamRefreshToken> findActiveTokensByUserId(Long userId) {
        String sql = "SELECT * FROM identity.iam_refresh_token WHERE user_id = ? AND status_code = 'ACTIVE' AND expires_at > CURRENT_TIMESTAMP";
        return jdbcQueryExecutor.queryForList(sql, ROW_MAPPER, userId);
    }

    @Override
    public void revokeToken(String tokenHash, String replacedByTokenHash) {
        String sql = "UPDATE identity.iam_refresh_token SET status_code = 'REVOKED', active_code = 'INAC', revoked_at = ?, updated_at = ? WHERE token_hash = ?";
        Instant now = Instant.now();
        jdbcUpdateExecutor.update(sql, Timestamp.from(now), Timestamp.from(now), tokenHash);
    }

    @Override
    public void revokeAllUserTokens(Long userId) {
        String sql = "UPDATE identity.iam_refresh_token SET status_code = 'REVOKED', active_code = 'INAC', revoked_at = ?, updated_at = ? WHERE user_id = ? AND status_code = 'ACTIVE'";
        Instant now = Instant.now();
        jdbcUpdateExecutor.update(sql, Timestamp.from(now), Timestamp.from(now), userId);
    }
}
