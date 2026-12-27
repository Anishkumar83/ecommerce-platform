package com.ecommerce.platform.product.service;

import com.ecommerce.platform.product.domain.Category;
import com.ecommerce.platform.product.dto.request.SaveAttributeRequest;
import com.ecommerce.platform.product.dto.response.AttributeResponse;
import com.ecommerce.platform.product.dto.response.CategoryAttributeResponse;

import java.util.List;

/** The details products can have, and which of them belong to a category. */
public interface AttributeService {

    AttributeResponse save(SaveAttributeRequest request);

    List<AttributeResponse> list();

    /** What a product in this category can choose from: first what the parent category gives, then its own. */
    List<CategoryAttributeResponse> findForCategory(String categoryReferenceId);

    /**
     * Checks the options of a product against its category and saves them.
     *
     * @param optionReferenceIds null keeps the current ones
     * @param onSale whether required attributes must be filled in
     */
    void chooseOptions(Long productId, Category category, List<String> optionReferenceIds, boolean categoryChanged, boolean onSale);
}
