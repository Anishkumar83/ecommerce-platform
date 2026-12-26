package com.ecommerce.platform.party.repository;

import com.ecommerce.platform.data.jdbc.crud.CrudExecutor;
import com.ecommerce.platform.data.jdbc.crud.TableMetadata;
import com.ecommerce.platform.data.jdbc.query.JdbcQueryExecutor;
import com.ecommerce.platform.data.jdbc.update.JdbcUpdateExecutor;
import com.ecommerce.platform.data.support.Timestamps;
import com.ecommerce.platform.party.domain.PartyRole;
import com.ecommerce.platform.party.exception.OptimisticLockException;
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

    private CrudExecutor<PartyRole, Long> crudExecutor;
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

    private static final TableMetadata<PartyRole, Long> METADATA = TableMetadata.<PartyRole, Long>builder()
            .tableName("party_mgmt.party_role")
            .idExtractor(PartyRole::getId)
            .versionColumnName("version")
            .versionExtractor(PartyRole::getVersion)
            .columnExtractor(PartyRoleRepositoryImpl::insertColumns)
            .rowMapper(ROW_MAPPER)
            .build();

    private static Map<String, Object> insertColumns(PartyRole partyRole) {
        Map<String, Object> columns = new HashMap<>();
        columns.put("reference_id", partyRole.getReferenceId());
        columns.put("party_id", partyRole.getPartyId());
        columns.put("role_code", partyRole.getRoleCode());
        columns.put("status_code", partyRole.getStatusCode());
        columns.put("active_code", partyRole.getActiveCode());
        columns.put("version", partyRole.getVersion());
        columns.put("created_at", Timestamps.toTimestamp(partyRole.getCreatedAt()));
        columns.put("updated_at", Timestamps.toTimestamp(partyRole.getUpdatedAt()));
        columns.put("created_by", partyRole.getCreatedBy());
        columns.put("updated_by", partyRole.getUpdatedBy());
        return columns;
    }

    @Override
    public PartyRole save(PartyRole partyRole) {
        Instant now = Instant.now();
        if (partyRole.getCreatedAt() == null) partyRole.setCreatedAt(now);
        if (partyRole.getUpdatedAt() == null) partyRole.setUpdatedAt(now);
        if (partyRole.getVersion() == null) partyRole.setVersion(0L);
        if (partyRole.getStatusCode() == null) partyRole.setStatusCode("ACTIVE");
        if (partyRole.getActiveCode() == null) partyRole.setActiveCode("ACTV");
        if (partyRole.getCreatedBy() == null) partyRole.setCreatedBy("SYSTEM");
        if (partyRole.getUpdatedBy() == null) partyRole.setUpdatedBy("SYSTEM");

        partyRole.setId(crudExecutor.create(partyRole, METADATA));
        return partyRole;
    }

    @Override
    public int updateStatus(Long id, String statusCode, String activeCode, Long expectedVersion) {
        String sql = "UPDATE party_mgmt.party_role SET status_code = ?, active_code = ?, version = version + 1, " +
                "updated_at = CURRENT_TIMESTAMP WHERE id = ? AND version = ?";
        return OptimisticLockException.requireUpdated(jdbcUpdateExecutor.update(sql, statusCode, activeCode, id, expectedVersion), "party role", id);
    }

    @Override
    public Optional<PartyRole> findById(Long id) {
        return crudExecutor.findById(id, METADATA);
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
