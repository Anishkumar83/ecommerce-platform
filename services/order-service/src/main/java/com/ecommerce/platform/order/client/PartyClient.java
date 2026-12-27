package com.ecommerce.platform.order.client;

import java.util.Set;

public interface PartyClient {

    /** The sellers the current caller is linked to, asked with the caller's own token. */
    Set<String> findOwnSellers();
}
