package com.ecommerce.platform.identity.service;

import com.ecommerce.platform.identity.dto.request.RegisterCustomerRequest;

/** Creates shop accounts, once the email address is confirmed. */
public interface SignUpService {

    /** Sends a code. Gives no hint whether the address already has an account; only the mail itself says so. */
    void start(RegisterCustomerRequest request);

    /** Creates the account if the code is right, and returns its email address. */
    String confirm(String email, String code);
}
