package com.ecommerce.platform.product.controller;

import com.ecommerce.platform.product.dto.request.HomeOrderRequest;
import com.ecommerce.platform.product.dto.request.ProductReferenceRequest;
import com.ecommerce.platform.product.dto.request.SaveDealRequest;
import com.ecommerce.platform.product.dto.request.SaveHomeSectionRequest;
import com.ecommerce.platform.product.dto.response.HomeSectionResponse;
import com.ecommerce.platform.product.dto.response.ProductResponse;
import com.ecommerce.platform.product.service.HomeService;
import com.ecommerce.platform.product.service.ProductService;
import com.ecommerce.platform.web.dto.response.ApiResponse;
import com.ecommerce.platform.web.security.RequiresPermission;
import jakarta.validation.Valid;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;

/** What staff decide about the front page of the shop, and about deals. Sellers cannot: they lack PRODUCT_ALL. */
@RestController
@RequestMapping("/api/v1/product")
@Setter
@NoArgsConstructor
public class HomeController {

    private HomeService homeService;
    private ProductService productService;

    @PostMapping("/home/list")
    @RequiresPermission({"PRODUCT_READ", "PRODUCT_ALL"})
    public ApiResponse<List<HomeSectionResponse>> list() {
        return ApiResponse.success(homeService.list(), "Sections retrieved");
    }

    @PostMapping("/home/save")
    @RequiresPermission({"PRODUCT_WRITE", "PRODUCT_ALL"})
    public ApiResponse<HomeSectionResponse> save(@Valid @RequestBody SaveHomeSectionRequest request) {
        return ApiResponse.success(homeService.save(request), "Section saved");
    }

    @PostMapping("/home/order")
    @RequiresPermission({"PRODUCT_WRITE", "PRODUCT_ALL"})
    public ApiResponse<List<HomeSectionResponse>> order(@Valid @RequestBody HomeOrderRequest request) {
        return ApiResponse.success(homeService.reorder(request), "Order saved");
    }

    @PostMapping("/home/delete")
    @RequiresPermission({"PRODUCT_WRITE", "PRODUCT_ALL"})
    public ApiResponse<Void> delete(@Valid @RequestBody ProductReferenceRequest request) {
        homeService.delete(request.getReferenceId());
        return ApiResponse.success(null, "Section removed");
    }

    @PostMapping("/home/image")
    @RequiresPermission({"PRODUCT_WRITE", "PRODUCT_ALL"})
    public ApiResponse<String> image(@RequestParam("file") MultipartFile file) throws IOException {
        return ApiResponse.success(homeService.addImage(file.getBytes()), "Picture added");
    }

    @PostMapping("/deal/list")
    @RequiresPermission({"PRODUCT_READ", "PRODUCT_ALL"})
    public ApiResponse<List<ProductResponse>> deals() {
        return ApiResponse.success(productService.getDeals(), "Deals retrieved");
    }

    @PostMapping("/deal/save")
    @RequiresPermission({"PRODUCT_WRITE", "PRODUCT_ALL"})
    public ApiResponse<ProductResponse> saveDeal(@Valid @RequestBody SaveDealRequest request) {
        return ApiResponse.success(productService.saveDeal(request), "Deal saved");
    }

    @PostMapping("/deal/remove")
    @RequiresPermission({"PRODUCT_WRITE", "PRODUCT_ALL"})
    public ApiResponse<ProductResponse> removeDeal(@Valid @RequestBody ProductReferenceRequest request) {
        return ApiResponse.success(productService.removeDeal(request.getReferenceId()), "Deal ended");
    }
}
