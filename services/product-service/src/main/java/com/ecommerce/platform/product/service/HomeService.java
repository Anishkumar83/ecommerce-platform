package com.ecommerce.platform.product.service;

import com.ecommerce.platform.product.domain.ProductImage;
import com.ecommerce.platform.product.dto.request.HomeOrderRequest;
import com.ecommerce.platform.product.dto.request.SaveHomeSectionRequest;
import com.ecommerce.platform.product.dto.response.HomeSectionResponse;
import com.ecommerce.platform.product.dto.response.ShopHomeSectionResponse;

import java.util.List;
import java.util.Optional;

/** The front page of the shop. */
public interface HomeService {

    /** Every section, also those that customers do not see right now. */
    List<HomeSectionResponse> list();

    HomeSectionResponse save(SaveHomeSectionRequest request);

    List<HomeSectionResponse> reorder(HomeOrderRequest request);

    void delete(String referenceId);

    /** Returns the reference of the picture. */
    String addImage(byte[] content);

    Optional<ProductImage> findImage(String referenceId);

    /** What customers see, with the products filled in. Sections of products without any are left out. */
    List<ShopHomeSectionResponse> show();
}
