package com.ecommerce.platform.order.repository;

import com.ecommerce.platform.order.domain.CustomerAddress;

import java.util.List;

public interface AddressRepository {

    /** Lets one change at a time through per customer, until the transaction ends. */
    void lock(String customer);

    /** The preferred one first, then the newest. */
    List<CustomerAddress> findByCustomer(String customer);

    void insert(CustomerAddress address, String user);

    void update(CustomerAddress address, String user);

    void delete(Long id);

    /** Makes this the only preferred address of the customer. */
    void prefer(String customer, String referenceId, String user);
}
