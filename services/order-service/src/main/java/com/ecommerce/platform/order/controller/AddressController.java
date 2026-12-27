package com.ecommerce.platform.order.controller;

import com.ecommerce.platform.order.dto.request.OrderReferenceRequest;
import com.ecommerce.platform.order.dto.request.SaveAddressRequest;
import com.ecommerce.platform.order.dto.response.SavedAddressResponse;
import com.ecommerce.platform.order.service.AddressService;
import com.ecommerce.platform.web.dto.response.ApiResponse;
import com.ecommerce.platform.web.security.RequiresPermission;
import jakarta.validation.Valid;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** The address book of the customer who is signed in. */
@RestController
@RequestMapping("/api/v1/order/mine/address")
@Setter
@NoArgsConstructor
public class AddressController {

    private AddressService addressService;

    @PostMapping("/list")
    @RequiresPermission("ORDER_PLACE")
    public ApiResponse<List<SavedAddressResponse>> list() {
        return ApiResponse.success(addressService.getMine(), "Addresses retrieved");
    }

    @PostMapping("/save")
    @RequiresPermission("ORDER_PLACE")
    public ApiResponse<List<SavedAddressResponse>> save(@Valid @RequestBody SaveAddressRequest request) {
        return ApiResponse.success(addressService.save(request), "Address saved");
    }

    @PostMapping("/delete")
    @RequiresPermission("ORDER_PLACE")
    public ApiResponse<List<SavedAddressResponse>> delete(@Valid @RequestBody OrderReferenceRequest request) {
        return ApiResponse.success(addressService.delete(request.referenceId()), "Address removed");
    }
}
