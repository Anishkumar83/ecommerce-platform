package com.ecommerce.platform.product.repository;

import com.ecommerce.platform.product.domain.Category;

import java.util.List;
import java.util.Map;
import java.util.Optional;

public interface CategoryRepository {

    Category save(Category category);

    void update(Category category);

    Optional<Category> findByReferenceId(String referenceId);

    boolean nameTaken(String name, Long exceptId);

    List<Category> findAll();

    /** Products in each category that are not archived, by category id. */
    Map<Long, Long> countProducts();
}
