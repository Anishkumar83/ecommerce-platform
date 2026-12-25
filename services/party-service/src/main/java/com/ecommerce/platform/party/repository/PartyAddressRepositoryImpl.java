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
import com.ecommerce.platform.party.domain.PartyAddress;
import com.ecommerce.platform.party.dto.request.PartyAddressSearchRequest;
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
public class PartyAddressRepositoryImpl implements PartyAddressRepository {

    private CrudExecutor<PartyAddress, Long> crudExecutor;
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

    private static final TableMetadata<PartyAddress, Long> INSERT_METADATA = TableMetadata.<PartyAddress, Long>builder()
            .tableName("party_mgmt.party_address")
            .idExtractor(PartyAddress::getId)
            .versionColumnName("version")
            .versionExtractor(PartyAddress::getVersion)
            .columnExtractor(PartyAddressRepositoryImpl::insertColumns)
            .rowMapper(ROW_MAPPER)
            .build();

    // Only caller-editable columns: anything else on a possibly stale entity must not be written back.
    private static final TableMetadata<PartyAddress, Long> UPDATE_METADATA = TableMetadata.<PartyAddress, Long>builder()
            .tableName("party_mgmt.party_address")
            .idExtractor(PartyAddress::getId)
            .versionColumnName("version")
            .versionExtractor(PartyAddress::getVersion)
            .columnExtractor(PartyAddressRepositoryImpl::updateColumns)
            .rowMapper(ROW_MAPPER)
            .build();

    private static Map<String, Object> insertColumns(PartyAddress address) {
        Map<String, Object> columns = new HashMap<>();
        columns.put("reference_id", address.getReferenceId());
        columns.put("party_id", address.getPartyId());
        columns.put("address_type", address.getAddressType());
        columns.put("address_line1", address.getAddressLine1());
        columns.put("address_line2", address.getAddressLine2());
        columns.put("city", address.getCity());
        columns.put("state", address.getState());
        columns.put("postal_code", address.getPostalCode());
        columns.put("country_code", address.getCountryCode());
        columns.put("is_primary", address.getIsPrimary());
        columns.put("status_code", address.getStatusCode());
        columns.put("active_code", address.getActiveCode());
        columns.put("version", address.getVersion());
        columns.put("created_at", Timestamps.toTimestamp(address.getCreatedAt()));
        columns.put("updated_at", Timestamps.toTimestamp(address.getUpdatedAt()));
        columns.put("created_by", address.getCreatedBy());
        columns.put("updated_by", address.getUpdatedBy());
        return columns;
    }

    private static Map<String, Object> updateColumns(PartyAddress address) {
        Map<String, Object> columns = new HashMap<>();
        columns.put("address_type", address.getAddressType());
        columns.put("address_line1", address.getAddressLine1());
        columns.put("address_line2", address.getAddressLine2());
        columns.put("city", address.getCity());
        columns.put("state", address.getState());
        columns.put("postal_code", address.getPostalCode());
        columns.put("country_code", address.getCountryCode());
        columns.put("is_primary", address.getIsPrimary());
        columns.put("updated_at", Timestamps.toTimestamp(address.getUpdatedAt()));
        columns.put("updated_by", address.getUpdatedBy());
        return columns;
    }

    @Override
    public PartyAddress save(PartyAddress address) {
        Instant now = Instant.now();
        if (address.getCreatedAt() == null) address.setCreatedAt(now);
        if (address.getUpdatedAt() == null) address.setUpdatedAt(now);
        if (address.getVersion() == null) address.setVersion(0L);
        if (address.getStatusCode() == null) address.setStatusCode("ACTIVE");
        if (address.getActiveCode() == null) address.setActiveCode("ACTV");
        if (address.getIsPrimary() == null) address.setIsPrimary(false);
        if (address.getCreatedBy() == null) address.setCreatedBy("SYSTEM");
        if (address.getUpdatedBy() == null) address.setUpdatedBy("SYSTEM");

        address.setId(crudExecutor.create(address, INSERT_METADATA));
        return address;
    }

    @Override
    public int update(PartyAddress address) {
        Instant now = Instant.now();
        address.setUpdatedAt(now);
        int updated;
        try {
            updated = crudExecutor.update(address, UPDATE_METADATA, true);
        } catch (DataAccessOptimisticLockException ex) {
            throw new OptimisticLockException("Concurrent modification detected for address ID: " + address.getId());
        }
        address.setVersion(address.getVersion() + 1);
        return updated;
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
        return OptimisticLockException.requireUpdated(jdbcUpdateExecutor.update(sql, id, expectedVersion), "address", id);
    }

    @Override
    public Optional<PartyAddress> findById(Long id) {
        return crudExecutor.findById(id, INSERT_METADATA);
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
