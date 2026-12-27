package com.ecommerce.platform.product.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.List;

/**
 * @param version of the settings that were shown. Null when the seller had none
 * @param allIndia true: everywhere except the states. False: only in the states
 * @param alsoPincodes delivered to whatever the state says. 2 to 6 digits, where fewer than 6 mean all that begin with them
 * @param neverPincodes the opposite
 */
public record SaveSellerDeliveryRequest(
        @NotBlank(message = "Choose a seller") String sellerPartyReferenceId, Long version, boolean allIndia,
        @NotNull @Size(max = 36) List<@NotBlank String> states,
        @NotNull @Size(max = 500, message = "Enter at most 500 PIN codes") List<@NotNull @Pattern(regexp = "[1-9][0-9]{1,5}", message = "A PIN code has 6 digits, or 2 to 5 for a whole area") String> alsoPincodes,
        @NotNull @Size(max = 500, message = "Enter at most 500 PIN codes") List<@NotNull @Pattern(regexp = "[1-9][0-9]{1,5}", message = "A PIN code has 6 digits, or 2 to 5 for a whole area") String> neverPincodes) {
}
