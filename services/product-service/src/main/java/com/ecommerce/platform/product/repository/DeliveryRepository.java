package com.ecommerce.platform.product.repository;

import com.ecommerce.platform.product.domain.Pincode;
import com.ecommerce.platform.product.domain.SellerDelivery;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

/** The master of PIN codes, and where sellers deliver. */
public interface DeliveryRepository {

    Optional<Pincode> findPincode(String pincode);

    void savePincode(Pincode pincode);

    /** Sellers without settings are missing from the answer. */
    List<SellerDelivery> findBySellers(Collection<String> sellers);

    void save(SellerDelivery delivery, String user);
}
