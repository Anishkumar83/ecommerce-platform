package com.ecommerce.platform.party.repository;

import com.ecommerce.platform.data.jdbc.query.JdbcQueryExecutor;
import com.ecommerce.platform.data.jdbc.update.JdbcUpdateExecutor;
import com.ecommerce.platform.party.domain.PartyRole;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.jdbc.core.RowMapper;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Setter
@NoArgsConstructor
public class PartyRoleRepositoryImpl implements PartyRoleRepository {

    private JdbcQueryExecutor jdbcQueryExecutor;
    private JdbcUpdateExecutor jdbcUpdateExecutor;

    public static final RowMapper<PartyRole> ROW_MAPPER = (rs, rowNum) -> {
        PartyRole r = new PartyRole();
        r.setId(rs.getLong("id"));
        r.setReferenceId(rs.getString("reference_id"));
        r.setPartyId(rs.getLong("party_id"));
        r.setRoleCode(rs.getString("role_code"));
        r.setStatusCode(rs.getString("status_code"));
        r.setActiveCode(rs.getString("active_code"));
        r.setVersion(rs.getLong("version"));
        Timestamp ca = rs.getTimestamp("created_at");
        r.setCreatedAt(ca != null ? ca.toInstant() : null);
        Timestamp ua = rs.getTimestamp("updated_at");
        r.setUpdatedAt(ua != null ? ua.toInstant() : null);
        r.setCreatedBy(rs.getString("created_by"));
        r.setUpdatedBy(rs.getString("updated_by"));
        return r;
    };

    @Override
    public PartyRole save(PartyRole partyRole) {
        String sql = "INSERT INTO party_mgmt.party_role (reference_id, party_id, role_code, status_code, active_code, " +
                "version, created_at, updated_at, created_by, updated_by) " +
                "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id";

        Instant now = Instant.now();
        if (partyRole.getCreatedAt() == null) partyRole.setCreatedAt(now);
        if (partyRole.getUpdatedAt() == null) partyRole.setUpdatedAt(now);
        if (partyRole.getVersion() == null) partyRole.setVersion(0L);
        if (partyRole.getStatusCode() == null) partyRole.setStatusCode("ACTIVE");
        if (partyRole.getActiveCode() == null) partyRole.setActiveCode("ACTV");
        if (partyRole.getCreatedBy() == null) partyRole.setCreatedBy("SYSTEM");
        if (partyRole.getUpdatedBy() == null) partyRole.setUpdatedBy("SYSTEM");

        Long id = jdbcQueryExecutor.queryForObject(
                sql,
                (rs, rowNum) -> rs.getLong(1),
                partyRole.getReferenceId(),
                partyRole.getPartyId(),
                partyRole.getRoleCode(),
                partyRole.getStatusCode(),
                partyRole.getActiveCode(),
                partyRole.getVersion(),
                Timestamp.from(partyRole.getCreatedAt()),
                Timestamp.from(partyRole.getUpdatedAt()),
                partyRole.getCreatedBy(),
                partyRole.getUpdatedBy()
        );
        partyRole.setId(id);
        return partyRole;
    }

    @Override
    public int updateStatus(Long id, String statusCode, String activeCode, Long expectedVersion) {
        String sql = "UPDATE party_mgmt.party_role SET status_code = ?, active_code = ?, version = version + 1, " +
                "updated_at = CURRENT_TIMESTAMP WHERE id = ? AND version = ?";
        return jdbcUpdateExecutor.update(sql, statusCode, activeCode, id, expectedVersion);
    }

    @Override
    public Optional<PartyRole> findById(Long id) {
        String sql = "SELECT * FROM party_mgmt.party_role WHERE id = ?";
        return jdbcQueryExecutor.queryForOptional(sql, ROW_MAPPER, id);
    }

    @Override
    public Optional<PartyRole> findByReferenceId(String referenceId) {
        String sql = "SELECT * FROM party_mgmt.party_role WHERE reference_id = ?";
        return jdbcQueryExecutor.queryForOptional(sql, ROW_MAPPER, referenceId);
    }

    @Override
    public Optional<PartyRole> findByPartyIdAndRoleCode(Long partyId, String roleCode) {
        String sql = "SELECT * FROM party_mgmt.party_role WHERE party_id = ? AND role_code = ?";
        return jdbcQueryExecutor.queryForOptional(sql, ROW_MAPPER, partyId, roleCode);
    }

    @Override
    public List<PartyRole> findByPartyId(Long partyId) {
        String sql = "SELECT * FROM party_mgmt.party_role WHERE party_id = ? ORDER BY id ASC";
        return jdbcQueryExecutor.queryForList(sql, ROW_MAPPER, partyId);
    }

    @Override
    public List<PartyRole> findActiveByPartyId(Long partyId) {
        String sql = "SELECT * FROM party_mgmt.party_role WHERE party_id = ? AND active_code = 'ACTV' ORDER BY id ASC";
        return jdbcQueryExecutor.queryForList(sql, ROW_MAPPER, partyId);
    }

    @Override
    public boolean hasActiveRole(Long partyId, String roleCode) {
        String sql = "SELECT COUNT(1) FROM party_mgmt.party_role WHERE party_id = ? AND role_code = ? AND active_code = 'ACTV'";
        Long count = jdbcQueryExecutor.queryForObject(sql, (rs, rowNum) -> rs.getLong(1), partyId, roleCode);
        return count != null && count > 0;
    }

    @Override
    public Map<String, Long> getRoleDistribution() {
        String sql = "SELECT role_code, COUNT(1) as cnt FROM party_mgmt.party_role WHERE active_code = 'ACTV' GROUP BY role_code";
        List<Map<String, Object>> rows = jdbcQueryExecutor.queryForList(sql);
        Map<String, Long> distribution = new HashMap<>();
        for (Map<String, Object> row : rows) {
            String role = (String) row.get("role_code");
            Number cnt = (Number) row.get("cnt");
            distribution.put(role, cnt != null ? cnt.longValue() : 0L);
        }
        return distribution;
    }
}
