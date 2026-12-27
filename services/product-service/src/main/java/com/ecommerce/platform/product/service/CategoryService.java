package com.ecommerce.platform.product.service;

import com.ecommerce.platform.product.domain.ProductRules;
import com.ecommerce.platform.product.domain.Category;
import com.ecommerce.platform.product.dto.request.SaveCategoryRequest;
import com.ecommerce.platform.product.dto.response.CategoryResponse;

import java.util.List;

public interface CategoryService {

    CategoryResponse save(SaveCategoryRequest request);

    /** Every category in shop order. There are few enough to send at once. */
    List<CategoryResponse> list();

    ProductRules rulesFor(Category category);
}
