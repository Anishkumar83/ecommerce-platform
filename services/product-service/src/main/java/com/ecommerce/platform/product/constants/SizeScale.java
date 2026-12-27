package com.ecommerce.platform.product.constants;

import java.util.List;

/** The sizes a kind of product comes in, smallest first. */
public enum SizeScale {
    /** ONE is for things that fit everybody. */
    CLOTHES("XS", "S", "M", "L", "XL", "XXL", "ONE"),
    WAIST("28", "30", "32", "34", "36", "38", "40"),
    SHOES("36", "37", "38", "39", "40", "41", "42", "43", "44", "45", "46");

    private final List<String> sizes;

    SizeScale(String... sizes) {
        this.sizes = List.of(sizes);
    }

    /** Sorts sizes from small to large. Numbers count as they are, because 38 is both a waist and a shoe size. */
    public static int positionOf(String size) {
        int letters = CLOTHES.sizes.indexOf(size);
        return letters >= 0 ? letters : Integer.parseInt(size);
    }

    public List<String> sizes() {
        return sizes;
    }
}
