package com.ecommerce.platform.product.client;

import com.ecommerce.platform.product.domain.Pincode;

import java.util.Optional;

/** The public PIN code service of India Post. */
public interface PincodeClient {

    /** Empty when it does not know the PIN code. Throws when it gives no usable answer. */
    Optional<Pincode> find(String pincode);
}
