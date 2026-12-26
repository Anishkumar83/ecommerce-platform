package com.ecommerce.platform.order.service;

import com.ecommerce.platform.order.domain.CustomerOrder;
import com.ecommerce.platform.order.dto.request.CheckoutRequest;

import java.util.List;

/** Turns a cart into orders, and makes sure stock is given back when that does not work out. */
public interface CheckoutService {

    /** One order per seller and currency. Repeating a request id returns the orders it already made. */
    List<CustomerOrder> place(CheckoutRequest request);

    /** Gives the stock of a cancelled order back. When that fails, {@link #finishLooseEnds()} tries again. */
    void releaseCancelled(CustomerOrder order);

    /** Undoes checkouts that stopped halfway and retries stock that could not be given back. */
    void finishLooseEnds();
}
