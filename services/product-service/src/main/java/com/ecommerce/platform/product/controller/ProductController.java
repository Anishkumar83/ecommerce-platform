package com.ecommerce.platform.product.controller;

import com.ecommerce.platform.product.dto.request.AdjustStockRequest;
import com.ecommerce.platform.product.dto.request.ProductReferenceRequest;
import com.ecommerce.platform.product.dto.request.ProductSearchRequest;
import com.ecommerce.platform.product.dto.request.ProductStatusRequest;
import com.ecommerce.platform.product.dto.request.SaveCategoryRequest;
import com.ecommerce.platform.product.dto.request.SaveProductRequest;
import com.ecommerce.platform.product.dto.request.SellerSearchRequest;
import com.ecommerce.platform.product.dto.request.StockHistoryRequest;
import com.ecommerce.platform.product.dto.response.CategoryResponse;
import com.ecommerce.platform.product.dto.response.ProductResponse;
import com.ecommerce.platform.product.dto.response.ProductStatsResponse;
import com.ecommerce.platform.product.dto.response.SellerResponse;
import com.ecommerce.platform.product.dto.response.StockMovementResponse;
import com.ecommerce.platform.product.service.CategoryService;
import com.ecommerce.platform.product.service.ProductService;
import com.ecommerce.platform.web.dto.response.ApiResponse;
import com.ecommerce.platform.web.dto.response.PageDto;
import com.ecommerce.platform.web.security.RequiresPermission;
import jakarta.validation.Valid;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/product")
@Setter
@NoArgsConstructor
public class ProductController {

    private ProductService productService;
    private CategoryService categoryService;

    @PostMapping("/create")
    @RequiresPermission("PRODUCT_WRITE")
    public ApiResponse<ProductResponse> create(@Valid @RequestBody SaveProductRequest request) {
        return ApiResponse.success(productService.create(request), "Product created");
    }

    @PostMapping("/update")
    @RequiresPermission("PRODUCT_WRITE")
    public ApiResponse<ProductResponse> update(@Valid @RequestBody SaveProductRequest request) {
        return ApiResponse.success(productService.update(request), "Product updated");
    }

    @PostMapping("/status")
    @RequiresPermission("PRODUCT_WRITE")
    public ApiResponse<ProductResponse> status(@Valid @RequestBody ProductStatusRequest request) {
        return ApiResponse.success(productService.updateStatus(request), "Product status updated");
    }

    @PostMapping("/detail")
    @RequiresPermission("PRODUCT_READ")
    public ApiResponse<ProductResponse> detail(@Valid @RequestBody ProductReferenceRequest request) {
        return ApiResponse.success(productService.getDetail(request.getReferenceId()), "Product retrieved");
    }

    @PostMapping("/search")
    @RequiresPermission("PRODUCT_READ")
    public ApiResponse<PageDto<ProductResponse>> search(@Valid @RequestBody ProductSearchRequest request) {
        return ApiResponse.success(PageDto.from(productService.search(request)), "Products retrieved");
    }

    @PostMapping("/stats")
    @RequiresPermission("PRODUCT_READ")
    public ApiResponse<ProductStatsResponse> stats() {
        return ApiResponse.success(productService.getStats(), "Product figures retrieved");
    }

    @PostMapping("/sellers")
    @RequiresPermission("PRODUCT_READ")
    public ApiResponse<List<SellerResponse>> sellers(@RequestBody(required = false) SellerSearchRequest request) {
        return ApiResponse.success(productService.getSellers(request == null ? null : request.query()), "Sellers retrieved");
    }

    @PostMapping("/stock/adjust")
    @RequiresPermission("PRODUCT_WRITE")
    public ApiResponse<ProductResponse> stockAdjust(@Valid @RequestBody AdjustStockRequest request) {
        return ApiResponse.success(productService.adjustStock(request), "Stock updated");
    }

    @PostMapping("/stock/history")
    @RequiresPermission("PRODUCT_READ")
    public ApiResponse<PageDto<StockMovementResponse>> stockHistory(@Valid @RequestBody StockHistoryRequest request) {
        return ApiResponse.success(PageDto.from(productService.getStockHistory(request)), "Stock history retrieved");
    }

    @PostMapping("/category/save")
    @RequiresPermission({"PRODUCT_WRITE", "PRODUCT_ALL"})
    public ApiResponse<CategoryResponse> categorySave(@Valid @RequestBody SaveCategoryRequest request) {
        return ApiResponse.success(categoryService.save(request), "Category saved");
    }

    @PostMapping("/category/list")
    @RequiresPermission("PRODUCT_READ")
    public ApiResponse<List<CategoryResponse>> categoryList() {
        return ApiResponse.success(categoryService.list(), "Categories retrieved");
    }
}
