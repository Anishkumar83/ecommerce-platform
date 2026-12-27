package com.ecommerce.platform.product.service;

import com.ecommerce.platform.product.dto.request.ReturnStockRequest;
import java.util.Arrays;
import com.ecommerce.platform.product.repository.ProductRepository.TakenUnits;
import com.ecommerce.platform.product.dto.response.ProductSizeResponse;
import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.product.client.PartyClient;
import com.ecommerce.platform.product.constants.ReferenceIdPrefix;
import com.ecommerce.platform.product.domain.Product;
import com.ecommerce.platform.product.domain.ProductImage;
import com.ecommerce.platform.product.dto.request.ReleaseStockRequest;
import com.ecommerce.platform.product.dto.request.ReserveStockRequest;
import com.ecommerce.platform.product.dto.request.ShopSearchRequest;
import com.ecommerce.platform.product.dto.response.ProductDetailResponse;
import com.ecommerce.platform.product.dto.response.ReservedLineResponse;
import com.ecommerce.platform.product.dto.response.ShopCategoryResponse;
import com.ecommerce.platform.product.dto.response.ShopFiltersResponse;
import com.ecommerce.platform.product.dto.response.ShopProductResponse;
import com.ecommerce.platform.product.exception.ProductException;
import com.ecommerce.platform.product.repository.AttributeRepository;
import com.ecommerce.platform.product.repository.ProductImageRepository;
import com.ecommerce.platform.product.repository.ProductRepository;
import com.ecommerce.platform.product.util.ReferenceIdGenerator;
import com.ecommerce.platform.web.security.Caller;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Setter
@NoArgsConstructor
public class ShopServiceImpl implements ShopService {

    private static final int MAX_PER_ORDER = 99;
    /** Sellers set their warning level for the whole product, so a single size has its own. */
    private static final int LOW_IN_ONE_SIZE = 3;

    private ProductRepository productRepository;
    private ProductImageRepository productImageRepository;
    private AttributeRepository attributeRepository;
    private PartyClient partyClient;
    private DeliveryService deliveryService;

    @Override
    public PageResult<ShopProductResponse> search(ShopSearchRequest request) {
        PageResult<Product> found = productRepository.searchShop(request, partyClient.findActiveSellers());
        return found.map(responder(found.getContent()));
    }

    @Override
    public List<ShopProductResponse> findOnSale(List<String> referenceIds) {
        List<Product> found = productRepository.findOnSale(referenceIds, partyClient.findActiveSellers());
        return found.stream().map(responder(found)).toList();
    }

    @Override
    public ShopProductResponse getDetail(String referenceId) {
        return findOnSale(List.of(referenceId)).stream().findFirst()
                .orElseThrow(() -> ProductException.notFound("This product is no longer for sale."));
    }

    @Override
    public ShopFiltersResponse getFilters(ShopSearchRequest request) {
        return productRepository.findShopFilters(request, partyClient.findActiveSellers());
    }

    @Override
    public List<ShopCategoryResponse> getCategories() {
        return productRepository.findShopCategories(partyClient.findActiveSellers());
    }

    @Override
    public ProductImage getImage(String referenceId) {
        return productImageRepository.findByReferenceId(referenceId).orElseThrow(() -> ProductException.notFound("This picture does not exist."));
    }

    @Override
    @Transactional
    public List<ReservedLineResponse> reserve(ReserveStockRequest request) {
        if (request.lines().stream().map(l -> Arrays.asList(l.productReferenceId(), l.sizeCode())).distinct().count() != request.lines().size()) {
            throw ProductException.invalid("Each product can appear only once in the same size.");
        }
        Map<String, List<ReserveStockRequest.Line>> lines = request.lines().stream().collect(Collectors.groupingBy(ReserveStockRequest.Line::productReferenceId));
        List<Product> products = productRepository.findOnSale(lines.keySet(), partyClient.findActiveSellers());
        if (products.size() < lines.size()) {
            throw ProductException.conflict("Something in your bag is no longer for sale. Check your bag and try again.");
        }
        if (request.pincode() != null) {
            deliveryService.requireDeliverable(products, request.pincode());
        }
        Map<Long, List<String>> images = imagesOf(products);
        Map<Long, List<ProductSizeResponse>> sizes = productRepository.findSizes(products.stream().map(Product::getId).toList());
        String user = Caller.current().subject();
        List<ReservedLineResponse> reserved = new ArrayList<>();
        // findOnSale sorts by id, so two checkouts always lock products in the same order.
        for (Product p : products) {
            List<String> possible = sizes.getOrDefault(p.getId(), List.of()).stream().map(ProductSizeResponse::sizeCode).toList();
            for (ReserveStockRequest.Line line : lines.get(p.getReferenceId())) {
                String size = line.sizeCode();
                if (possible.isEmpty() ? size != null : !possible.contains(size)) {
                    throw ProductException.conflict((size == null ? p.getName() + " now comes in sizes." : p.getName() + " no longer comes in size " + size + ".") + " Remove it from your bag and choose again.");
                }
                if (line.expectedPrice() != null && p.getCurrentPrice().compareTo(line.expectedPrice()) != 0) {
                    throw ProductException.conflict("The price of " + p.getName() + " has changed. Check your bag and try again.");
                }
                if (!productRepository.adjustStock(p.getId(), size, -line.quantity(), user)) {
                    throw ProductException.conflict("There are not enough units of " + p.getName() + (size == null ? "" : " in size " + size) + " left. Check your bag and try again.");
                }
                productRepository.addMovement(p.getId(), size, ReferenceIdGenerator.generate(ReferenceIdPrefix.STOCK_MOVEMENT), -line.quantity(),
                        "SOLD", "Bought in the shop", user, request.sourceReference());
                reserved.add(new ReservedLineResponse(p.getReferenceId(), p.getName(), p.getSku(), p.getCurrentPrice(), p.getCurrencyCode(), line.quantity(),
                        p.getSellerPartyReferenceId(), p.getSellerName(), images.getOrDefault(p.getId(), List.of()).stream().findFirst().orElse(null), size));
            }
        }
        return reserved;
    }

    @Override
    @Transactional
    public void release(ReleaseStockRequest request) {
        String user = Caller.current().subject();
        for (TakenUnits taken : productRepository.lockUnitsTakenBy(request.sourceReference())) {
            Long id = taken.productId();
            if (request.productReferenceIds() != null && !request.productReferenceIds().contains(productRepository.findReferenceId(id))) {
                continue;
            }
            productRepository.adjustStock(id, sizeToReturnTo(id, taken.sizeCode()), taken.units(), user);
            // Keeps the size it was taken with, so that repeating the call finds nothing left to give back.
            productRepository.addMovement(id, taken.sizeCode(), ReferenceIdGenerator.generate(ReferenceIdPrefix.STOCK_MOVEMENT), taken.units(),
                    "CANCELLED", "Shop order cancelled", user, request.sourceReference());
        }
    }

    @Override
    @Transactional
    public void takeBack(ReturnStockRequest request) {
        List<String> references = request.lines().stream().map(ReturnStockRequest.Line::productReferenceId).distinct().sorted().toList();
        // The locks come first, so that sending the same return twice at once cannot count it twice.
        Map<String, Long> ids = productRepository.lockByReference(references);
        if (productRepository.hasReturned(request.sourceReference())) {
            return;
        }
        String user = Caller.current().subject();
        for (ReturnStockRequest.Line line : request.lines()) {
            Long id = ids.get(line.productReferenceId());
            if (id == null) {
                continue; // The product is gone altogether, so there is no shelf to put it on.
            }
            String size = sizeToReturnTo(id, line.sizeCode());
            productRepository.adjustStock(id, size, line.quantity(), user);
            productRepository.addMovement(id, size, ReferenceIdGenerator.generate(ReferenceIdPrefix.STOCK_MOVEMENT), line.quantity(),
                    "RETURNED", "Sent back by a customer", user, request.sourceReference());
        }
    }

    /** The seller may have added or dropped sizes since the units were sold. They still have to be counted somewhere. */
    private String sizeToReturnTo(Long productId, String sizeCode) {
        List<String> sizes = productRepository.findSizes(List.of(productId)).getOrDefault(productId, List.of()).stream()
                .map(ProductSizeResponse::sizeCode).toList();
        return sizes.isEmpty() ? null : sizes.contains(sizeCode) ? sizeCode : sizes.getFirst();
    }

    private Map<Long, List<String>> imagesOf(Collection<Product> products) {
        return productImageRepository.findReferences(products.stream().map(Product::getId).toList());
    }

    /** Loads the pictures and details of all these products at once, then builds each response from them. */
    private Function<Product, ShopProductResponse> responder(List<Product> products) {
        Map<Long, List<String>> images = imagesOf(products);
        Map<Long, List<ProductDetailResponse>> details = attributeRepository.findDetails(products.stream().map(Product::getId).toList());
        Map<Long, List<ProductSizeResponse>> sizes = productRepository.findSizes(products.stream().map(Product::getId).toList());
        return p -> toResponse(p, images.getOrDefault(p.getId(), List.of()), details.getOrDefault(p.getId(), List.of()), sizes.getOrDefault(p.getId(), List.of()));
    }

    private static ShopProductResponse toResponse(Product p, List<String> images, List<ProductDetailResponse> details, List<ProductSizeResponse> sizes) {
        int stock = p.getStockQuantity();
        return new ShopProductResponse(p.getReferenceId(), p.getName(), p.getDescription(), p.getCurrentPrice(), p.getCurrencyCode(), p.getCategoryReferenceId(),
                p.getCategoryName(), p.getSellerPartyReferenceId(), p.getSellerName(), stock > 0, stock > 0 && stock <= p.getLowStockThreshold() ? stock : null,
                Math.min(stock, MAX_PER_ORDER), images, p.getParentCategoryReferenceId(), p.getParentCategoryName(), details, p.getAudienceCode(),
                sizes.stream().map(z -> new ShopProductResponse.Size(z.sizeCode(), z.stockQuantity() > 0,
                        z.stockQuantity() > 0 && z.stockQuantity() <= LOW_IN_ONE_SIZE ? z.stockQuantity() : null, Math.min(z.stockQuantity(), MAX_PER_ORDER))).toList(),
                p.isOnDeal() ? p.getPrice() : null, p.isOnDeal() ? p.getDealEndsAt() : null);
    }
}
