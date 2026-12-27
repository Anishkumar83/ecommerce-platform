package com.ecommerce.platform.product.repository;

import com.ecommerce.platform.product.dto.response.ProductSizeResponse;
import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.product.domain.Product;
import com.ecommerce.platform.product.dto.request.ProductSearchRequest;
import com.ecommerce.platform.product.dto.request.ShopSearchRequest;
import com.ecommerce.platform.product.dto.response.ProductStatsResponse;
import com.ecommerce.platform.product.dto.response.ShopCategoryResponse;
import com.ecommerce.platform.product.dto.response.ShopFiltersResponse;
import com.ecommerce.platform.product.dto.response.StockMovementResponse;

import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/** Where a method takes sellers, null means every seller and an empty collection means none. */
public interface ProductRepository {

    Product save(Product product);

    void update(Product product);

    void updateStatus(Long id, String statusCode, String updatedBy, Long expectedVersion);

    /** Saves the deal price and its times, or takes them away when they are null. */
    void updateDeal(Product product, String updatedBy, Long expectedVersion);

    /** Products with a deal: running and coming ones first, then those that are over. */
    List<Product> findDeals();

    Optional<Product> findByReferenceId(String referenceId);

    boolean skuTaken(String sellerPartyReferenceId, String sku, Long exceptId);

    PageResult<Product> search(ProductSearchRequest request, Collection<String> sellers);

    /**
     * Changes the stock in place, so two changes at once cannot lose one.
     *
     * @param sizeCode null for a product without sizes
     * @return false if it would drop below zero. The caller then has to roll back
     */
    boolean adjustStock(Long productId, String sizeCode, int change, String updatedBy);

    /** @param sourceReference the checkout that caused it, or null */
    void addMovement(Long productId, String sizeCode, String referenceId, int change, String reasonCode, String note, String createdBy, String sourceReference);

    /** Adds to the history of the product. */
    void addEvent(Long productId, String eventCode, String detail, String createdBy);

    record TakenUnits(Long productId, String sizeCode, int units) {
    }

    /** What the source took and has not given back. Locks those products until the transaction ends. */
    List<TakenUnits> lockUnitsTakenBy(String sourceReference);

    /** Sizes by product id, smallest first. Products without sizes are absent. */
    Map<Long, List<ProductSizeResponse>> findSizes(Collection<Long> productIds);

    void addSize(Long productId, String sizeCode);

    /** False when it still has stock. */
    boolean removeSize(Long productId, String sizeCode);

    /** Ids by reference. Locks these products until the transaction ends. */
    Map<String, Long> lockByReference(Collection<String> referenceIds);

    /** Whether goods of this return have been counted already. */
    boolean hasReturned(String sourceReference);

    String findReferenceId(Long productId);

    /** Products on sale from these sellers. */
    PageResult<Product> searchShop(ShopSearchRequest request, Collection<String> sellers);

    List<Product> findOnSale(Collection<String> referenceIds, Collection<String> sellers);

    /** What the same search can be narrowed by. */
    ShopFiltersResponse findShopFilters(ShopSearchRequest request, Collection<String> sellers);

    /** Categories with something on sale, in shop order. */
    List<ShopCategoryResponse> findShopCategories(Collection<String> sellers);

    PageResult<StockMovementResponse> findMovements(Long productId, int page, int size);

    ProductStatsResponse stats(Collection<String> sellers);
}
