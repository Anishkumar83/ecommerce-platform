package com.ecommerce.platform.product.service;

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

    private ProductRepository productRepository;
    private ProductImageRepository productImageRepository;
    private AttributeRepository attributeRepository;
    private PartyClient partyClient;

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
        List<String> wanted = request.lines().stream().map(ReserveStockRequest.Line::productReferenceId).toList();
        if (wanted.stream().distinct().count() != wanted.size()) {
            throw ProductException.invalid("Each product can appear only once.");
        }
        List<Product> products = productRepository.findOnSale(wanted, partyClient.findActiveSellers());
        Map<Long, List<String>> images = imagesOf(products);
        Map<String, ReserveStockRequest.Line> lines = request.lines().stream()
                .collect(Collectors.toMap(ReserveStockRequest.Line::productReferenceId, Function.identity()));
        if (products.size() < lines.size()) {
            throw ProductException.conflict("Something in your bag is no longer for sale. Check your cart and try again.");
        }
        List<ReservedLineResponse> reserved = new ArrayList<>();
        // findOnSale sorts by id, so two checkouts always lock products in the same order.
        for (Product p : products) {
            ReserveStockRequest.Line line = lines.get(p.getReferenceId());
            if (p.getPrice().compareTo(line.expectedPrice()) != 0) {
                throw ProductException.conflict("The price of " + p.getName() + " has changed. Check your cart and try again.");
            }
            if (!productRepository.adjustStock(p.getId(), -line.quantity(), Caller.current().subject())) {
                throw ProductException.conflict("There are not enough units of " + p.getName() + " left. Check your cart and try again.");
            }
            productRepository.addMovement(p.getId(), ReferenceIdGenerator.generate(ReferenceIdPrefix.STOCK_MOVEMENT), -line.quantity(),
                    "SOLD", "Bought in the shop", Caller.current().subject(), request.sourceReference());
            reserved.add(new ReservedLineResponse(p.getReferenceId(), p.getName(), p.getSku(), p.getPrice(), p.getCurrencyCode(), line.quantity(),
                    p.getSellerPartyReferenceId(), p.getSellerName(), images.getOrDefault(p.getId(), List.of()).stream().findFirst().orElse(null)));
        }
        return reserved;
    }

    @Override
    @Transactional
    public void release(ReleaseStockRequest request) {
        productRepository.lockUnitsTakenBy(request.sourceReference()).forEach((productId, units) -> {
            if (request.productReferenceIds() != null && !request.productReferenceIds().contains(productRepository.findReferenceId(productId))) {
                return;
            }
            productRepository.adjustStock(productId, units, Caller.current().subject());
            productRepository.addMovement(productId, ReferenceIdGenerator.generate(ReferenceIdPrefix.STOCK_MOVEMENT), units,
                    "CANCELLED", "Shop order cancelled", Caller.current().subject(), request.sourceReference());
        });
    }

    private Map<Long, List<String>> imagesOf(Collection<Product> products) {
        return productImageRepository.findReferences(products.stream().map(Product::getId).toList());
    }

    /** Loads the pictures and details of all these products at once, then builds each response from them. */
    private Function<Product, ShopProductResponse> responder(List<Product> products) {
        Map<Long, List<String>> images = imagesOf(products);
        Map<Long, List<ProductDetailResponse>> details = attributeRepository.findDetails(products.stream().map(Product::getId).toList());
        return p -> toResponse(p, images.getOrDefault(p.getId(), List.of()), details.getOrDefault(p.getId(), List.of()));
    }

    private static ShopProductResponse toResponse(Product p, List<String> images, List<ProductDetailResponse> details) {
        int stock = p.getStockQuantity();
        return new ShopProductResponse(p.getReferenceId(), p.getName(), p.getDescription(), p.getPrice(), p.getCurrencyCode(), p.getCategoryReferenceId(),
                p.getCategoryName(), p.getSellerPartyReferenceId(), p.getSellerName(), stock > 0, stock > 0 && stock <= p.getLowStockThreshold() ? stock : null,
                Math.min(stock, MAX_PER_ORDER), images, p.getParentCategoryReferenceId(), p.getParentCategoryName(), details);
    }
}
