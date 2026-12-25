package com.ecommerce.platform.party.repository;

import com.ecommerce.platform.data.jdbc.query.JdbcQueryExecutor;
import com.ecommerce.platform.data.jdbc.update.JdbcUpdateExecutor;
import com.ecommerce.platform.data.pagination.PageRequest;
import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.data.pagination.PaginationExecutor;
import com.ecommerce.platform.party.domain.PartyAddress;
import com.ecommerce.platform.party.dto.request.PartyAddressSearchRequest;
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
public class PartyAddressRepositoryImpl implements PartyAddressRepository {

    private JdbcQueryExecutor jdbcQueryExecutor;
    private JdbcUpdateExecutor jdbcUpdateExecutor;
    private PaginationExecutor paginationExecutor;

    public static final RowMapper<PartyAddress> ROW_MAPPER = (rs, rowNum) -> {
        PartyAddress a = new PartyAddress();
        a.setId(rs.getLong("id"));
        a.setReferenceId(rs.getString("reference_id"));
        a.setPartyId(rs.getLong("party_id"));
        a.setAddressType(rs.getString("address_type"));
        a.setAddressLine1(rs.getString("address_line1"));
        a.setAddressLine2(rs.getString("address_line2"));
        a.setCity(rs.getString("city"));
        a.setState(rs.getString("state"));
        a.setPostalCode(rs.getString("postal_code"));
        a.setCountryCode(rs.getString("country_code"));
        a.setIsPrimary(rs.getBoolean("is_primary"));
        a.setStatusCode(rs.getString("status_code"));
        a.setActiveCode(rs.getString("active_code"));
        a.setVersion(rs.getLong("version"));
        Timestamp ca = rs.getTimestamp("created_at");
        a.setCreatedAt(ca != null ? ca.toInstant() : null);
        Timestamp ua = rs.getTimestamp("updated_at");
        a.setUpdatedAt(ua != null ? ua.toInstant() : null);
        a.setCreatedBy(rs.getString("created_by"));
        a.setUpdatedBy(rs.getString("updated_by"));
        return a;
    };

    @Override
    public PartyAddress save(PartyAddress address) {
        String sql = "INSERT INTO party_mgmt.party_address (reference_id, party_id, address_type, " +
                "address_line1, address_line2, city, state, postal_code, country_code, is_primary, " +
                "status_code, active_code, version, created_at, updated_at, created_by, updated_by) " +
                "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id";

        Instant now = Instant.now();
        if (address.getCreatedAt() == null) address.setCreatedAt(now);
        if (address.getUpdatedAt() == null) address.setUpdatedAt(now);
        if (address.getVersion() == null) address.setVersion(0L);
        if (address.getStatusCode() == null) address.setStatusCode("ACTIVE");
        if (address.getActiveCode() == null) address.setActiveCode("ACTV");
        if (address.getIsPrimary() == null) address.setIsPrimary(false);
        if (address.getCreatedBy() == null) address.setCreatedBy("SYSTEM");
        if (address.getUpdatedBy() == null) address.setUpdatedBy("SYSTEM");

        Long id = jdbcQueryExecutor.queryForObject(
                sql,
                (rs, rowNum) -> rs.getLong(1),
                address.getReferenceId(),
                address.getPartyId(),
                address.getAddressType(),
                address.getAddressLine1(),
                address.getAddressLine2(),
                address.getCity(),
                address.getState(),
                address.getPostalCode(),
                address.getCountryCode(),
                address.getIsPrimary(),
                address.getStatusCode(),
                address.getActiveCode(),
                address.getVersion(),
                Timestamp.from(address.getCreatedAt()),
                Timestamp.from(address.getUpdatedAt()),
                address.getCreatedBy(),
                address.getUpdatedBy()
        );
        address.setId(id);
        return address;
    }

    @Override
    public int update(PartyAddress address) {
        String sql = "UPDATE party_mgmt.party_address SET address_type = ?, address_line1 = ?, address_line2 = ?, " +
                "city = ?, state = ?, postal_code = ?, country_code = ?, is_primary = ?, version = version + 1, " +
                "updated_at = ?, updated_by = ? WHERE id = ? AND version = ?";
        Instant now = Instant.now();
        address.setUpdatedAt(now);
        return jdbcUpdateExecutor.update(sql,
                address.getAddressType(),
                address.getAddressLine1(),
                address.getAddressLine2(),
                address.getCity(),
                address.getState(),
                address.getPostalCode(),
                address.getCountryCode(),
                address.getIsPrimary(),
                Timestamp.from(now),
                address.getUpdatedBy(),
                address.getId(),
                address.getVersion()
        );
    }

    @Override
    public int resetPrimaryForType(Long partyId, String addressType) {
        String sql = "UPDATE party_mgmt.party_address SET is_primary = FALSE WHERE party_id = ? AND address_type = ?";
        return jdbcUpdateExecutor.update(sql, partyId, addressType);
    }

    @Override
    public int delete(Long id, Long expectedVersion) {
        String sql = "UPDATE party_mgmt.party_address SET status_code = 'INACTIVE', active_code = 'INACTV', " +
                "version = version + 1, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND version = ?";
        return jdbcUpdateExecutor.update(sql, id, expectedVersion);
    }

    @Override
    public Optional<PartyAddress> findById(Long id) {
        String sql = "SELECT * FROM party_mgmt.party_address WHERE id = ?";
        return jdbcQueryExecutor.queryForOptional(sql, ROW_MAPPER, id);
    }

    @Override
    public Optional<PartyAddress> findByReferenceId(String referenceId) {
        String sql = "SELECT * FROM party_mgmt.party_address WHERE reference_id = ?";
        return jdbcQueryExecutor.queryForOptional(sql, ROW_MAPPER, referenceId);
    }

    @Override
    public List<PartyAddress> findByPartyId(Long partyId) {
        String sql = "SELECT * FROM party_mgmt.party_address WHERE party_id = ? AND active_code = 'ACTV' ORDER BY is_primary DESC, id ASC";
        return jdbcQueryExecutor.queryForList(sql, ROW_MAPPER, partyId);
    }

    @Override
    public PageResult<PartyAddress> search(PartyAddressSearchRequest request, Long partyId) {
        StringBuilder sql = new StringBuilder("SELECT * FROM party_mgmt.party_address WHERE 1=1");
        List<Object> params = new ArrayList<>();

        if (partyId != null) {
            sql.append(" AND party_id = ?");
            params.add(partyId);
        }
        if (request.getAddressType() != null && !request.getAddressType().isBlank()) {
            sql.append(" AND address_type = ?");
            params.add(request.getAddressType());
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
