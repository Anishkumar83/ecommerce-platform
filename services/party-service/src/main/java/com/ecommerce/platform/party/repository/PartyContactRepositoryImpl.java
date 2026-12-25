package com.ecommerce.platform.party.repository;

import com.ecommerce.platform.data.jdbc.query.JdbcQueryExecutor;
import com.ecommerce.platform.data.jdbc.update.JdbcUpdateExecutor;
import com.ecommerce.platform.data.pagination.PageRequest;
import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.data.pagination.PaginationExecutor;
import com.ecommerce.platform.party.domain.PartyContact;
import com.ecommerce.platform.party.dto.request.PartyContactSearchRequest;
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
public class PartyContactRepositoryImpl implements PartyContactRepository {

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

    @Override
    public PartyContact save(PartyContact contact) {
        String sql = "INSERT INTO party_mgmt.party_contact (reference_id, party_id, contact_type, " +
                "contact_value, is_primary, is_verified, status_code, active_code, version, " +
                "created_at, updated_at, created_by, updated_by) " +
                "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id";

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

        Long id = jdbcQueryExecutor.queryForObject(
                sql,
                (rs, rowNum) -> rs.getLong(1),
                contact.getReferenceId(),
                contact.getPartyId(),
                contact.getContactType(),
                contact.getContactValue(),
                contact.getIsPrimary(),
                contact.getIsVerified(),
                contact.getStatusCode(),
                contact.getActiveCode(),
                contact.getVersion(),
                Timestamp.from(contact.getCreatedAt()),
                Timestamp.from(contact.getUpdatedAt()),
                contact.getCreatedBy(),
                contact.getUpdatedBy()
        );
        contact.setId(id);
        return contact;
    }

    @Override
    public int update(PartyContact contact) {
        String sql = "UPDATE party_mgmt.party_contact SET contact_type = ?, contact_value = ?, is_primary = ?, " +
                "is_verified = ?, version = version + 1, updated_at = ?, updated_by = ? WHERE id = ? AND version = ?";
        Instant now = Instant.now();
        contact.setUpdatedAt(now);
        return jdbcUpdateExecutor.update(sql,
                contact.getContactType(),
                contact.getContactValue(),
                contact.getIsPrimary(),
                contact.getIsVerified(),
                Timestamp.from(now),
                contact.getUpdatedBy(),
                contact.getId(),
                contact.getVersion()
        );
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
        return jdbcUpdateExecutor.update(sql, id, expectedVersion);
    }

    @Override
    public Optional<PartyContact> findById(Long id) {
        String sql = "SELECT * FROM party_mgmt.party_contact WHERE id = ?";
        return jdbcQueryExecutor.queryForOptional(sql, ROW_MAPPER, id);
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
