package com.ecommerce.platform.party.repository;

import com.ecommerce.platform.data.exception.DataAccessOptimisticLockException;
import com.ecommerce.platform.data.jdbc.crud.CrudExecutor;
import com.ecommerce.platform.data.jdbc.crud.TableMetadata;
import com.ecommerce.platform.data.jdbc.query.JdbcQueryExecutor;
import com.ecommerce.platform.data.jdbc.update.JdbcUpdateExecutor;
import com.ecommerce.platform.data.pagination.PageRequest;
import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.data.pagination.PaginationExecutor;
import com.ecommerce.platform.data.support.Timestamps;
import com.ecommerce.platform.party.domain.PartyContact;
import com.ecommerce.platform.party.dto.request.PartyContactSearchRequest;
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
public class PartyContactRepositoryImpl implements PartyContactRepository {

    private CrudExecutor<PartyContact, Long> crudExecutor;
    private JdbcQueryExecutor jdbcQueryExecutor;
    private JdbcUpdateExecutor jdbcUpdateExecutor;
    private PaginationExecutor paginationExecutor;

    public static final RowMapper<PartyContact> ROW_MAPPER = (rs, rowNum) -> {
        PartyContact c = new PartyContact();
        c.setId(rs.getLong("id"));
        c.setReferenceId(rs.getString("reference_id"));
        c.setPartyId(rs.getLong("party_id"));
        c.setContactType(rs.getString("contact_type"));
        c.setContactValue(rs.getString("contact_value"));
        c.setIsPrimary(rs.getBoolean("is_primary"));
        c.setIsVerified(rs.getBoolean("is_verified"));
        c.setStatusCode(rs.getString("status_code"));
        c.setActiveCode(rs.getString("active_code"));
        c.setVersion(rs.getLong("version"));
        Timestamp ca = rs.getTimestamp("created_at");
        c.setCreatedAt(ca != null ? ca.toInstant() : null);
        Timestamp ua = rs.getTimestamp("updated_at");
        c.setUpdatedAt(ua != null ? ua.toInstant() : null);
        c.setCreatedBy(rs.getString("created_by"));
        c.setUpdatedBy(rs.getString("updated_by"));
        return c;
    };

    private static final TableMetadata<PartyContact, Long> INSERT_METADATA = TableMetadata.<PartyContact, Long>builder()
            .tableName("party_mgmt.party_contact")
            .idExtractor(PartyContact::getId)
            .versionColumnName("version")
            .versionExtractor(PartyContact::getVersion)
            .columnExtractor(PartyContactRepositoryImpl::insertColumns)
            .rowMapper(ROW_MAPPER)
            .build();

    // Only caller-editable columns: anything else on a possibly stale entity must not be written back.
    private static final TableMetadata<PartyContact, Long> UPDATE_METADATA = TableMetadata.<PartyContact, Long>builder()
            .tableName("party_mgmt.party_contact")
            .idExtractor(PartyContact::getId)
            .versionColumnName("version")
            .versionExtractor(PartyContact::getVersion)
            .columnExtractor(PartyContactRepositoryImpl::updateColumns)
            .rowMapper(ROW_MAPPER)
            .build();

    private static Map<String, Object> insertColumns(PartyContact contact) {
        Map<String, Object> columns = new HashMap<>();
        columns.put("reference_id", contact.getReferenceId());
        columns.put("party_id", contact.getPartyId());
        columns.put("contact_type", contact.getContactType());
        columns.put("contact_value", contact.getContactValue());
        columns.put("is_primary", contact.getIsPrimary());
        columns.put("is_verified", contact.getIsVerified());
        columns.put("status_code", contact.getStatusCode());
        columns.put("active_code", contact.getActiveCode());
        columns.put("version", contact.getVersion());
        columns.put("created_at", Timestamps.toTimestamp(contact.getCreatedAt()));
        columns.put("updated_at", Timestamps.toTimestamp(contact.getUpdatedAt()));
        columns.put("created_by", contact.getCreatedBy());
        columns.put("updated_by", contact.getUpdatedBy());
        return columns;
    }

    private static Map<String, Object> updateColumns(PartyContact contact) {
        Map<String, Object> columns = new HashMap<>();
        columns.put("contact_type", contact.getContactType());
        columns.put("contact_value", contact.getContactValue());
        columns.put("is_primary", contact.getIsPrimary());
        columns.put("is_verified", contact.getIsVerified());
        columns.put("updated_at", Timestamps.toTimestamp(contact.getUpdatedAt()));
        columns.put("updated_by", contact.getUpdatedBy());
        return columns;
    }

    @Override
    public PartyContact save(PartyContact contact) {
        Instant now = Instant.now();
        if (contact.getCreatedAt() == null) contact.setCreatedAt(now);
        if (contact.getUpdatedAt() == null) contact.setUpdatedAt(now);
        if (contact.getVersion() == null) contact.setVersion(0L);
        if (contact.getStatusCode() == null) contact.setStatusCode("ACTIVE");
        if (contact.getActiveCode() == null) contact.setActiveCode("ACTV");
        if (contact.getIsPrimary() == null) contact.setIsPrimary(false);
        if (contact.getIsVerified() == null) contact.setIsVerified(false);
        if (contact.getCreatedBy() == null) contact.setCreatedBy("SYSTEM");
        if (contact.getUpdatedBy() == null) contact.setUpdatedBy("SYSTEM");

        contact.setId(crudExecutor.create(contact, INSERT_METADATA));
        return contact;
    }

    @Override
    public int update(PartyContact contact) {
        Instant now = Instant.now();
        contact.setUpdatedAt(now);
        int updated;
        try {
            updated = crudExecutor.update(contact, UPDATE_METADATA, true);
        } catch (DataAccessOptimisticLockException ex) {
            throw new OptimisticLockException("Concurrent modification detected for contact ID: " + contact.getId());
        }
        contact.setVersion(contact.getVersion() + 1);
        return updated;
    }

    @Override
    public int resetPrimaryForType(Long partyId, String contactType) {
        String sql = "UPDATE party_mgmt.party_contact SET is_primary = FALSE WHERE party_id = ? AND contact_type = ?";
        return jdbcUpdateExecutor.update(sql, partyId, contactType);
    }

    @Override
    public int delete(Long id, Long expectedVersion) {
        String sql = "UPDATE party_mgmt.party_contact SET status_code = 'INACTIVE', active_code = 'INACTV', " +
                "version = version + 1, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND version = ?";
        return OptimisticLockException.requireUpdated(jdbcUpdateExecutor.update(sql, id, expectedVersion), "contact", id);
    }

    @Override
    public Optional<PartyContact> findById(Long id) {
        return crudExecutor.findById(id, INSERT_METADATA);
    }

    @Override
    public Optional<PartyContact> findByReferenceId(String referenceId) {
        String sql = "SELECT * FROM party_mgmt.party_contact WHERE reference_id = ?";
        return jdbcQueryExecutor.queryForOptional(sql, ROW_MAPPER, referenceId);
    }

    @Override
    public List<PartyContact> findByPartyId(Long partyId) {
        String sql = "SELECT * FROM party_mgmt.party_contact WHERE party_id = ? AND active_code = 'ACTV' ORDER BY is_primary DESC, id ASC";
        return jdbcQueryExecutor.queryForList(sql, ROW_MAPPER, partyId);
    }

    @Override
    public PageResult<PartyContact> search(PartyContactSearchRequest request, Long partyId) {
        StringBuilder sql = new StringBuilder("SELECT * FROM party_mgmt.party_contact WHERE 1=1");
        List<Object> params = new ArrayList<>();

        if (partyId != null) {
            sql.append(" AND party_id = ?");
            params.add(partyId);
        }
        if (request.getContactType() != null && !request.getContactType().isBlank()) {
            sql.append(" AND contact_type = ?");
            params.add(request.getContactType());
        }
        if (request.getActiveCode() != null && !request.getActiveCode().isBlank()) {
            sql.append(" AND active_code = ?");
            params.add(request.getActiveCode());
        }

        sql.append(" ORDER BY is_primary DESC, id ASC");
        PageRequest pageRequest = PageRequest.of(request.getPage(), request.getSize());
        return paginationExecutor.paginate(sql.toString(), pageRequest, ROW_MAPPER, params.toArray());
    }
}
