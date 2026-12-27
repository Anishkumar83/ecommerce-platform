package com.ecommerce.platform.product.dto.response;

import java.util.List;

public record PincodeResponse(String pincode, String city, String state, List<String> areas) {
}
