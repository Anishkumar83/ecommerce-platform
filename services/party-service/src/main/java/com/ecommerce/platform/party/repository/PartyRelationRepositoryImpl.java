package com.ecommerce.platform.party.repository;

import com.ecommerce.platform.data.jdbc.query.JdbcQueryExecutor;
import com.ecommerce.platform.data.jdbc.update.JdbcUpdateExecutor;
import com.ecommerce.platform.data.pagination.PageRequest;
import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.data.pagination.PaginationExecutor;
import com.ecommerce.platform.party.domain.PartyRelation;
import com.ecommerce.platform.party.dto.request.PartyRelationSearchRequest;
import com.ecommerce.platform.party.exception.OptimisticLockException;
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
public class PartyRelationRepositoryImpl implements PartyRelationRepository {

    private JdbcQueryExecutor jdbcQueryExecutor;
    private JdbcUpdateExecutor jdbcUpdateExecutor;
    private PaginationExecutor paginationExecutor;

    public static final RowMapper<PartyRelation> ROW_MAPPER = (rs, rowNum) -> {
        PartyRelation r = new PartyRelation();
        r.setId(rs.getLong("id"));
        r.setReferenceId(rs.getString("reference_id"));
        r.setFromPartyId(rs.getLong("from_party_id"));
        r.setFromRoleCode(rs.getString("from_role_code"));
        r.setToPartyId(rs.getLong("to_party_id"));
        r.setToRoleCode(rs.getString("to_role_code"));
        r.setRelationCode(rs.getString("relation_code"));
        Timestamp ef = rs.getTimestamp("effective_from");
        r.setEffectiveFrom(ef != null ? ef.toInstant() : null);
        Timestamp et = rs.getTimestamp("effective_to");
        r.setEffectiveTo(et != null ? et.toInstant() : null);
        r.setMetadata(rs.getString("metadata"));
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
    public PartyRelation save(PartyRelation relation) {
        String sql = "INSERT INTO party_mgmt.party_relation (reference_id, from_party_id, from_role_code, " +
                "to_party_id, to_role_code, relation_code, effective_from, effective_to, metadata, " +
                "status_code, active_code, version, created_at, updated_at, created_by, updated_by) " +
                "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?::jsonb, ?, ?, ?, ?, ?, ?, ?) RETURNING id";

        Instant now = Instant.now();
        if (relation.getCreatedAt() == null) relation.setCreatedAt(now);
        if (relation.getUpdatedAt() == null) relation.setUpdatedAt(now);
        if (relation.getEffectiveFrom() == null) relation.setEffectiveFrom(now);
        if (relation.getVersion() == null) relation.setVersion(0L);
        if (relation.getStatusCode() == null) relation.setStatusCode("ACTIVE");
        if (relation.getActiveCode() == null) relation.setActiveCode("ACTV");
        if (relation.getCreatedBy() == null) relation.setCreatedBy("SYSTEM");
        if (relation.getUpdatedBy() == null) relation.setUpdatedBy("SYSTEM");

        Long id = jdbcQueryExecutor.queryForObject(
                sql,
                (rs, rowNum) -> rs.getLong(1),
                relation.getReferenceId(),
                relation.getFromPartyId(),
                relation.getFromRoleCode(),
                relation.getToPartyId(),
                relation.getToRoleCode(),
                relation.getRelationCode(),
                Timestamp.from(relation.getEffectiveFrom()),
                relation.getEffectiveTo() != null ? Timestamp.from(relation.getEffectiveTo()) : null,
                relation.getMetadata(),
                relation.getStatusCode(),
                relation.getActiveCode(),
                relation.getVersion(),
                Timestamp.from(relation.getCreatedAt()),
                Timestamp.from(relation.getUpdatedAt()),
                relation.getCreatedBy(),
                relation.getUpdatedBy()
        );
        relation.setId(id);
        return relation;
    }

    @Override
    public int updateStatus(Long id, String statusCode, String activeCode, Long expectedVersion) {
        String sql = "UPDATE party_mgmt.party_relation SET status_code = ?, active_code = ?, version = version + 1, " +
                "updated_at = CURRENT_TIMESTAMP WHERE id = ? AND version = ?";
        return OptimisticLockException.requireUpdated(jdbcUpdateExecutor.update(sql, statusCode, activeCode, id, expectedVersion), "party relation", id);
    }

    @Override
    public int deactivate(Long id, Long expectedVersion) {
        String sql = "UPDATE party_mgmt.party_relation SET status_code = 'INACTIVE', active_code = 'INACTV', " +
                "effective_to = GREATEST(CURRENT_TIMESTAMP, effective_from), version = version + 1, updated_at = CURRENT_TIMESTAMP " +
                "WHERE id = ? AND version = ?";
        return OptimisticLockException.requireUpdated(jdbcUpdateExecutor.update(sql, id, expectedVersion), "party relation", id);
    }

    @Override
    public Optional<PartyRelation> findById(Long id) {
        String sql = "SELECT * FROM party_mgmt.party_relation WHERE id = ?";
        return jdbcQueryExecutor.queryForOptional(sql, ROW_MAPPER, id);
    }

    @Override
    public Optional<PartyRelation> findByReferenceId(String referenceId) {
        String sql = "SELECT * FROM party_mgmt.party_relation WHERE reference_id = ?";
        return jdbcQueryExecutor.queryForOptional(sql, ROW_MAPPER, referenceId);
    }

    @Override
    public Optional<PartyRelation> findActiveRelationship(Long fromPartyId, String fromRoleCode,
                                                          Long toPartyId, String toRoleCode,
                                                          String relationCode) {
        String sql = "SELECT * FROM party_mgmt.party_relation WHERE from_party_id = ? AND from_role_code = ? " +
                "AND to_party_id = ? AND to_role_code = ? AND relation_code = ? AND active_code = 'ACTV' " +
                "AND (effective_to IS NULL OR effective_to > CURRENT_TIMESTAMP)";
        return jdbcQueryExecutor.queryForOptional(sql, ROW_MAPPER, fromPartyId, fromRoleCode, toPartyId, toRoleCode, relationCode);
    }

    @Override
    public List<PartyRelation> findByFromPartyId(Long fromPartyId) {
        String sql = "SELECT * FROM party_mgmt.party_relation WHERE from_party_id = ? ORDER BY id DESC";
        return jdbcQueryExecutor.queryForList(sql, ROW_MAPPER, fromPartyId);
    }

    @Override
    public List<PartyRelation> findByToPartyId(Long toPartyId) {
        String sql = "SELECT * FROM party_mgmt.party_relation WHERE to_party_id = ? ORDER BY id DESC";
        return jdbcQueryExecutor.queryForList(sql, ROW_MAPPER, toPartyId);
    }

    @Override
    public PageResult<PartyRelation> search(PartyRelationSearchRequest request, Long partyId) {
        StringBuilder sql = new StringBuilder("SELECT * FROM party_mgmt.party_relation WHERE 1=1");
        List<Object> params = new ArrayList<>();

        if (partyId != null) {
            sql.append(" AND (from_party_id = ? OR to_party_id = ?)");
            params.add(partyId);
            params.add(partyId);
        }
        if (request.getRoleCode() != null && !request.getRoleCode().isBlank()) {
            sql.append(" AND (from_role_code = ? OR to_role_code = ?)");
            params.add(request.getRoleCode());
            params.add(request.getRoleCode());
        }
        if (request.getRelationCode() != null && !request.getRelationCode().isBlank()) {
            sql.append(" AND relation_code = ?");
            params.add(request.getRelationCode());
        }
        if (request.getStatusCode() != null && !request.getStatusCode().isBlank()) {
            sql.append(" AND status_code = ?");
            params.add(request.getStatusCode());
        }
        if (request.getActiveCode() != null && !request.getActiveCode().isBlank()) {
            sql.append(" AND active_code = ?");
            params.add(request.getActiveCode());
        }

        sql.append(" ORDER BY id DESC");
        PageRequest pageRequest = PageRequest.of(request.getPage(), request.getSize());
        return paginationExecutor.paginate(sql.toString(), pageRequest, ROW_MAPPER, params.toArray());
    }
}
