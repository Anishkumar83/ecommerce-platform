package com.ecommerce.platform.order.dto.request;

import com.ecommerce.platform.order.constants.ReturnStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** @param sellable whether goods that came back can be sold again. Only read when they arrive */
public record ReturnStatusRequest(
        @NotBlank(message = "The return reference is missing") String referenceId,
        @NotNull(message = "The return version is missing") Long version,
        @NotNull(message = "Choose a status") ReturnStatus statusCode,
        @Size(max = 500, message = "The note is too long") String note,
        Boolean sellable) {
}
