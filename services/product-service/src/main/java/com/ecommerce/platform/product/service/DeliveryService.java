package com.ecommerce.platform.product.service;

import com.ecommerce.platform.product.domain.Product;
import com.ecommerce.platform.product.dto.request.DeliveryCheckRequest;
import com.ecommerce.platform.product.dto.request.SaveSellerDeliveryRequest;
import com.ecommerce.platform.product.dto.response.DeliveryCheckResponse;
import com.ecommerce.platform.product.dto.response.PincodeResponse;
import com.ecommerce.platform.product.dto.response.SellerDeliveryResponse;

import java.util.Collection;

public interface DeliveryService {

    PincodeResponse lookUp(String pincode);

    DeliveryCheckResponse check(DeliveryCheckRequest request);

    /** Throws when one of these products does not go to this PIN code. */
    void requireDeliverable(Collection<Product> products, String pincode);

    SellerDeliveryResponse getSeller(String sellerPartyReferenceId);

    SellerDeliveryResponse saveSeller(SaveSellerDeliveryRequest request);
}
