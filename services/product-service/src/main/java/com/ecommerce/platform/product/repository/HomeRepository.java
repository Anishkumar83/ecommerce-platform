package com.ecommerce.platform.product.repository;

import com.ecommerce.platform.product.domain.HomeSection;
import com.ecommerce.platform.product.domain.ProductImage;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface HomeRepository {

    /** From top to bottom. */
    List<HomeSection> findAll();

    /** Those switched on, and within their time. */
    List<HomeSection> findShown();

    Optional<HomeSection> findByReferenceId(String referenceId);

    void save(HomeSection section);

    void update(HomeSection section);

    void delete(Long id);

    void setPosition(String referenceId, int position, String updatedBy);

    void addImage(String referenceId, String contentType, byte[] data, String createdBy);

    Optional<ProductImage> findImage(String referenceId);

    long countImages(Collection<String> referenceIds);

    /** Drops pictures that no section uses. Fresh ones stay, because their section may not be saved yet. */
    void deleteUnusedImages();
}
