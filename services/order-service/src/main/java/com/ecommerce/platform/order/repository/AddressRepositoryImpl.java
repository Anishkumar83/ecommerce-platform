package com.ecommerce.platform.order.repository;

import com.ecommerce.platform.data.jdbc.query.JdbcQueryExecutor;
import com.ecommerce.platform.data.jdbc.update.JdbcUpdateExecutor;
import com.ecommerce.platform.order.domain.CustomerAddress;
import com.ecommerce.platform.order.dto.request.CheckoutRequest.Address;
import com.ecommerce.platform.order.exception.OptimisticLockException;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.jdbc.core.RowMapper;

import java.util.List;

@Setter
@NoArgsConstructor
public class AddressRepositoryImpl implements AddressRepository {

    private JdbcQueryExecutor jdbcQueryExecutor;
    private JdbcUpdateExecutor jdbcUpdateExecutor;

    private static final RowMapper<CustomerAddress> ROW_MAPPER = (rs, rowNum) -> CustomerAddress.builder()
            .id(rs.getLong("id"))
            .referenceId(rs.getString("reference_id"))
            .customerUserReferenceId(rs.getString("customer_user_reference_id"))
            .address(new Address(rs.getString("recipient_name"), rs.getString("phone"), rs.getString("address_line1"), rs.getString("address_line2"),
                    rs.getString("city"), rs.getString("state"), rs.getString("postal_code"), rs.getString("country_code")))
            .preferred(rs.getBoolean("preferred"))
            .version(rs.getLong("version"))
            .build();

    @Override
    public void lock(String customer) {
        RowMapper<Boolean> done = (rs, rowNum) -> true;
        jdbcQueryExecutor.queryForList("SELECT pg_advisory_xact_lock(hashtext('customer_address'), hashtext(?))", done, customer);
    }

    @Override
    public List<CustomerAddress> findByCustomer(String customer) {
        return jdbcQueryExecutor.queryForList("SELECT * FROM orders.customer_address WHERE customer_user_reference_id = ? ORDER BY preferred DESC, id DESC", ROW_MAPPER, customer);
    }

    @Override
    public void insert(CustomerAddress entry, String user) {
        Address a = entry.getAddress();
        jdbcUpdateExecutor.update("INSERT INTO orders.customer_address (reference_id, customer_user_reference_id, recipient_name, phone, address_line1, address_line2, "
                        + "city, state, postal_code, country_code, created_by, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                entry.getReferenceId(), entry.getCustomerUserReferenceId(), a.recipientName(), a.phone(), a.line1(), a.line2(), a.city(), a.state(), a.postalCode(),
                a.countryCode(), user, user);
    }

    @Override
    public void update(CustomerAddress entry, String user) {
        Address a = entry.getAddress();
        OptimisticLockException.requireUpdated(jdbcUpdateExecutor.update("UPDATE orders.customer_address SET recipient_name = ?, phone = ?, address_line1 = ?, "
                        + "address_line2 = ?, city = ?, state = ?, postal_code = ?, country_code = ?, version = version + 1, updated_at = CURRENT_TIMESTAMP, updated_by = ? "
                        + "WHERE id = ? AND version = ?",
                a.recipientName(), a.phone(), a.line1(), a.line2(), a.city(), a.state(), a.postalCode(), a.countryCode(), user, entry.getId(), entry.getVersion()),
                "customer_address", entry.getId());
    }

    @Override
    public void delete(Long id) {
        jdbcUpdateExecutor.update("DELETE FROM orders.customer_address WHERE id = ?", id);
    }

    @Override
    public void prefer(String customer, String referenceId, String user) {
        // In two steps: there may never be two preferred ones, not even for a moment.
        String change = "UPDATE orders.customer_address SET preferred = ?, version = version + 1, updated_at = CURRENT_TIMESTAMP, updated_by = ? WHERE customer_user_reference_id = ? ";
        jdbcUpdateExecutor.update(change + "AND preferred AND reference_id <> ?", false, user, customer, referenceId);
        jdbcUpdateExecutor.update(change + "AND NOT preferred AND reference_id = ?", true, user, customer, referenceId);
    }
}
