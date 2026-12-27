package com.ecommerce.platform.party.repository;

import com.ecommerce.platform.party.dto.response.DailyPartyCount;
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
import com.ecommerce.platform.party.domain.Party;
import com.ecommerce.platform.party.dto.request.PartySearchRequest;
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
public class PartyRepositoryImpl implements PartyRepository {

    private static final FilterEngine FILTER_ENGINE = new FilterEngine();
    private static final FieldWhitelist SEARCH_FIELDS = FieldWhitelist.of(
            "active_code", "display_name", "kyc_status", "legal_name", "reference_id", "status_code", "type_code");

    private CrudExecutor<Party, Long> crudExecutor;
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

    private static final TableMetadata<Party, Long> INSERT_METADATA = TableMetadata.<Party, Long>builder()
            .tableName("party_mgmt.party")
            .idExtractor(Party::getId)
            .versionColumnName("version")
            .versionExtractor(Party::getVersion)
            .columnExtractor(PartyRepositoryImpl::insertColumns)
            .rowMapper(ROW_MAPPER)
            .build();

    // Only caller-editable columns: anything else on a possibly stale entity must not be written back.
    private static final TableMetadata<Party, Long> UPDATE_METADATA = TableMetadata.<Party, Long>builder()
            .tableName("party_mgmt.party")
            .idExtractor(Party::getId)
            .versionColumnName("version")
            .versionExtractor(Party::getVersion)
            .columnExtractor(PartyRepositoryImpl::updateColumns)
            .rowMapper(ROW_MAPPER)
            .build();

    private static Map<String, Object> insertColumns(Party party) {
        Map<String, Object> columns = new HashMap<>();
        columns.put("reference_id", party.getReferenceId());
        columns.put("type_code", party.getTypeCode());
        columns.put("display_name", party.getDisplayName());
        columns.put("legal_name", party.getLegalName());
        columns.put("status_code", party.getStatusCode());
        columns.put("active_code", party.getActiveCode());
        columns.put("kyc_status", party.getKycStatus());
        columns.put("workflow_step", party.getWorkflowStep());
        columns.put("version", party.getVersion());
        columns.put("created_at", Timestamps.toTimestamp(party.getCreatedAt()));
        columns.put("updated_at", Timestamps.toTimestamp(party.getUpdatedAt()));
        columns.put("created_by", party.getCreatedBy());
        columns.put("updated_by", party.getUpdatedBy());
        return columns;
    }

    private static Map<String, Object> updateColumns(Party party) {
        Map<String, Object> columns = new HashMap<>();
        columns.put("display_name", party.getDisplayName());
        columns.put("legal_name", party.getLegalName());
        columns.put("updated_at", Timestamps.toTimestamp(party.getUpdatedAt()));
        columns.put("updated_by", party.getUpdatedBy());
        return columns;
    }

    @Override
    public Party save(Party party) {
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

        party.setId(crudExecutor.create(party, INSERT_METADATA));
        return party;
    }

    @Override
    public int update(Party party) {
        Instant now = Instant.now();
        party.setUpdatedAt(now);
        int updated;
        try {
            updated = crudExecutor.update(party, UPDATE_METADATA, true);
        } catch (DataAccessOptimisticLockException ex) {
            throw new OptimisticLockException("Concurrent modification detected for party ID: " + party.getId());
        }
        party.setVersion(party.getVersion() + 1);
        return updated;
    }

    @Override
    public int updateStatus(Long id, String statusCode, String activeCode, Long expectedVersion) {
        String sql = "UPDATE party_mgmt.party SET status_code = ?, active_code = ?, version = version + 1, " +
                "updated_at = CURRENT_TIMESTAMP WHERE id = ? AND version = ?";
        return OptimisticLockException.requireUpdated(jdbcUpdateExecutor.update(sql, statusCode, activeCode, id, expectedVersion), "party", id);
    }

    @Override
    public int updateWorkflowStep(Long id, String workflowStep, String kycStatus, Long expectedVersion) {
        String sql = "UPDATE party_mgmt.party SET workflow_step = ?, kyc_status = ?, version = version + 1, " +
                "updated_at = CURRENT_TIMESTAMP WHERE id = ? AND version = ?";
        return OptimisticLockException.requireUpdated(jdbcUpdateExecutor.update(sql, workflowStep, kycStatus, id, expectedVersion), "party", id);
    }

    @Override
    public Optional<Party> findById(Long id) {
        return crudExecutor.findById(id, INSERT_METADATA);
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
        FilterGroup.Builder filters = FilterGroup.all();
        if (searchRequest.getQuery() != null && !searchRequest.getQuery().isBlank()) {
            String pattern = "%" + searchRequest.getQuery().trim() + "%";
            filters.addGroup(FilterGroup.any(
                    FilterCriteria.likeIgnoreCase("display_name", pattern),
                    FilterCriteria.likeIgnoreCase("legal_name", pattern),
                    FilterCriteria.likeIgnoreCase("reference_id", pattern)));
        }
        if (searchRequest.getTypeCode() != null && !searchRequest.getTypeCode().isBlank()) {
            filters.add(FilterCriteria.eq("type_code", searchRequest.getTypeCode()));
        }
        if (searchRequest.getStatusCode() != null && !searchRequest.getStatusCode().isBlank()) {
            filters.add(FilterCriteria.eq("status_code", searchRequest.getStatusCode()));
        }
        if (searchRequest.getActiveCode() != null && !searchRequest.getActiveCode().isBlank()) {
            filters.add(FilterCriteria.eq("active_code", searchRequest.getActiveCode()));
        }
        if (searchRequest.getKycStatus() != null && !searchRequest.getKycStatus().isBlank()) {
            filters.add(FilterCriteria.eq("kyc_status", searchRequest.getKycStatus()));
        }
        FilterResult filter = FILTER_ENGINE.build(filters.build(), SEARCH_FIELDS);

        // Cross-table predicates are outside FilterEngine's column whitelist, so they stay explicit.
        StringBuilder sql = new StringBuilder("SELECT * FROM party_mgmt.party WHERE 1=1");
        Map<String, Object> params = new HashMap<>(filter.parameters());
        if (filter.hasFilters()) {
            sql.append(" AND ").append(filter.sql());
        }
        if (searchRequest.getRoleCode() != null && !searchRequest.getRoleCode().isBlank()) {
            sql.append(" AND id IN (SELECT party_id FROM party_mgmt.party_role WHERE role_code = :roleCode AND active_code = 'ACTV')");
            params.put("roleCode", searchRequest.getRoleCode());
        }
        if (searchRequest.getLinkedPartyReferenceId() != null && !searchRequest.getLinkedPartyReferenceId().isBlank()) {
            sql.append(" AND (reference_id = :linkedRef OR id IN (" +
                    "SELECT to_party_id FROM party_mgmt.party_relation WHERE from_party_id = (SELECT id FROM party_mgmt.party WHERE reference_id = :linkedRef) AND active_code = 'ACTV' " +
                    "UNION " +
                    "SELECT from_party_id FROM party_mgmt.party_relation WHERE to_party_id = (SELECT id FROM party_mgmt.party WHERE reference_id = :linkedRef) AND active_code = 'ACTV'" +
                    "))");
            params.put("linkedRef", searchRequest.getLinkedPartyReferenceId().trim());
        }
        if (searchRequest.getLinkedUserReferenceId() != null) {
            sql.append(" AND id IN (SELECT party_id FROM party_mgmt.party_user WHERE user_reference_id = :linkedUser " +
                    "AND active_code = 'ACTV' AND status_code = 'ACTIVE')");
            params.put("linkedUser", searchRequest.getLinkedUserReferenceId());
        }
        sql.append(" ORDER BY id DESC");
        PageRequest pageRequest = PageRequest.of(searchRequest.getPage(), searchRequest.getSize());
        return paginationExecutor.paginate(sql.toString(), pageRequest, params, ROW_MAPPER);
    }

    @Override
    public long countTotalParties() {
        return jdbcQueryExecutor.queryForObject("SELECT COUNT(1) FROM party_mgmt.party", (rs, rowNum) -> rs.getLong(1));
    }

    @Override
    public List<DailyPartyCount> getDailyGrowth() {
        String sql = """
                SELECT to_char(d.day, 'YYYY-MM-DD') AS day,
                       COUNT(p.id) FILTER (WHERE p.created_at >= d.day) AS added,
                       COUNT(p.id) AS total
                  FROM generate_series((CURRENT_DATE - 29)::timestamptz, CURRENT_DATE::timestamptz, INTERVAL '1 day') AS d(day)
                  LEFT JOIN party_mgmt.party p ON p.created_at < d.day + INTERVAL '1 day'
                 GROUP BY d.day
                 ORDER BY d.day
                """;
        return jdbcQueryExecutor.queryForList(sql,
                (rs, rowNum) -> new DailyPartyCount(rs.getString("day"), rs.getLong("added"), rs.getLong("total")));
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
