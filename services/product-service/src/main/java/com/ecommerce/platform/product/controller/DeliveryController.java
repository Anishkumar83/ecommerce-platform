package com.ecommerce.platform.product.controller;

import com.ecommerce.platform.product.dto.request.DeliveryCheckRequest;
import com.ecommerce.platform.product.dto.request.PincodeRequest;
import com.ecommerce.platform.product.dto.request.SaveSellerDeliveryRequest;
import com.ecommerce.platform.product.dto.request.SellerDeliveryRequest;
import com.ecommerce.platform.product.dto.response.DeliveryCheckResponse;
import com.ecommerce.platform.product.dto.response.PincodeResponse;
import com.ecommerce.platform.product.dto.response.SellerDeliveryResponse;
import com.ecommerce.platform.product.service.DeliveryService;
import com.ecommerce.platform.web.dto.response.ApiResponse;
import com.ecommerce.platform.web.security.PublicEndpoint;
import com.ecommerce.platform.web.security.RequiresPermission;
import jakarta.validation.Valid;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** PIN codes and where things can be delivered: open for customers, and the settings of a seller for the back office. */
@RestController
@RequestMapping("/api/v1")
@Setter
@NoArgsConstructor
public class DeliveryController {

    private DeliveryService deliveryService;

    @PostMapping("/shop/pincode")
    @PublicEndpoint
    public ApiResponse<PincodeResponse> pincode(@Valid @RequestBody PincodeRequest request) {
        return ApiResponse.success(deliveryService.lookUp(request.pincode()), "PIN code retrieved");
    }

    @PostMapping("/shop/delivery")
    @PublicEndpoint
    public ApiResponse<DeliveryCheckResponse> check(@Valid @RequestBody DeliveryCheckRequest request) {
        return ApiResponse.success(deliveryService.check(request), "Delivery checked");
    }

    @PostMapping("/product/delivery/detail")
    @RequiresPermission("PRODUCT_READ")
    public ApiResponse<SellerDeliveryResponse> detail(@Valid @RequestBody SellerDeliveryRequest request) {
        return ApiResponse.success(deliveryService.getSeller(request.sellerPartyReferenceId()), "Delivery areas retrieved");
    }

    @PostMapping("/product/delivery/save")
    @RequiresPermission("PRODUCT_WRITE")
    public ApiResponse<SellerDeliveryResponse> save(@Valid @RequestBody SaveSellerDeliveryRequest request) {
        return ApiResponse.success(deliveryService.saveSeller(request), "Delivery areas saved");
    }
}
