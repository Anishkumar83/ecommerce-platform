package com.ecommerce.platform.order.dto.request;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public record CustomerSummaryRequest(
        @NotNull @Size(max = 100, message = "Ask for at most 100 customers at a time") List<String> userReferenceIds) {
}
