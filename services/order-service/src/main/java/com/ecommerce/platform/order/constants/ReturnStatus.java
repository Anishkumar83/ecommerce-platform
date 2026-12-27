package com.ecommerce.platform.order.constants;

import java.util.Set;

/** The steps of a return, and where the seller can take it. The customer can cancel until the goods are back. */
public enum ReturnStatus {
    REQUESTED, APPROVED, RECEIVED, COMPLETED, REJECTED, CANCELLED;

    /** An exchange is done once the goods are back, because the replacement is an order of its own. A return still owes the money. */
    public Set<ReturnStatus> next(boolean exchange) {
        return switch (this) {
            case REQUESTED -> Set.of(APPROVED, REJECTED);
            case APPROVED -> Set.of(exchange ? COMPLETED : RECEIVED, REJECTED);
            case RECEIVED -> Set.of(COMPLETED);
            case COMPLETED, REJECTED, CANCELLED -> Set.of();
        };
    }
}
