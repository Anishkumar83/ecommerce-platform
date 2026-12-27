package com.ecommerce.platform.order.domain;

import com.ecommerce.platform.order.dto.request.CheckoutRequest;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CustomerAddress {
    private Long id;
    private String referenceId;
    private String customerUserReferenceId;
    private CheckoutRequest.Address address;
    private boolean preferred;
    private Long version;
}
