package com.ecommerce.platform.party.repository;

import com.ecommerce.platform.data.jdbc.query.JdbcQueryExecutor;
import com.ecommerce.platform.data.jdbc.update.JdbcUpdateExecutor;
import com.ecommerce.platform.data.pagination.PageRequest;
import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.data.pagination.PaginationExecutor;
import com.ecommerce.platform.party.domain.Party;
import com.ecommerce.platform.party.dto.request.PartySearchRequest;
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
public class PartyRepositoryImpl implements PartyRepository {

    private JdbcQueryExecutor jdbcQueryExecutor;
    private JdbcUpdateExecutor jdbcUpdateExecutor;
    private PaginationExecutor paginationExecutor;

    public static final RowMapper<Party> ROW_MAPPER = (rs, rowNum) -> {
        Party p = new Party();
        p.setId(rs.getLong("id"));
        p.setReferenceId(rs.getString("reference_id"));
        p.setTypeCode(rs.getString("type_code"));
        p.setDisplayName(rs.getString("display_name"));
        p.setLegalName(rs.getString("legal_name"));
        p.setStatusCode(rs.getString("status_code"));
        p.setActiveCode(rs.getString("active_code"));
        p.setKycStatus(rs.getString("kyc_status"));
        p.setWorkflowStep(rs.getString("workflow_step"));
        p.setVersion(rs.getLong("version"));
        Timestamp ca = rs.getTimestamp("created_at");
        p.setCreatedAt(ca != null ? ca.toInstant() : null);
        Timestamp ua = rs.getTimestamp("updated_at");
        p.setUpdatedAt(ua != null ? ua.toInstant() : null);
        p.setCreatedBy(rs.getString("created_by"));
        p.setUpdatedBy(rs.getString("updated_by"));
        return p;
    };

    @Override
    public Party save(Party party) {
        String sql = "INSERT INTO party_mgmt.party (reference_id, type_code, display_name, legal_name, " +
                "status_code, active_code, kyc_status, workflow_step, version, created_at, updated_at, created_by, updated_by) " +
                "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id";

        Instant now = Instant.now();
        if (party.getCreatedAt() == null) party.setCreatedAt(now);
        if (party.getUpdatedAt() == null) party.setUpdatedAt(now);
        if (party.getVersion() == null) party.setVersion(0L);
        if (party.getStatusCode() == null) party.setStatusCode("DRAFT");
        if (party.getActiveCode() == null) party.setActiveCode("ACTV");
        if (party.getKycStatus() == null) party.setKycStatus("PENDING");
        if (party.getWorkflowStep() == null) party.setWorkflowStep("BASIC_INFO");
        if (party.getCreatedBy() == null) party.setCreatedBy("SYSTEM");
        if (party.getUpdatedBy() == null) party.setUpdatedBy("SYSTEM");

        Long id = jdbcQueryExecutor.queryForObject(
                sql,
                (rs, rowNum) -> rs.getLong(1),
                party.getReferenceId(),
                party.getTypeCode(),
                party.getDisplayName(),
                party.getLegalName(),
                party.getStatusCode(),
                party.getActiveCode(),
                party.getKycStatus(),
                party.getWorkflowStep(),
                party.getVersion(),
                Timestamp.from(party.getCreatedAt()),
                Timestamp.from(party.getUpdatedAt()),
                party.getCreatedBy(),
                party.getUpdatedBy()
        );
        party.setId(id);
        return party;
    }

    @Override
    public int update(Party party) {
        String sql = "UPDATE party_mgmt.party SET display_name = ?, legal_name = ?, version = version + 1, " +
                "updated_at = ?, updated_by = ? WHERE id = ? AND version = ?";
        Instant now = Instant.now();
        party.setUpdatedAt(now);
        return jdbcUpdateExecutor.update(sql,
                party.getDisplayName(),
                party.getLegalName(),
                Timestamp.from(now),
                party.getUpdatedBy(),
                party.getId(),
                party.getVersion()
        );
    }

    @Override
    public int updateStatus(Long id, String statusCode, String activeCode, Long expectedVersion) {
        String sql = "UPDATE party_mgmt.party SET status_code = ?, active_code = ?, version = version + 1, " +
                "updated_at = CURRENT_TIMESTAMP WHERE id = ? AND version = ?";
        return jdbcUpdateExecutor.update(sql, statusCode, activeCode, id, expectedVersion);
    }

    @Override
    public int updateWorkflowStep(Long id, String workflowStep, String kycStatus, Long expectedVersion) {
        String sql = "UPDATE party_mgmt.party SET workflow_step = ?, kyc_status = ?, version = version + 1, " +
                "updated_at = CURRENT_TIMESTAMP WHERE id = ? AND version = ?";
        return jdbcUpdateExecutor.update(sql, workflowStep, kycStatus, id, expectedVersion);
    }

    @Override
    public Optional<Party> findById(Long id) {
        String sql = "SELECT * FROM party_mgmt.party WHERE id = ?";
        return jdbcQueryExecutor.queryForOptional(sql, ROW_MAPPER, id);
    }

    @Override
    public Optional<Party> findByReferenceId(String referenceId) {
        String sql = "SELECT * FROM party_mgmt.party WHERE reference_id = ?";
        return jdbcQueryExecutor.queryForOptional(sql, ROW_MAPPER, referenceId);
    }

    @Override
    public boolean existsByReferenceId(String referenceId) {
        String sql = "SELECT COUNT(1) FROM party_mgmt.party WHERE reference_id = ?";
        Long count = jdbcQueryExecutor.queryForObject(sql, (rs, rowNum) -> rs.getLong(1), referenceId);
        return count != null && count > 0;
    }

    @Override
    public PageResult<Party> search(PartySearchRequest searchRequest) {
        StringBuilder sql = new StringBuilder("SELECT * FROM party_mgmt.party WHERE 1=1");
        List<Object> params = new ArrayList<>();

        if (searchRequest.getQuery() != null && !searchRequest.getQuery().isBlank()) {
            sql.append(" AND (display_name ILIKE ? OR legal_name ILIKE ? OR reference_id ILIKE ?)");
            String pattern = "%" + searchRequest.getQuery().trim() + "%";
            params.add(pattern);
            params.add(pattern);
            params.add(pattern);
        }
        if (searchRequest.getTypeCode() != null && !searchRequest.getTypeCode().isBlank()) {
            sql.append(" AND type_code = ?");
            params.add(searchRequest.getTypeCode());
        }
        if (searchRequest.getStatusCode() != null && !searchRequest.getStatusCode().isBlank()) {
            sql.append(" AND status_code = ?");
            params.add(searchRequest.getStatusCode());
        }
        if (searchRequest.getActiveCode() != null && !searchRequest.getActiveCode().isBlank()) {
            sql.append(" AND active_code = ?");
            params.add(searchRequest.getActiveCode());
        }
        if (searchRequest.getKycStatus() != null && !searchRequest.getKycStatus().isBlank()) {
            sql.append(" AND kyc_status = ?");
            params.add(searchRequest.getKycStatus());
        }
        if (searchRequest.getRoleCode() != null && !searchRequest.getRoleCode().isBlank()) {
            sql.append(" AND id IN (SELECT party_id FROM party_mgmt.party_role WHERE role_code = ? AND active_code = 'ACTV')");
            params.add(searchRequest.getRoleCode());
        }
        if (searchRequest.getLinkedPartyReferenceId() != null && !searchRequest.getLinkedPartyReferenceId().isBlank()) {
            sql.append(" AND (reference_id = ? OR id IN (" +
                    "SELECT to_party_id FROM party_mgmt.party_relation WHERE from_party_id = (SELECT id FROM party_mgmt.party WHERE reference_id = ?) AND active_code = 'ACTV' " +
                    "UNION " +
                    "SELECT from_party_id FROM party_mgmt.party_relation WHERE to_party_id = (SELECT id FROM party_mgmt.party WHERE reference_id = ?) AND active_code = 'ACTV'" +
                    "))");
            String ref = searchRequest.getLinkedPartyReferenceId().trim();
            params.add(ref);
            params.add(ref);
            params.add(ref);
        }

        sql.append(" ORDER BY id DESC");

        PageRequest pageRequest = PageRequest.of(searchRequest.getPage(), searchRequest.getSize());
        return paginationExecutor.paginate(sql.toString(), pageRequest, ROW_MAPPER, params.toArray());
    }

    @Override
    public long countTotalParties() {
        return jdbcQueryExecutor.queryForObject("SELECT COUNT(1) FROM party_mgmt.party", (rs, rowNum) -> rs.getLong(1));
    }

    @Override
    public long countByTypeCode(String typeCode) {
        return jdbcQueryExecutor.queryForObject("SELECT COUNT(1) FROM party_mgmt.party WHERE type_code = ?", (rs, rowNum) -> rs.getLong(1), typeCode);
    }

    @Override
    public long countByStatusCode(String statusCode) {
        return jdbcQueryExecutor.queryForObject("SELECT COUNT(1) FROM party_mgmt.party WHERE status_code = ?", (rs, rowNum) -> rs.getLong(1), statusCode);
    }

    @Override
    public long countByActiveCode(String activeCode) {
        return jdbcQueryExecutor.queryForObject("SELECT COUNT(1) FROM party_mgmt.party WHERE active_code = ?", (rs, rowNum) -> rs.getLong(1), activeCode);
    }
}
