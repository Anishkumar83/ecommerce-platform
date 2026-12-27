package com.ecommerce.platform.product.service;

import com.ecommerce.platform.product.client.PincodeClient;
import com.ecommerce.platform.product.domain.Pincode;
import com.ecommerce.platform.product.exception.ProductException;
import com.ecommerce.platform.product.repository.DeliveryRepository;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.extern.slf4j.Slf4j;

import java.time.Duration;
import java.time.Instant;
import java.util.Optional;
import java.util.concurrent.Semaphore;

@Slf4j
@Setter
@NoArgsConstructor
public class PincodeServiceImpl implements PincodeService {

    /** PIN codes hardly ever change, so an answer of India Post is good for a while. */
    private static final Duration FRESH_FOR = Duration.ofDays(30);
    /** After a failure nobody else waits for it for this long. */
    private static final Duration PAUSE = Duration.ofMinutes(1);

    private DeliveryRepository deliveryRepository;
    private PincodeClient pincodeClient;
    /** Anybody can ask, so this keeps the shop from flooding a public service. */
    private final Semaphore calls = new Semaphore(4);
    private volatile Instant pausedUntil = Instant.MIN;

    @Override
    public Optional<Pincode> lookUp(String pincode) {
        Optional<Pincode> known = deliveryRepository.findPincode(pincode);
        if (known.map(Pincode::checkedAt).filter(at -> at.isAfter(Instant.now().minus(FRESH_FOR))).isPresent()) {
            return known;
        }
        if (Instant.now().isBefore(pausedUntil) || !calls.tryAcquire()) {
            return fromMaster(known, null);
        }
        try {
            Optional<Pincode> answer = pincodeClient.find(pincode);
            if (answer.isEmpty()) {
                return known;
            }
            // Sellers choose states, so a PIN code stays in the state the master has for it.
            Pincode latest = answer.get();
            Pincode kept = new Pincode(pincode, latest.city(), known.map(Pincode::state).orElse(latest.state()), latest.areas(), latest.checkedAt());
            deliveryRepository.savePincode(kept);
            return Optional.of(kept);
        } catch (IllegalStateException ex) {
            pausedUntil = Instant.now().plus(PAUSE);
            log.warn("PIN code service failed, using the master: {}", ex.getMessage());
            return fromMaster(known, ex);
        } finally {
            calls.release();
        }
    }

    @Override
    public Optional<Pincode> find(String pincode) {
        return deliveryRepository.findPincode(pincode).or(() -> lookUp(pincode));
    }

    /** Not in the master and nobody to ask is different from not existing. */
    private static Optional<Pincode> fromMaster(Optional<Pincode> known, Throwable cause) {
        if (known.isEmpty()) {
            throw ProductException.unavailable("This PIN code could not be checked. Try again in a minute.", cause);
        }
        return known;
    }
}
