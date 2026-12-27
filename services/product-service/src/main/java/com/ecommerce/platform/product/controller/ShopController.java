package com.ecommerce.platform.product.controller;

import com.ecommerce.platform.product.dto.response.ShopHomeSectionResponse;
import com.ecommerce.platform.product.service.HomeService;
import com.ecommerce.platform.product.domain.ProductImage;
import com.ecommerce.platform.product.dto.request.ProductListRequest;
import com.ecommerce.platform.product.dto.request.ProductReferenceRequest;
import com.ecommerce.platform.product.dto.request.ShopSearchRequest;
import com.ecommerce.platform.product.dto.response.ShopCategoryResponse;
import com.ecommerce.platform.product.dto.response.ShopFiltersResponse;
import com.ecommerce.platform.product.dto.response.ShopProductResponse;
import com.ecommerce.platform.product.service.ShopService;
import com.ecommerce.platform.web.dto.response.ApiResponse;
import com.ecommerce.platform.web.dto.response.PageDto;
import com.ecommerce.platform.web.security.PublicEndpoint;
import jakarta.validation.Valid;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;
import java.util.List;

/** The shop window. Open to everybody, so it only ever returns what customers may see. */
@RestController
@RequestMapping("/api/v1/shop")
@Setter
@NoArgsConstructor
public class ShopController {

    private ShopService shopService;
    private HomeService homeService;

    @PostMapping("/home")
    @PublicEndpoint
    public ApiResponse<List<ShopHomeSectionResponse>> home() {
        return ApiResponse.success(homeService.show(), "Front page retrieved");
    }

    @PostMapping("/products/search")
    @PublicEndpoint
    public ApiResponse<PageDto<ShopProductResponse>> search(@Valid @RequestBody ShopSearchRequest request) {
        return ApiResponse.success(PageDto.from(shopService.search(request)), "Products retrieved");
    }

    @PostMapping("/products/filters")
    @PublicEndpoint
    public ApiResponse<ShopFiltersResponse> filters(@Valid @RequestBody ShopSearchRequest request) {
        return ApiResponse.success(shopService.getFilters(request), "Filters retrieved");
    }

    @PostMapping("/products/list")
    @PublicEndpoint
    public ApiResponse<List<ShopProductResponse>> list(@Valid @RequestBody ProductListRequest request) {
        return ApiResponse.success(shopService.findOnSale(request.referenceIds()), "Products retrieved");
    }

    @PostMapping("/products/detail")
    @PublicEndpoint
    public ApiResponse<ShopProductResponse> detail(@Valid @RequestBody ProductReferenceRequest request) {
        return ApiResponse.success(shopService.getDetail(request.getReferenceId()), "Product retrieved");
    }

    @PostMapping("/categories")
    @PublicEndpoint
    public ApiResponse<List<ShopCategoryResponse>> categories() {
        return ApiResponse.success(shopService.getCategories(), "Categories retrieved");
    }

    /** The one GET endpoint of the platform: browsers load and cache pictures with GET. See ADR-0010. */
    @GetMapping("/images/{referenceId}")
    @PublicEndpoint
    public ResponseEntity<byte[]> image(@PathVariable("referenceId") String referenceId) {
        ProductImage image = homeService.findImage(referenceId).orElseGet(() -> shopService.getImage(referenceId));
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(image.contentType()))
                .cacheControl(CacheControl.maxAge(Duration.ofDays(365)).cachePublic().immutable())
                .header("X-Content-Type-Options", "nosniff")
                .body(image.data());
    }
}
