package com.ecommerce.platform.product.service;

import com.ecommerce.platform.product.dto.request.ReturnStockRequest;
import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.product.domain.ProductImage;
import com.ecommerce.platform.product.dto.request.ReleaseStockRequest;
import com.ecommerce.platform.product.dto.request.ReserveStockRequest;
import com.ecommerce.platform.product.dto.request.ShopSearchRequest;
import com.ecommerce.platform.product.dto.response.ReservedLineResponse;
import com.ecommerce.platform.product.dto.response.ShopCategoryResponse;
import com.ecommerce.platform.product.dto.response.ShopFiltersResponse;
import com.ecommerce.platform.product.dto.response.ShopProductResponse;

import java.util.List;

/** What customers see and buy: products on sale from sellers who may trade. */
public interface ShopService {

    PageResult<ShopProductResponse> search(ShopSearchRequest request);

    /** Products that are not on sale are left out. */
    List<ShopProductResponse> findOnSale(List<String> referenceIds);

    ShopProductResponse getDetail(String referenceId);

    /** What the same search can be narrowed by. */
    ShopFiltersResponse getFilters(ShopSearchRequest request);

    List<ShopCategoryResponse> getCategories();

    ProductImage getImage(String referenceId);

    /** Takes the stock for a checkout: all of it, or none. */
    List<ReservedLineResponse> reserve(ReserveStockRequest request);

    /** Gives back what a checkout took. Doing it twice changes nothing. */
    void release(ReleaseStockRequest request);

    /** Puts goods that customers sent back on the shelf again. Safe to repeat. */
    void takeBack(ReturnStockRequest request);
}
