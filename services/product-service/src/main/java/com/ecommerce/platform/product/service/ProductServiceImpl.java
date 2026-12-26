package com.ecommerce.platform.product.service;

import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.product.client.PartyClient;
import com.ecommerce.platform.product.constants.ReferenceIdPrefix;
import com.ecommerce.platform.product.domain.Category;
import com.ecommerce.platform.product.domain.Product;
import com.ecommerce.platform.product.dto.request.AdjustStockRequest;
import com.ecommerce.platform.product.dto.request.ProductSearchRequest;
import com.ecommerce.platform.product.dto.request.ProductStatusRequest;
import com.ecommerce.platform.product.dto.request.SaveProductRequest;
import com.ecommerce.platform.product.dto.request.StockHistoryRequest;
import com.ecommerce.platform.product.dto.response.ProductResponse;
import com.ecommerce.platform.product.dto.response.ProductStatsResponse;
import com.ecommerce.platform.product.dto.response.SellerResponse;
import com.ecommerce.platform.product.dto.response.StockMovementResponse;
import com.ecommerce.platform.product.exception.ProductException;
import com.ecommerce.platform.product.repository.CategoryRepository;
import com.ecommerce.platform.product.repository.ProductRepository;
import com.ecommerce.platform.product.util.ReferenceIdGenerator;
import com.ecommerce.platform.web.security.AccessDeniedException;
import com.ecommerce.platform.web.security.Caller;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Setter
@NoArgsConstructor
public class ProductServiceImpl implements ProductService {

    private static final String ALL_PRODUCTS = "PRODUCT_ALL";
    private static final int DEFAULT_LOW_STOCK = 5;

    private ProductRepository productRepository;
    private CategoryRepository categoryRepository;
    private PartyClient partyClient;

    @Override
    @Transactional
    public ProductResponse create(SaveProductRequest request) {
        SellerResponse seller = requireSeller(request.getSellerPartyReferenceId());
        Product product = Product.builder()
                .referenceId(ReferenceIdGenerator.generate(ReferenceIdPrefix.PRODUCT))
                .sellerPartyReferenceId(seller.partyReferenceId())
                .statusCode("DRAFT")
                .createdBy(Caller.current().subject())
                .build();
        apply(request, seller, product);
        return toResponse(productRepository.save(product));
    }

    @Override
    @Transactional
    public ProductResponse update(SaveProductRequest request) {
        if (request.getReferenceId() == null || request.getVersion() == null) {
            throw ProductException.invalid("The product reference or version is missing.");
        }
        Product product = requireProduct(request.getReferenceId());
        if (!product.getSellerPartyReferenceId().equals(request.getSellerPartyReferenceId())) {
            throw ProductException.invalid("A product cannot move to another seller.");
        }
        apply(request, requireSeller(product.getSellerPartyReferenceId()), product);
        product.setVersion(request.getVersion());
        productRepository.update(product);
        return getDetail(product.getReferenceId());
    }

    private void apply(SaveProductRequest request, SellerResponse seller, Product product) {
        Category category = categoryRepository.findByReferenceId(request.getCategoryReferenceId())
                .orElseThrow(() -> ProductException.invalid("This category does not exist."));
        if (!"ACTV".equals(category.getActiveCode()) && !category.getId().equals(product.getCategoryId())) {
            throw ProductException.invalid("This category is no longer in use.");
        }
        String sku = request.getSku().trim();
        if (productRepository.skuTaken(product.getSellerPartyReferenceId(), sku, product.getId())) {
            throw ProductException.conflict(seller.name() + " already has a product with SKU " + sku + ".");
        }
        product.setSellerName(seller.name());
        product.setCategoryId(category.getId());
        product.setSku(sku);
        product.setName(request.getName().trim());
        product.setDescription(request.getDescription());
        product.setPrice(request.getPrice());
        product.setCurrencyCode(request.getCurrencyCode());
        product.setLowStockThreshold(request.getLowStockThreshold() == null ? DEFAULT_LOW_STOCK : request.getLowStockThreshold());
        product.setUpdatedBy(Caller.current().subject());
    }

    @Override
    @Transactional
    public ProductResponse updateStatus(ProductStatusRequest request) {
        Product product = requireProduct(request.getReferenceId());
        if ("ACTIVE".equals(request.getStatusCode()) && !requireSeller(product.getSellerPartyReferenceId()).canPublish()) {
            throw ProductException.conflict(product.getSellerName() + " is not an active seller, so this product cannot be published.");
        }
        productRepository.updateStatus(product.getId(), request.getStatusCode(), Caller.current().subject(), request.getVersion());
        return getDetail(product.getReferenceId());
    }

    @Override
    public ProductResponse getDetail(String referenceId) {
        return toResponse(requireProduct(referenceId));
    }

    @Override
    public PageResult<ProductResponse> search(ProductSearchRequest request) {
        return productRepository.search(request, visibleSellers()).map(ProductServiceImpl::toResponse);
    }

    @Override
    public ProductStatsResponse getStats() {
        return productRepository.stats(visibleSellers());
    }

    @Override
    @Transactional
    public ProductResponse adjustStock(AdjustStockRequest request) {
        int change = request.getQuantityChange();
        if (change == 0) {
            throw ProductException.invalid("Enter how many units to add or remove.");
        }
        Product product = requireProduct(request.getReferenceId());
        String user = Caller.current().subject();
        if (!productRepository.adjustStock(product.getId(), change, user)) {
            throw ProductException.conflict("There are not that many units in stock.");
        }
        productRepository.addMovement(product.getId(), ReferenceIdGenerator.generate(ReferenceIdPrefix.STOCK_MOVEMENT),
                change, request.getReasonCode(), request.getNote(), user);
        return getDetail(product.getReferenceId());
    }

    @Override
    public PageResult<StockMovementResponse> getStockHistory(StockHistoryRequest request) {
        return productRepository.findMovements(requireProduct(request.getReferenceId()).getId(), request.getPage(), request.getSize());
    }

    @Override
    public List<SellerResponse> getSellers(String query) {
        return partyClient.findSellers(query);
    }

    /** Null for staff, who see every seller. */
    private Set<String> visibleSellers() {
        return Caller.current().has(ALL_PRODUCTS) ? null
                : partyClient.findSellers(null).stream().map(SellerResponse::partyReferenceId).collect(Collectors.toSet());
    }

    /** party-service only returns parties the caller may see, so finding the seller is also the access check. */
    private SellerResponse requireSeller(String partyReferenceId) {
        return partyClient.findSeller(partyReferenceId)
                .orElseThrow(() -> new AccessDeniedException("This is not a seller you can work with."));
    }

    private Product requireProduct(String referenceId) {
        Set<String> sellers = visibleSellers();
        return productRepository.findByReferenceId(referenceId)
                .filter(p -> sellers == null || sellers.contains(p.getSellerPartyReferenceId()))
                .orElseThrow(() -> ProductException.notFound("This product does not exist, or it belongs to another seller."));
    }

    private static ProductResponse toResponse(Product p) {
        String stock = p.getStockQuantity() == 0 ? "OUT" : p.getStockQuantity() <= p.getLowStockThreshold() ? "LOW" : "IN";
        return new ProductResponse(p.getReferenceId(), p.getSellerPartyReferenceId(), p.getSellerName(), p.getCategoryReferenceId(), p.getCategoryName(),
                p.getSku(), p.getName(), p.getDescription(), p.getPrice(), p.getCurrencyCode(), p.getStockQuantity(), p.getLowStockThreshold(), stock,
                p.getStatusCode(), p.getVersion(), p.getCreatedAt(), p.getUpdatedAt(), p.getUpdatedBy());
    }
}
