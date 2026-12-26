package com.ecommerce.platform.product.service;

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
import com.ecommerce.platform.product.dto.response.ProductResponse;
import com.ecommerce.platform.product.dto.response.ProductStatsResponse;
import com.ecommerce.platform.product.dto.response.SellerResponse;
import com.ecommerce.platform.product.dto.response.StockMovementResponse;
import com.ecommerce.platform.product.exception.ProductException;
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
        return toResponse(productRepository.save(product), List.of());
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
        Product product = requireProduct(referenceId);
        return toResponse(product, imagesOf(product));
    }

    @Override
    public PageResult<ProductResponse> search(ProductSearchRequest request) {
        PageResult<Product> found = productRepository.search(request, visibleSellers());
        Map<Long, List<String>> images = productImageRepository.findReferences(found.getContent().stream().map(Product::getId).toList());
        return found.map(p -> toResponse(p, images.getOrDefault(p.getId(), List.of())));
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

    @Override
    @Transactional
    public ProductResponse addImage(String referenceId, byte[] content) {
        Product product = requireProduct(referenceId);
        String type = imageType(content);
        if (type == null) {
            throw ProductException.invalid("Choose a JPEG, PNG or WebP picture.");
        }
        if (imagesOf(product).size() >= MAX_IMAGES) {
            throw ProductException.conflict("A product can have at most " + MAX_IMAGES + " pictures.");
        }
        // The address of an image is public, so it carries far more randomness than an ordinary reference.
        String imageReference = ReferenceIdGenerator.generate(ReferenceIdPrefix.IMAGE) + UUID.randomUUID().toString().replace("-", "");
        productImageRepository.add(product.getId(), imageReference, type, content, Caller.current().subject());
        return toResponse(product, imagesOf(product));
    }

    @Override
    @Transactional
    public ProductResponse deleteImage(ProductImageRequest request) {
        Product product = requireProduct(request.referenceId());
        requireImage(productImageRepository.delete(product.getId(), request.imageReferenceId()));
        return toResponse(product, imagesOf(product));
    }

    @Override
    @Transactional
    public ProductResponse makeMainImage(ProductImageRequest request) {
        Product product = requireProduct(request.referenceId());
        requireImage(productImageRepository.makeMain(product.getId(), request.imageReferenceId()));
        return toResponse(product, imagesOf(product));
    }

    private static void requireImage(int changed) {
        if (changed == 0) {
            throw ProductException.notFound("This picture no longer exists.");
        }
    }

    private List<String> imagesOf(Product product) {
        return productImageRepository.findReferences(List.of(product.getId())).getOrDefault(product.getId(), List.of());
    }

    /** Goes by the first bytes, because a file name or a declared type can claim anything. */
    private static String imageType(byte[] b) {
        if (b.length < 12) {
            return null;
        }
        if ((b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8 && (b[2] & 0xFF) == 0xFF) {
            return "image/jpeg";
        }
        if ((b[0] & 0xFF) == 0x89 && b[1] == 'P' && b[2] == 'N' && b[3] == 'G') {
            return "image/png";
        }
        boolean webp = b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F' && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P';
        return webp ? "image/webp" : null;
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

    private static ProductResponse toResponse(Product p, List<String> images) {
        String stock = p.getStockQuantity() == 0 ? "OUT" : p.getStockQuantity() <= p.getLowStockThreshold() ? "LOW" : "IN";
        return new ProductResponse(p.getReferenceId(), p.getSellerPartyReferenceId(), p.getSellerName(), p.getCategoryReferenceId(), p.getCategoryName(),
                p.getSku(), p.getName(), p.getDescription(), p.getPrice(), p.getCurrencyCode(), p.getStockQuantity(), p.getLowStockThreshold(), stock,
                p.getStatusCode(), p.getVersion(), p.getCreatedAt(), p.getUpdatedAt(), p.getUpdatedBy(), images);
    }
}
