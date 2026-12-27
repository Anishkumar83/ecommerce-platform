package com.ecommerce.platform.product.repository;

import com.ecommerce.platform.data.jdbc.query.JdbcQueryExecutor;
import com.ecommerce.platform.data.jdbc.update.JdbcUpdateExecutor;
import com.ecommerce.platform.product.domain.Pincode;
import com.ecommerce.platform.product.domain.SellerDelivery;
import com.ecommerce.platform.product.exception.OptimisticLockException;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.jdbc.core.RowMapper;

import java.sql.Timestamp;
import java.util.Arrays;
import java.util.Collection;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

@Setter
@NoArgsConstructor
public class DeliveryRepositoryImpl implements DeliveryRepository {

    private JdbcQueryExecutor jdbcQueryExecutor;
    private JdbcUpdateExecutor jdbcUpdateExecutor;

    private static final RowMapper<Pincode> PINCODE = (rs, rowNum) -> new Pincode(rs.getString("pincode"), rs.getString("city"), rs.getString("state"),
            Arrays.stream(rs.getString("areas").split("\\|")).filter(a -> !a.isEmpty()).toList(),
            rs.getTimestamp("checked_at") == null ? null : rs.getTimestamp("checked_at").toInstant());

    private static final RowMapper<SellerDelivery.Rule> RULE = (rs, rowNum) ->
            new SellerDelivery.Rule("PIN".equals(rs.getString("kind_code")), rs.getString("place"), rs.getBoolean("allowed"));

    private static final RowMapper<SellerDelivery> DELIVERY = (rs, rowNum) -> SellerDelivery.builder()
            .id(rs.getLong("id"))
            .sellerPartyReferenceId(rs.getString("seller_party_reference_id"))
            .allIndia(rs.getBoolean("all_india"))
            .version(rs.getLong("version"))
            .build();

    @Override
    public Optional<Pincode> findPincode(String pincode) {
        return jdbcQueryExecutor.queryForOptional("SELECT * FROM product.pincode WHERE pincode = ?", PINCODE, pincode);
    }

    @Override
    public void savePincode(Pincode p) {
        jdbcUpdateExecutor.update("INSERT INTO product.pincode (pincode, city, state, areas, checked_at) VALUES (?, ?, ?, ?, ?) "
                        + "ON CONFLICT (pincode) DO UPDATE SET city = EXCLUDED.city, state = EXCLUDED.state, areas = EXCLUDED.areas, checked_at = EXCLUDED.checked_at",
                p.pincode(), p.city(), p.state(), String.join("|", p.areas()), Timestamp.from(p.checkedAt()));
    }

    @Override
    public List<SellerDelivery> findBySellers(Collection<String> sellers) {
        if (sellers.isEmpty()) {
            return List.of();
        }
        List<SellerDelivery> found = jdbcQueryExecutor.queryForList("SELECT * FROM product.seller_delivery WHERE seller_party_reference_id IN ("
                + String.join(", ", Collections.nCopies(sellers.size(), "?")) + ")", DELIVERY, sellers.toArray());
        found.forEach(d -> d.setRules(jdbcQueryExecutor.queryForList("SELECT * FROM product.seller_delivery_rule WHERE delivery_id = ? ORDER BY kind_code, place", RULE, d.getId())));
        return found;
    }

    @Override
    public void save(SellerDelivery d, String user) {
        // A version of null means there were no settings yet. Whoever comes second then finds some, and has to look again.
        int changed = d.getVersion() == null
                ? jdbcUpdateExecutor.update("INSERT INTO product.seller_delivery (seller_party_reference_id, all_india, created_by, updated_by) VALUES (?, ?, ?, ?) "
                        + "ON CONFLICT (seller_party_reference_id) DO NOTHING", d.getSellerPartyReferenceId(), d.isAllIndia(), user, user)
                : jdbcUpdateExecutor.update("UPDATE product.seller_delivery SET all_india = ?, version = version + 1, updated_at = CURRENT_TIMESTAMP, updated_by = ? "
                        + "WHERE seller_party_reference_id = ? AND version = ?", d.isAllIndia(), user, d.getSellerPartyReferenceId(), d.getVersion());
        OptimisticLockException.requireUpdated(changed, "seller_delivery", d.getSellerPartyReferenceId());
        jdbcUpdateExecutor.update("DELETE FROM product.seller_delivery_rule WHERE delivery_id = (SELECT id FROM product.seller_delivery WHERE seller_party_reference_id = ?)",
                d.getSellerPartyReferenceId());
        for (SellerDelivery.Rule rule : d.getRules()) {
            jdbcUpdateExecutor.update("INSERT INTO product.seller_delivery_rule (delivery_id, kind_code, place, allowed) "
                            + "SELECT id, ?, ?, ? FROM product.seller_delivery WHERE seller_party_reference_id = ?",
                    rule.pin() ? "PIN" : "STATE", rule.place(), rule.allowed(), d.getSellerPartyReferenceId());
        }
    }
}
