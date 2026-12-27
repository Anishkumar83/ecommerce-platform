package com.ecommerce.platform.product.repository;

import com.ecommerce.platform.product.domain.Attribute;
import com.ecommerce.platform.product.domain.AttributeOption;
import com.ecommerce.platform.product.domain.CategoryAttribute;
import com.ecommerce.platform.product.dto.response.ProductDetailResponse;

import java.util.Collection;
import java.util.List;
import java.util.Map;

public interface AttributeRepository {

    /** Returns the new id. Options are saved on their own. */
    Long save(Attribute attribute);

    void update(Attribute attribute);

    void saveOption(AttributeOption option);

    void updateOption(AttributeOption option);

    /** Every attribute with all its options, switched-off ones included, in display order. */
    List<Attribute> findAll();

    /** What is attached to every category, in display order. Inherited attributes are not repeated. */
    List<CategoryAttribute> findCategoryAttributes();

    void replaceCategoryAttributes(Long categoryId, List<CategoryAttribute> attributes);

    /** Chosen options per product id. Products without any are absent. */
    Map<Long, List<ProductDetailResponse>> findDetails(Collection<Long> productIds);

    void replaceProductOptions(Long productId, Collection<Long> optionIds);
}
