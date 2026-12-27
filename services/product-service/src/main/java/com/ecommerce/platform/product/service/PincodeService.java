package com.ecommerce.platform.product.service;

import com.ecommerce.platform.product.domain.Pincode;

import java.util.Optional;

public interface PincodeService {

    /** For typing an address: asks India Post, and the master when that gives no answer. Empty when the PIN code does not exist. */
    Optional<Pincode> lookUp(String pincode);

    /** For decisions, which must be quick: asks the master, and India Post only about what is missing there. */
    Optional<Pincode> find(String pincode);
}
