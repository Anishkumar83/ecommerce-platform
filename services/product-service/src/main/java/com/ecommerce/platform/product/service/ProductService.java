package com.ecommerce.platform.product.service;

import com.ecommerce.platform.product.dto.request.SaveDealRequest;
import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.product.dto.request.AdjustStockRequest;
import com.ecommerce.platform.product.dto.request.ProductImageRequest;
import com.ecommerce.platform.product.dto.request.ProductSearchRequest;
import com.ecommerce.platform.product.dto.request.ProductStatusRequest;
import com.ecommerce.platform.product.dto.request.SaveProductRequest;
import com.ecommerce.platform.product.dto.request.StockHistoryRequest;
import com.ecommerce.platform.product.dto.response.ProductResponse;
import com.ecommerce.platform.product.dto.response.ProductStatsResponse;
import com.ecommerce.platform.product.dto.response.SellerResponse;
import com.ecommerce.platform.product.dto.response.StockMovementResponse;

import java.util.List;

/** Staff work with every product. Everyone else only with those of the sellers their login is linked to. */
public interface ProductService {

    ProductResponse create(SaveProductRequest request);

    ProductResponse update(SaveProductRequest request);

    ProductResponse updateStatus(ProductStatusRequest request);

    ProductResponse getDetail(String referenceId);

    PageResult<ProductResponse> search(ProductSearchRequest request);

    ProductStatsResponse getStats();

    ProductResponse adjustStock(AdjustStockRequest request);

    PageResult<StockMovementResponse> getStockHistory(StockHistoryRequest request);

    /** @param content a JPEG, PNG or WebP file */
    ProductResponse addImage(String referenceId, byte[] content);

    ProductResponse deleteImage(ProductImageRequest request);

    ProductResponse makeMainImage(ProductImageRequest request);

    /** Who the caller may add products for. */
    List<SellerResponse> getSellers(String query);

    /** Products with a deal, also those that have not started or are over. */
    List<ProductResponse> getDeals();

    ProductResponse saveDeal(SaveDealRequest request);

    ProductResponse removeDeal(String referenceId);
}
