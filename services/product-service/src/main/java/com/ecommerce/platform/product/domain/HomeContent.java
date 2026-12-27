package com.ecommerce.platform.product.domain;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonInclude;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.List;

/**
 * What a section of the front page shows. Which of these matter depends on its kind; the others are null.
 *
 * @param width FULL from edge to edge, PAGE within the margins
 * @param height of the banners in pixels, on a computer. Phones scale it down
 * @param perView banners or tiles side by side
 * @param seconds until the next banner comes
 * @param source where the products come from: NEWEST, TRENDING, DEALS, CATEGORY, OPTION (such as an occasion) or PICKED
 * @param layout RAIL to slide sideways, GRID to show all
 * @param categoryReferenceIds which categories, in this order. Empty for all
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
@JsonIgnoreProperties(ignoreUnknown = true)
public record HomeContent(
        @Pattern(regexp = "FULL|PAGE", message = "Unknown width") String width,
        @Min(value = 160, message = "Banners need a height of at least 160") @Max(value = 1000, message = "Banners can be at most 1000 high") Integer height,
        @Min(value = 1, message = "Show at least one at a time") @Max(value = 6, message = "Show at most 6 at a time") Integer perView,
        Boolean autoplay,
        @DecimalMin(value = "2", message = "Give each banner at least 2 seconds") @DecimalMax(value = "30", message = "Give each banner at most 30 seconds") BigDecimal seconds,
        @Pattern(regexp = "SLIDE|FADE", message = "Unknown movement") String effect,
        @Pattern(regexp = "NEWEST|TRENDING|DEALS|CATEGORY|OPTION|PICKED", message = "Unknown choice of products") String source,
        @Size(max = 100) String categoryReferenceId,
        @Size(max = 100) String optionReferenceId,
        @Size(max = 24, message = "Pick at most 24 products") List<String> productReferenceIds,
        @Min(value = 2, message = "Show at least 2 products") @Max(value = 24, message = "Show at most 24 products") Integer count,
        @Pattern(regexp = "RAIL|GRID", message = "Unknown layout") String layout,
        @Size(max = 50) List<String> categoryReferenceIds,
        @Size(max = 12, message = "A section can have at most 12 pictures") List<@Valid @NotNull Card> cards
) {
    /**
     * One banner or tile.
     *
     * @param alt what the picture shows, for people who cannot see it. Empty when the words say it all
     * @param align where the words stand: LEFT, CENTER or RIGHT
     * @param ink LIGHT words on a dark picture, or DARK ones on a light one
     * @param focus the side of the picture that must stay visible on narrow screens
     * @param linkType CATEGORY, OPTION, PRODUCT, SEARCH or DEALS, all within the shop. Null for no link
     */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Card(
            @NotNull(message = "Add a picture to every banner") @Size(max = 100) String imageReferenceId,
            @Size(max = 200, message = "The description of a picture is too long") String alt,
            @Size(max = 80, message = "A headline can have at most 80 characters") String headline,
            @Size(max = 200, message = "The text of a banner can have at most 200 characters") String text,
            @Size(max = 30, message = "A button can have at most 30 characters") String button,
            @Pattern(regexp = "LEFT|CENTER|RIGHT", message = "Unknown place for the words") String align,
            @Pattern(regexp = "LIGHT|DARK", message = "Unknown colour of the words") String ink,
            @Pattern(regexp = "LEFT|CENTER|RIGHT", message = "Unknown side of the picture") String focus,
            @Pattern(regexp = "CATEGORY|OPTION|PRODUCT|SEARCH|DEALS", message = "Unknown link") String linkType,
            @Size(max = 100, message = "This link is too long") String linkTarget
    ) {
    }
}
