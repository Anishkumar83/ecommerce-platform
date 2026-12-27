package com.ecommerce.platform.product.service;

import com.ecommerce.platform.product.constants.ReferenceIdPrefix;
import com.ecommerce.platform.product.domain.HomeContent;
import com.ecommerce.platform.product.domain.HomeSection;
import com.ecommerce.platform.product.domain.ProductImage;
import com.ecommerce.platform.product.dto.request.HomeOrderRequest;
import com.ecommerce.platform.product.dto.request.SaveHomeSectionRequest;
import com.ecommerce.platform.product.dto.request.ShopSearchRequest;
import com.ecommerce.platform.product.dto.response.HomeSectionResponse;
import com.ecommerce.platform.product.dto.response.ShopHomeSectionResponse;
import com.ecommerce.platform.product.dto.response.ShopProductResponse;
import com.ecommerce.platform.product.exception.ProductException;
import com.ecommerce.platform.product.repository.HomeRepository;
import com.ecommerce.platform.product.util.ImageTypes;
import com.ecommerce.platform.product.util.ReferenceIdGenerator;
import com.ecommerce.platform.web.security.Caller;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

@Setter
@NoArgsConstructor
public class HomeServiceImpl implements HomeService {

    private static final int DEFAULT_COUNT = 8;

    private HomeRepository homeRepository;
    private ShopService shopService;

    @Override
    public List<HomeSectionResponse> list() {
        return homeRepository.findAll().stream().map(HomeServiceImpl::toResponse).toList();
    }

    @Override
    @Transactional
    public HomeSectionResponse save(SaveHomeSectionRequest request) {
        check(request);
        HomeSection section = HomeSection.builder().referenceId(ReferenceIdGenerator.generate(ReferenceIdPrefix.HOME_SECTION)).kindCode(request.kindCode()).build();
        boolean isNew = request.referenceId() == null || request.referenceId().isBlank();
        if (!isNew) {
            section = find(request.referenceId());
            if (request.version() == null) {
                throw ProductException.invalid("The version of the section is missing.");
            }
            if (!section.getKindCode().equals(request.kindCode())) {
                throw ProductException.invalid("The kind of a section cannot change. Add a new one instead.");
            }
            section.setVersion(request.version());
        }
        section.setTitle(blankToNull(request.title()));
        section.setSubtitle(blankToNull(request.subtitle()));
        section.setContent(request.content());
        section.setActiveCode(request.activeCode() == null ? "ACTV" : request.activeCode());
        section.setStartsAt(request.startsAt());
        section.setEndsAt(request.endsAt());
        section.setUpdatedBy(Caller.current().subject());
        if (isNew) {
            homeRepository.save(section);
        } else {
            homeRepository.update(section);
        }
        homeRepository.deleteUnusedImages();
        return toResponse(find(section.getReferenceId()));
    }

    private void check(SaveHomeSectionRequest request) {
        if (request.startsAt() != null && request.endsAt() != null && !request.endsAt().isAfter(request.startsAt())) {
            throw ProductException.invalid("The section has to end after it starts.");
        }
        HomeContent content = request.content();
        List<HomeContent.Card> cards = content.cards() == null ? List.of() : content.cards();
        switch (request.kindCode()) {
            case "BANNERS", "TILES" -> {
                if (cards.isEmpty()) {
                    throw ProductException.invalid("Add at least one picture.");
                }
                Set<String> pictures = new HashSet<>(cards.stream().map(HomeContent.Card::imageReferenceId).toList());
                if (homeRepository.countImages(pictures) < pictures.size()) {
                    throw ProductException.invalid("One of the pictures no longer exists. Upload it again.");
                }
                for (HomeContent.Card card : cards) {
                    if (card.linkType() != null && !"DEALS".equals(card.linkType()) && blankToNull(card.linkTarget()) == null) {
                        throw ProductException.invalid("Choose where each banner leads to, or give it no link.");
                    }
                    if (blankToNull(card.button()) != null && card.linkType() == null) {
                        throw ProductException.invalid("The button “" + card.button().trim() + "” leads nowhere. Choose a link for it.");
                    }
                }
            }
            case "PRODUCTS" -> {
                if (content.source() == null) {
                    throw ProductException.invalid("Choose which products to show.");
                }
                boolean missing = switch (content.source()) {
                    case "CATEGORY" -> blankToNull(content.categoryReferenceId()) == null;
                    case "OPTION" -> blankToNull(content.optionReferenceId()) == null;
                    case "PICKED" -> content.productReferenceIds() == null || content.productReferenceIds().isEmpty();
                    default -> false;
                };
                if (missing) {
                    throw ProductException.invalid(switch (content.source()) {
                        case "CATEGORY" -> "Choose the category to show.";
                        case "OPTION" -> "Choose the occasion or detail to show.";
                        default -> "Pick at least one product.";
                    });
                }
            }
            default -> {
                // The other kinds have nothing to choose.
            }
        }
    }

    @Override
    @Transactional
    public List<HomeSectionResponse> reorder(HomeOrderRequest request) {
        List<String> now = homeRepository.findAll().stream().map(HomeSection::getReferenceId).toList();
        if (request.referenceIds().size() != now.size() || !Set.copyOf(now).equals(new HashSet<>(request.referenceIds()))) {
            throw ProductException.conflict("Somebody else added or removed a section in the meantime. Reload the page and try again.");
        }
        String user = Caller.current().subject();
        for (int i = 0; i < request.referenceIds().size(); i++) {
            homeRepository.setPosition(request.referenceIds().get(i), i + 1, user);
        }
        return list();
    }

    @Override
    @Transactional
    public void delete(String referenceId) {
        homeRepository.delete(find(referenceId).getId());
        homeRepository.deleteUnusedImages();
    }

    @Override
    @Transactional
    public String addImage(byte[] content) {
        String type = ImageTypes.of(content);
        if (type == null) {
            throw ProductException.invalid("Choose a JPEG, PNG or WebP picture.");
        }
        String reference = ReferenceIdGenerator.generate(ReferenceIdPrefix.SHOP_IMAGE) + UUID.randomUUID().toString().replace("-", "");
        homeRepository.addImage(reference, type, content, Caller.current().subject());
        return reference;
    }

    @Override
    public Optional<ProductImage> findImage(String referenceId) {
        return homeRepository.findImage(referenceId);
    }

    @Override
    public List<ShopHomeSectionResponse> show() {
        return homeRepository.findShown().stream()
                .map(s -> new ShopHomeSectionResponse(s.getReferenceId(), s.getKindCode(), s.getTitle(), s.getSubtitle(), s.getContent(),
                        "PRODUCTS".equals(s.getKindCode()) ? productsOf(s.getContent()) : null))
                .filter(s -> s.products() == null || !s.products().isEmpty())
                .toList();
    }

    private List<ShopProductResponse> productsOf(HomeContent content) {
        if ("PICKED".equals(content.source())) {
            List<String> picked = content.productReferenceIds();
            return shopService.findOnSale(picked).stream().sorted(Comparator.comparing(p -> picked.indexOf(p.referenceId()))).toList();
        }
        ShopSearchRequest search = ShopSearchRequest.builder().size(content.count() == null ? DEFAULT_COUNT : content.count()).build();
        switch (content.source()) {
            case "TRENDING" -> {
                search.setSort("TRENDING");
                search.setSoldOnly(true);
            }
            case "DEALS" -> {
                search.setDealsOnly(true);
                search.setSort("DEALS");
            }
            case "CATEGORY" -> search.setCategoryReferenceId(content.categoryReferenceId());
            case "OPTION" -> search.setOptionReferenceIds(List.of(content.optionReferenceId()));
            default -> {
                // The newest come first anyway.
            }
        }
        return shopService.search(search).getContent();
    }

    private HomeSection find(String referenceId) {
        return homeRepository.findByReferenceId(referenceId).orElseThrow(() -> ProductException.notFound("This section no longer exists."));
    }

    private static String blankToNull(String text) {
        return text == null || text.isBlank() ? null : text.trim();
    }

    private static HomeSectionResponse toResponse(HomeSection s) {
        return new HomeSectionResponse(s.getReferenceId(), s.getKindCode(), s.getTitle(), s.getSubtitle(), s.getContent(), s.getActiveCode(),
                s.getStartsAt(), s.getEndsAt(), s.getVersion(), s.getUpdatedAt(), s.getUpdatedBy());
    }
}
