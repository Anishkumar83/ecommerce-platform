package com.ecommerce.platform.product.service;

import java.time.Instant;
import com.ecommerce.platform.product.dto.request.SaveDealRequest;
import com.ecommerce.platform.product.util.ImageTypes;
import java.math.RoundingMode;
import com.ecommerce.platform.product.dto.response.ProductSizeResponse;
import com.ecommerce.platform.product.domain.ProductRules;
import com.ecommerce.platform.product.constants.SizeScale;
import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.product.client.PartyClient;
import com.ecommerce.platform.product.constants.ReferenceIdPrefix;
import com.ecommerce.platform.product.domain.Category;
import com.ecommerce.platform.product.domain.Product;
import com.ecommerce.platform.product.dto.request.AdjustStockRequest;
import com.ecommerce.platform.product.dto.request.ProductImageRequest;
import com.ecommerce.platform.product.dto.request.ProductSearchRequest;
import com.ecommerce.platform.product.dto.request.ProductStatusRequest;
import com.ecommerce.platform.product.dto.request.SaveProductRequest;
import com.ecommerce.platform.product.dto.request.StockHistoryRequest;
import com.ecommerce.platform.product.dto.response.ProductDetailResponse;
import com.ecommerce.platform.product.dto.response.ProductResponse;
import com.ecommerce.platform.product.dto.response.ProductStatsResponse;
import com.ecommerce.platform.product.dto.response.SellerResponse;
import com.ecommerce.platform.product.dto.response.StockMovementResponse;
import com.ecommerce.platform.product.exception.ProductException;
import com.ecommerce.platform.product.repository.AttributeRepository;
import com.ecommerce.platform.product.repository.CategoryRepository;
import com.ecommerce.platform.product.repository.ProductImageRepository;
import com.ecommerce.platform.product.repository.ProductRepository;
import com.ecommerce.platform.product.util.ReferenceIdGenerator;
import com.ecommerce.platform.web.security.AccessDeniedException;
import com.ecommerce.platform.web.security.Caller;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@Setter
@NoArgsConstructor
public class ProductServiceImpl implements ProductService {

    private static final String ALL_PRODUCTS = "PRODUCT_ALL";
    private static final int MAX_IMAGES = 8;
    private static final int DEFAULT_LOW_STOCK = 5;

    private ProductRepository productRepository;
    private ProductImageRepository productImageRepository;
    private CategoryRepository categoryRepository;
    private AttributeRepository attributeRepository;
    private AttributeService attributeService;
    private CategoryService categoryService;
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
        Category category = apply(request, seller, product);
        Product saved = productRepository.save(product);
        attributeService.chooseOptions(saved.getId(), category, request.getOptionReferenceIds(), true, false);
        chooseSizes(saved, category, request.getSizeCodes());
        remember(saved, "CREATED", null);
        return toResponse(saved);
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
        String oldPrice = priceOf(product);
        Category category = apply(request, requireSeller(product.getSellerPartyReferenceId()), product);
        requireRoomForDeal(product);
        boolean categoryChanged = !category.getReferenceId().equals(product.getCategoryReferenceId());
        product.setVersion(request.getVersion());
        productRepository.update(product);
        attributeService.chooseOptions(product.getId(), category, request.getOptionReferenceIds(), categoryChanged, "ACTIVE".equals(product.getStatusCode()));
        chooseSizes(product, category, request.getSizeCodes());
        if ("ACTIVE".equals(product.getStatusCode())) {
            requireAudienceAndSizes(product, category);
        }
        boolean samePrice = oldPrice.equals(priceOf(product));
        remember(product, samePrice ? "UPDATED" : "PRICE_CHANGED", samePrice ? null : oldPrice + " → " + priceOf(product));
        return getDetail(product.getReferenceId());
    }

    /** A deal has to stay cheaper than the ordinary price. */
    private static void requireRoomForDeal(Product product) {
        if (product.getDealPrice() != null && product.getDealPrice().compareTo(product.getPrice()) >= 0) {
            throw ProductException.conflict("This product has a deal price of " + product.getDealPrice() + ". The price has to be higher, or the deal has to end first.");
        }
    }

    @Override
    public List<ProductResponse> getDeals() {
        List<Product> found = productRepository.findDeals();
        return found.stream().map(responder(found)).toList();
    }

    @Override
    @Transactional
    public ProductResponse saveDeal(SaveDealRequest request) {
        Product product = requireProduct(request.referenceId());
        Instant starts = request.startsAt() == null ? Instant.now() : request.startsAt();
        if (!request.endsAt().isAfter(starts) || !request.endsAt().isAfter(Instant.now())) {
            throw ProductException.invalid("The deal has to end after it starts, and not in the past.");
        }
        if (request.price().compareTo(product.getPrice()) >= 0) {
            throw ProductException.invalid("The deal price has to be lower than the ordinary price of " + priceOf(product) + ".");
        }
        product.setDealPrice(request.price());
        product.setDealStartsAt(starts);
        product.setDealEndsAt(request.endsAt());
        productRepository.updateDeal(product, Caller.current().subject(), request.version());
        remember(product, "DEAL_SET", request.price().setScale(2, RoundingMode.HALF_UP) + " instead of " + priceOf(product));
        return getDetail(product.getReferenceId());
    }

    @Override
    @Transactional
    public ProductResponse removeDeal(String referenceId) {
        Product product = requireProduct(referenceId);
        if (product.getDealPrice() != null) {
            product.setDealPrice(null);
            product.setDealStartsAt(null);
            product.setDealEndsAt(null);
            productRepository.updateDeal(product, Caller.current().subject(), product.getVersion());
            remember(product, "DEAL_REMOVED", null);
        }
        return getDetail(referenceId);
    }

    private static String priceOf(Product product) {
        return product.getPrice().setScale(2, RoundingMode.HALF_UP) + " " + product.getCurrencyCode();
    }

    private void remember(Product product, String eventCode, String detail) {
        productRepository.addEvent(product.getId(), eventCode, detail, Caller.current().subject());
    }

    /** Returns the category the product goes into. */
    private Category apply(SaveProductRequest request, SellerResponse seller, Product product) {
        Category category = categoryRepository.findByReferenceId(request.getCategoryReferenceId())
                .orElseThrow(() -> ProductException.invalid("This category does not exist."));
        if (!category.getId().equals(product.getCategoryId())) {
            if (!"ACTV".equals(category.getActiveCode())) {
                throw ProductException.invalid("This category is no longer in use.");
            }
            if (categoryRepository.hasChildren(category.getId())) {
                throw ProductException.invalid(category.getName() + " has subcategories. Choose one of them.");
            }
        }
        String sku = request.getSku().trim();
        if (productRepository.skuTaken(product.getSellerPartyReferenceId(), sku, product.getId())) {
            throw ProductException.conflict(seller.name() + " already has a product with SKU " + sku + ".");
        }
        product.setSellerName(seller.name());
        String audience = categoryService.rulesFor(category).audience();
        if (!"CHOOSE".equals(audience)) {
            product.setAudienceCode(audience);
        } else if (request.getAudienceCode() != null) {
            product.setAudienceCode(request.getAudienceCode());
        }
        product.setCategoryId(category.getId());
        product.setSku(sku);
        product.setName(request.getName().trim());
        product.setDescription(request.getDescription());
        product.setPrice(request.getPrice());
        product.setCurrencyCode(request.getCurrencyCode());
        product.setLowStockThreshold(request.getLowStockThreshold() == null ? DEFAULT_LOW_STOCK : request.getLowStockThreshold());
        product.setUpdatedBy(Caller.current().subject());
        return category;
    }

    @Override
    @Transactional
    public ProductResponse updateStatus(ProductStatusRequest request) {
        Product product = requireProduct(request.getReferenceId());
        if ("ACTIVE".equals(request.getStatusCode())) {
            if (!requireSeller(product.getSellerPartyReferenceId()).canPublish()) {
                throw ProductException.conflict(product.getSellerName() + " is not an active seller, so this product cannot be published.");
            }
            Category category = categoryRepository.findByReferenceId(product.getCategoryReferenceId()).orElseThrow();
            attributeService.chooseOptions(product.getId(), category, null, false, true);
            requireAudienceAndSizes(product, category);
        }
        productRepository.updateStatus(product.getId(), request.getStatusCode(), Caller.current().subject(), request.getVersion());
        if (!request.getStatusCode().equals(product.getStatusCode())) {
            remember(product, switch (request.getStatusCode()) {
                case "ACTIVE" -> "PUT_ON_SALE";
                case "ARCHIVED" -> "ARCHIVED";
                default -> "ARCHIVED".equals(product.getStatusCode()) ? "RESTORED" : "TAKEN_OFF_SALE";
            }, null);
        }
        return getDetail(product.getReferenceId());
    }

    /** @param wanted null keeps the current sizes, as far as the category allows any */
    private void chooseSizes(Product product, Category category, List<String> wanted) {
        SizeScale scale = categoryService.rulesFor(category).scale();
        List<String> possible = scale == null ? List.of() : scale.sizes();
        List<ProductSizeResponse> current = sizesOf(product);
        List<String> chosen = wanted != null ? wanted : current.stream().map(ProductSizeResponse::sizeCode).toList();
        if (wanted == null && scale == null) {
            chosen = List.of();
        }
        for (String size : chosen) {
            if (!possible.contains(size)) {
                throw ProductException.invalid("Size " + size + " does not exist in " + category.getName() + ". Choose the sizes again.");
            }
        }
        if (current.isEmpty() && !chosen.isEmpty() && product.getStockQuantity() > 0) {
            throw ProductException.conflict("The " + product.getStockQuantity() + " units in stock have no size yet. Set the stock to 0 first, then count each size.");
        }
        for (ProductSizeResponse size : current) {
            if (!chosen.contains(size.sizeCode()) && !productRepository.removeSize(product.getId(), size.sizeCode())) {
                throw ProductException.conflict("Size " + size.sizeCode() + " is still in stock. Set its stock to 0 before removing it.");
            }
        }
        chosen.forEach(size -> productRepository.addSize(product.getId(), size));
    }

    private void requireAudienceAndSizes(Product product, Category category) {
        ProductRules rules = categoryService.rulesFor(category);
        if ("CHOOSE".equals(rules.audience()) && product.getAudienceCode() == null) {
            throw ProductException.invalid("Choose who it is made for before putting this product on sale.");
        }
        if (rules.scale() != null && sizesOf(product).isEmpty()) {
            throw ProductException.invalid("Choose the sizes before putting this product on sale.");
        }
    }

    private List<ProductSizeResponse> sizesOf(Product product) {
        return productRepository.findSizes(List.of(product.getId())).getOrDefault(product.getId(), List.of());
    }

    @Override
    public ProductResponse getDetail(String referenceId) {
        return toResponse(requireProduct(referenceId));
    }

    @Override
    public PageResult<ProductResponse> search(ProductSearchRequest request) {
        PageResult<Product> found = productRepository.search(request, visibleSellers());
        return found.map(responder(found.getContent()));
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
        List<String> sizes = sizesOf(product).stream().map(ProductSizeResponse::sizeCode).toList();
        String size = request.getSizeCode();
        if (sizes.isEmpty() ? size != null : !sizes.contains(size)) {
            throw ProductException.invalid(sizes.isEmpty() ? "This product has no sizes." : "Choose one of the sizes: " + String.join(", ", sizes) + ".");
        }
        String user = Caller.current().subject();
        if (!productRepository.adjustStock(product.getId(), size, change, user)) {
            throw ProductException.conflict("There are not that many units in stock.");
        }
        productRepository.addMovement(product.getId(), size, ReferenceIdGenerator.generate(ReferenceIdPrefix.STOCK_MOVEMENT),
                change, request.getReasonCode(), request.getNote(), user, null);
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

    @Override
    @Transactional
    public ProductResponse addImage(String referenceId, byte[] content) {
        Product product = requireProduct(referenceId);
        String type = ImageTypes.of(content);
        if (type == null) {
            throw ProductException.invalid("Choose a JPEG, PNG or WebP picture.");
        }
        if (imagesOf(product).size() >= MAX_IMAGES) {
            throw ProductException.conflict("A product can have at most " + MAX_IMAGES + " pictures.");
        }
        // The address of an image is public, so it carries far more randomness than an ordinary reference.
        String imageReference = ReferenceIdGenerator.generate(ReferenceIdPrefix.IMAGE) + UUID.randomUUID().toString().replace("-", "");
        productImageRepository.add(product.getId(), imageReference, type, content, Caller.current().subject());
        remember(product, "PICTURE_ADDED", null);
        return toResponse(product);
    }

    @Override
    @Transactional
    public ProductResponse deleteImage(ProductImageRequest request) {
        Product product = requireProduct(request.referenceId());
        requireImage(productImageRepository.delete(product.getId(), request.imageReferenceId()));
        remember(product, "PICTURE_REMOVED", null);
        return toResponse(product);
    }

    @Override
    @Transactional
    public ProductResponse makeMainImage(ProductImageRequest request) {
        Product product = requireProduct(request.referenceId());
        requireImage(productImageRepository.makeMain(product.getId(), request.imageReferenceId()));
        return toResponse(product);
    }

    private static void requireImage(int changed) {
        if (changed == 0) {
            throw ProductException.notFound("This picture no longer exists.");
        }
    }

    private List<String> imagesOf(Product product) {
        return productImageRepository.findReferences(List.of(product.getId())).getOrDefault(product.getId(), List.of());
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

    private ProductResponse toResponse(Product product) {
        return responder(List.of(product)).apply(product);
    }

    /** Loads the pictures and details of all these products at once, then builds each response from them. */
    private Function<Product, ProductResponse> responder(List<Product> products) {
        List<Long> ids = products.stream().map(Product::getId).toList();
        Map<Long, List<String>> images = productImageRepository.findReferences(ids);
        Map<Long, List<ProductDetailResponse>> details = attributeRepository.findDetails(ids);
        Map<Long, List<ProductSizeResponse>> sizes = productRepository.findSizes(ids);
        return p -> toResponse(p, images.getOrDefault(p.getId(), List.of()), details.getOrDefault(p.getId(), List.of()), sizes.getOrDefault(p.getId(), List.of()));
    }

    private static ProductResponse toResponse(Product p, List<String> images, List<ProductDetailResponse> details, List<ProductSizeResponse> sizes) {
        String stock = p.getStockQuantity() == 0 ? "OUT" : p.getStockQuantity() <= p.getLowStockThreshold() ? "LOW" : "IN";
        return new ProductResponse(p.getReferenceId(), p.getSellerPartyReferenceId(), p.getSellerName(), p.getCategoryReferenceId(), p.getCategoryName(),
                p.getSku(), p.getName(), p.getDescription(), p.getPrice(), p.getCurrencyCode(), p.getStockQuantity(), p.getLowStockThreshold(), stock,
                p.getStatusCode(), p.getVersion(), p.getCreatedAt(), p.getUpdatedAt(), p.getUpdatedBy(), images,
                p.getParentCategoryReferenceId(), p.getParentCategoryName(), details, p.getAudienceCode(), sizes,
                p.getDealPrice(), p.getDealStartsAt(), p.getDealEndsAt());
    }
}
