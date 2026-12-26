package com.ecommerce.platform.party.repository;

import com.ecommerce.platform.data.jdbc.crud.CrudExecutor;
import com.ecommerce.platform.data.jdbc.crud.TableMetadata;
import com.ecommerce.platform.data.jdbc.query.JdbcQueryExecutor;
import com.ecommerce.platform.data.jdbc.update.JdbcUpdateExecutor;
import com.ecommerce.platform.data.pagination.PageRequest;
import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.data.pagination.PaginationExecutor;
import com.ecommerce.platform.data.support.Timestamps;
import com.ecommerce.platform.party.domain.PartyUser;
import com.ecommerce.platform.party.dto.request.PartyUserSearchRequest;
import com.ecommerce.platform.party.exception.OptimisticLockException;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.jdbc.core.RowMapper;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Setter
@NoArgsConstructor
public class PartyUserRepositoryImpl implements PartyUserRepository {

    private CrudExecutor<PartyUser, Long> crudExecutor;
    private JdbcQueryExecutor jdbcQueryExecutor;
    private JdbcUpdateExecutor jdbcUpdateExecutor;
    private PaginationExecutor paginationExecutor;

    public static final RowMapper<PartyUser> ROW_MAPPER = (rs, rowNum) -> {
        PartyUser u = new PartyUser();
        u.setId(rs.getLong("id"));
        u.setReferenceId(rs.getString("reference_id"));
        u.setPartyId(rs.getLong("party_id"));
        long userId = rs.getLong("user_id");
        u.setUserId(rs.wasNull() ? null : userId);
        u.setUserReferenceId(rs.getString("user_reference_id"));
        u.setRelationCode(rs.getString("relation_code"));
        u.setStatusCode(rs.getString("status_code"));
        u.setActiveCode(rs.getString("active_code"));
        u.setVersion(rs.getLong("version"));
        Timestamp ca = rs.getTimestamp("created_at");
        u.setCreatedAt(ca != null ? ca.toInstant() : null);
        Timestamp ua = rs.getTimestamp("updated_at");
        u.setUpdatedAt(ua != null ? ua.toInstant() : null);
        u.setCreatedBy(rs.getString("created_by"));
        u.setUpdatedBy(rs.getString("updated_by"));
        return u;
    };

    private static final TableMetadata<PartyUser, Long> METADATA = TableMetadata.<PartyUser, Long>builder()
            .tableName("party_mgmt.party_user")
            .idExtractor(PartyUser::getId)
            .versionColumnName("version")
            .versionExtractor(PartyUser::getVersion)
            .columnExtractor(PartyUserRepositoryImpl::insertColumns)
            .rowMapper(ROW_MAPPER)
            .build();

    private static Map<String, Object> insertColumns(PartyUser partyUser) {
        Map<String, Object> columns = new HashMap<>();
        columns.put("reference_id", partyUser.getReferenceId());
        columns.put("party_id", partyUser.getPartyId());
        columns.put("user_id", partyUser.getUserId());
        columns.put("user_reference_id", partyUser.getUserReferenceId());
        columns.put("relation_code", partyUser.getRelationCode());
        columns.put("status_code", partyUser.getStatusCode());
        columns.put("active_code", partyUser.getActiveCode());
        columns.put("version", partyUser.getVersion());
        columns.put("created_at", Timestamps.toTimestamp(partyUser.getCreatedAt()));
        columns.put("updated_at", Timestamps.toTimestamp(partyUser.getUpdatedAt()));
        columns.put("created_by", partyUser.getCreatedBy());
        columns.put("updated_by", partyUser.getUpdatedBy());
        return columns;
    }

    @Override
    public PartyUser save(PartyUser partyUser) {
        Instant now = Instant.now();
        if (partyUser.getCreatedAt() == null) partyUser.setCreatedAt(now);
        if (partyUser.getUpdatedAt() == null) partyUser.setUpdatedAt(now);
        if (partyUser.getVersion() == null) partyUser.setVersion(0L);
        if (partyUser.getStatusCode() == null) partyUser.setStatusCode("ACTIVE");
        if (partyUser.getActiveCode() == null) partyUser.setActiveCode("ACTV");
        if (partyUser.getCreatedBy() == null) partyUser.setCreatedBy("SYSTEM");
        if (partyUser.getUpdatedBy() == null) partyUser.setUpdatedBy("SYSTEM");

        partyUser.setId(crudExecutor.create(partyUser, METADATA));
        return partyUser;
    }

    @Override
    public int updateStatus(Long id, String statusCode, String activeCode, Long expectedVersion) {
        String sql = "UPDATE party_mgmt.party_user SET status_code = ?, active_code = ?, version = version + 1, " +
                "updated_at = CURRENT_TIMESTAMP WHERE id = ? AND version = ?";
        return OptimisticLockException.requireUpdated(jdbcUpdateExecutor.update(sql, statusCode, activeCode, id, expectedVersion), "party user", id);
    }

    @Override
    public Optional<PartyUser> findById(Long id) {
        return crudExecutor.findById(id, METADATA);
    }

    @Override
    public Optional<PartyUser> findByReferenceId(String referenceId) {
        String sql = "SELECT * FROM party_mgmt.party_user WHERE reference_id = ?";
        return jdbcQueryExecutor.queryForOptional(sql, ROW_MAPPER, referenceId);
    }

    @Override
    public Optional<PartyUser> findByPartyIdAndUserReferenceIdAndRelationCode(Long partyId, String userReferenceId, String relationCode) {
        String sql = "SELECT * FROM party_mgmt.party_user WHERE party_id = ? AND user_reference_id = ? AND relation_code = ?";
        return jdbcQueryExecutor.queryForOptional(sql, ROW_MAPPER, partyId, userReferenceId, relationCode);
    }

    @Override
    public List<PartyUser> findByPartyId(Long partyId) {
        String sql = "SELECT * FROM party_mgmt.party_user WHERE party_id = ? ORDER BY id ASC";
        return jdbcQueryExecutor.queryForList(sql, ROW_MAPPER, partyId);
    }

    @Override
    public List<PartyUser> findActiveByPartyId(Long partyId) {
        String sql = "SELECT * FROM party_mgmt.party_user WHERE party_id = ? AND active_code = 'ACTV' ORDER BY id ASC";
        return jdbcQueryExecutor.queryForList(sql, ROW_MAPPER, partyId);
    }

    @Override
    public boolean isLinked(String userReferenceId, String partyReferenceId) {
        String sql = "SELECT pu.* FROM party_mgmt.party_user pu JOIN party_mgmt.party p ON p.id = pu.party_id " +
                "WHERE pu.user_reference_id = ? AND p.reference_id = ? AND pu.active_code = 'ACTV' AND pu.status_code = 'ACTIVE' LIMIT 1";
        return !jdbcQueryExecutor.queryForList(sql, ROW_MAPPER, userReferenceId, partyReferenceId).isEmpty();
    }

    @Override
    public List<PartyUser> findByUserId(Long userId) {
        String sql = "SELECT * FROM party_mgmt.party_user WHERE user_id = ? AND active_code = 'ACTV' ORDER BY id ASC";
        return jdbcQueryExecutor.queryForList(sql, ROW_MAPPER, userId);
    }

    @Override
    public PageResult<PartyUser> search(PartyUserSearchRequest request, Long partyId) {
        StringBuilder sql = new StringBuilder("SELECT * FROM party_mgmt.party_user WHERE 1=1");
        List<Object> params = new ArrayList<>();

        if (partyId != null) {
            sql.append(" AND party_id = ?");
            params.add(partyId);
        }
        if (request.getUserReferenceId() != null && !request.getUserReferenceId().isBlank()) {
            sql.append(" AND user_reference_id = ?");
            params.add(request.getUserReferenceId());
        }
        if (request.getRelationCode() != null && !request.getRelationCode().isBlank()) {
            sql.append(" AND relation_code = ?");
            params.add(request.getRelationCode());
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
