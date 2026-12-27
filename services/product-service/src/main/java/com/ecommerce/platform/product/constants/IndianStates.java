package com.ecommerce.platform.product.constants;

import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;

/** States and union territories, spelled as in the PIN code master. */
public final class IndianStates {

    public static final List<String> ALL = List.of(
            "Andaman and Nicobar Islands",
            "Andhra Pradesh",
            "Arunachal Pradesh",
            "Assam",
            "Bihar",
            "Chandigarh",
            "Chhattisgarh",
            "Dadra and Nagar Haveli and Daman and Diu",
            "Delhi",
            "Goa",
            "Gujarat",
            "Haryana",
            "Himachal Pradesh",
            "Jammu and Kashmir",
            "Jharkhand",
            "Karnataka",
            "Kerala",
            "Ladakh",
            "Lakshadweep",
            "Madhya Pradesh",
            "Maharashtra",
            "Manipur",
            "Meghalaya",
            "Mizoram",
            "Nagaland",
            "Odisha",
            "Puducherry",
            "Punjab",
            "Rajasthan",
            "Sikkim",
            "Tamil Nadu",
            "Telangana",
            "Tripura",
            "Uttar Pradesh",
            "Uttarakhand",
            "West Bengal");

    /** Spellings India Post still uses. */
    private static final Map<String, String> OTHER_NAMES = Map.of(
            "orissa", "Odisha", "pondicherry", "Puducherry", "chattisgarh", "Chhattisgarh", "uttaranchal", "Uttarakhand", "new delhi", "Delhi",
            "dadra and nagar haveli", "Dadra and Nagar Haveli and Daman and Diu", "daman and diu", "Dadra and Nagar Haveli and Daman and Diu",
            "andaman and nicobar", "Andaman and Nicobar Islands");

    private IndianStates() {}

    public static Optional<String> find(String name) {
        String plain = name == null ? "" : name.replace("&", " and ").trim().replaceAll("\\s+", " ").toLowerCase(Locale.ROOT);
        String known = OTHER_NAMES.getOrDefault(plain, plain);
        return ALL.stream().filter(s -> s.equalsIgnoreCase(known)).findFirst();
    }
}
