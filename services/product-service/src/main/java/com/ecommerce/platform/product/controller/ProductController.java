package com.ecommerce.platform.product.controller;

import com.ecommerce.platform.product.dto.request.ReturnStockRequest;
import com.ecommerce.platform.product.dto.request.AdjustStockRequest;
import com.ecommerce.platform.product.dto.request.CategoryReferenceRequest;
import com.ecommerce.platform.product.dto.request.ProductImageRequest;
import com.ecommerce.platform.product.dto.request.ReleaseStockRequest;
import com.ecommerce.platform.product.dto.request.ReserveStockRequest;
import com.ecommerce.platform.product.dto.request.ProductReferenceRequest;
import com.ecommerce.platform.product.dto.request.ProductSearchRequest;
import com.ecommerce.platform.product.dto.request.ProductStatusRequest;
import com.ecommerce.platform.product.dto.request.SaveAttributeRequest;
import com.ecommerce.platform.product.dto.request.SaveCategoryRequest;
import com.ecommerce.platform.product.dto.request.SaveProductRequest;
import com.ecommerce.platform.product.dto.request.SellerSearchRequest;
import com.ecommerce.platform.product.dto.request.StockHistoryRequest;
import com.ecommerce.platform.product.dto.response.AttributeResponse;
import com.ecommerce.platform.product.dto.response.CategoryAttributeResponse;
import com.ecommerce.platform.product.dto.response.CategoryResponse;
import com.ecommerce.platform.product.dto.response.ProductResponse;
import com.ecommerce.platform.product.dto.response.ProductStatsResponse;
import com.ecommerce.platform.product.dto.response.ReservedLineResponse;
import com.ecommerce.platform.product.dto.response.SellerResponse;
import com.ecommerce.platform.product.dto.response.StockMovementResponse;
import com.ecommerce.platform.product.service.AttributeService;
import com.ecommerce.platform.product.service.CategoryService;
import com.ecommerce.platform.product.service.ProductService;
import com.ecommerce.platform.product.service.ShopService;
import com.ecommerce.platform.web.dto.response.ApiResponse;
import com.ecommerce.platform.web.dto.response.PageDto;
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

@RestController
@RequestMapping("/api/v1/product")
@Setter
@NoArgsConstructor
public class ProductController {

    private ProductService productService;
    private CategoryService categoryService;
    private AttributeService attributeService;
    private ShopService shopService;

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

    @PostMapping("/image/upload")
    @RequiresPermission("PRODUCT_WRITE")
    public ApiResponse<ProductResponse> imageUpload(@RequestParam("referenceId") String referenceId, @RequestParam("file") MultipartFile file) throws IOException {
        return ApiResponse.success(productService.addImage(referenceId, file.getBytes()), "Picture added");
    }

    @PostMapping("/image/delete")
    @RequiresPermission("PRODUCT_WRITE")
    public ApiResponse<ProductResponse> imageDelete(@Valid @RequestBody ProductImageRequest request) {
        return ApiResponse.success(productService.deleteImage(request), "Picture removed");
    }

    @PostMapping("/image/main")
    @RequiresPermission("PRODUCT_WRITE")
    public ApiResponse<ProductResponse> imageMain(@Valid @RequestBody ProductImageRequest request) {
        return ApiResponse.success(productService.makeMainImage(request), "Main picture changed");
    }

    /** For order-service. Sellers cannot call these three: they lack PRODUCT_ALL. */
    @PostMapping("/stock/reserve")
    @RequiresPermission({"PRODUCT_WRITE", "PRODUCT_ALL"})
    public ApiResponse<List<ReservedLineResponse>> stockReserve(@Valid @RequestBody ReserveStockRequest request) {
        return ApiResponse.success(shopService.reserve(request), "Stock reserved");
    }

    @PostMapping("/stock/release")
    @RequiresPermission({"PRODUCT_WRITE", "PRODUCT_ALL"})
    public ApiResponse<Void> stockRelease(@Valid @RequestBody ReleaseStockRequest request) {
        shopService.release(request);
        return ApiResponse.success(null, "Stock released");
    }

    @PostMapping("/stock/return")
    @RequiresPermission({"PRODUCT_WRITE", "PRODUCT_ALL"})
    public ApiResponse<Void> stockReturn(@Valid @RequestBody ReturnStockRequest request) {
        shopService.takeBack(request);
        return ApiResponse.success(null, "Returned goods are in stock");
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

    @PostMapping("/category/attributes")
    @RequiresPermission("PRODUCT_READ")
    public ApiResponse<List<CategoryAttributeResponse>> categoryAttributes(@Valid @RequestBody CategoryReferenceRequest request) {
        return ApiResponse.success(attributeService.findForCategory(request.referenceId()), "Attributes retrieved");
    }

    @PostMapping("/attribute/list")
    @RequiresPermission("PRODUCT_READ")
    public ApiResponse<List<AttributeResponse>> attributeList() {
        return ApiResponse.success(attributeService.list(), "Attributes retrieved");
    }

    @PostMapping("/attribute/save")
    @RequiresPermission({"PRODUCT_WRITE", "PRODUCT_ALL"})
    public ApiResponse<AttributeResponse> attributeSave(@Valid @RequestBody SaveAttributeRequest request) {
        return ApiResponse.success(attributeService.save(request), "Attribute saved");
    }
}
