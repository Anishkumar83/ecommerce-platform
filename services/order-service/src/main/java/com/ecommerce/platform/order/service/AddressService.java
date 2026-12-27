package com.ecommerce.platform.order.service;

import com.ecommerce.platform.order.dto.request.SaveAddressRequest;
import com.ecommerce.platform.order.dto.response.SavedAddressResponse;

import java.util.List;

/** The address book of whoever is asking. Every answer is the whole book, the preferred address first. */
public interface AddressService {

    List<SavedAddressResponse> getMine();

    List<SavedAddressResponse> save(SaveAddressRequest request);

    List<SavedAddressResponse> delete(String referenceId);
}
