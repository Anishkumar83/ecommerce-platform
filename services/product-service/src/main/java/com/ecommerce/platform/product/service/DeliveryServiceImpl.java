package com.ecommerce.platform.product.service;

import com.ecommerce.platform.product.client.PartyClient;
import com.ecommerce.platform.product.constants.IndianStates;
import com.ecommerce.platform.product.domain.Pincode;
import com.ecommerce.platform.product.domain.Product;
import com.ecommerce.platform.product.domain.SellerDelivery;
import com.ecommerce.platform.product.domain.SellerDelivery.Rule;
import com.ecommerce.platform.product.dto.request.DeliveryCheckRequest;
import com.ecommerce.platform.product.dto.request.SaveSellerDeliveryRequest;
import com.ecommerce.platform.product.dto.response.DeliveryCheckResponse;
import com.ecommerce.platform.product.dto.response.PincodeResponse;
import com.ecommerce.platform.product.dto.response.SellerDeliveryResponse;
import com.ecommerce.platform.product.exception.ProductException;
import com.ecommerce.platform.product.repository.DeliveryRepository;
import com.ecommerce.platform.product.repository.ProductRepository;
import com.ecommerce.platform.web.security.Caller;
import lombok.NoArgsConstructor;
import lombok.Setter;
import com.ecommerce.platform.web.security.AccessDeniedException;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Collection;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Setter
@NoArgsConstructor
public class DeliveryServiceImpl implements DeliveryService {

    private static final String UNKNOWN = "This PIN code does not exist.";

    private DeliveryRepository deliveryRepository;
    private ProductRepository productRepository;
    private PincodeService pincodeService;
    private PartyClient partyClient;

    @Override
    public PincodeResponse lookUp(String pincode) {
        return pincodeService.lookUp(pincode).map(p -> new PincodeResponse(p.pincode(), p.city(), p.state(), p.areas()))
                .orElseThrow(() -> ProductException.notFound(UNKNOWN));
    }

    @Override
    public DeliveryCheckResponse check(DeliveryCheckRequest request) {
        Pincode to = pincodeService.find(request.pincode()).orElseThrow(() -> ProductException.notFound(UNKNOWN));
        List<Product> products = productRepository.findOnSale(request.productReferenceIds(), partyClient.findActiveSellers());
        return new DeliveryCheckResponse(to.pincode(), to.city(), to.state(), undeliverable(products, to).stream().map(Product::getReferenceId).toList());
    }

    @Override
    public void requireDeliverable(Collection<Product> products, String pincode) {
        Pincode to = pincodeService.find(pincode).orElseThrow(() -> ProductException.conflict("The PIN code " + pincode + " does not exist. Check the address."));
        List<Product> not = undeliverable(products, to);
        if (!not.isEmpty()) {
            throw ProductException.conflict(not.getFirst().getName() + " cannot be delivered to " + to.city() + " " + pincode
                    + ". Remove it from your bag or choose another address.");
        }
    }

    private List<Product> undeliverable(Collection<Product> products, Pincode to) {
        Set<String> closed = deliveryRepository.findBySellers(products.stream().map(Product::getSellerPartyReferenceId).collect(Collectors.toSet())).stream()
                .filter(d -> !d.covers(to)).map(SellerDelivery::getSellerPartyReferenceId).collect(Collectors.toSet());
        return products.stream().filter(p -> closed.contains(p.getSellerPartyReferenceId())).toList();
    }

    @Override
    public SellerDeliveryResponse getSeller(String seller) {
        requireOwn(seller);
        return deliveryRepository.findBySellers(List.of(seller)).stream().findFirst()
                .map(d -> new SellerDeliveryResponse(seller, d.getVersion(), d.isAllIndia(), places(d, false, !d.isAllIndia()), places(d, true, true), places(d, true, false)))
                .orElseGet(() -> new SellerDeliveryResponse(seller, null, true, List.of(), List.of(), List.of()));
    }

    @Override
    @Transactional
    public SellerDeliveryResponse saveSeller(SaveSellerDeliveryRequest request) {
        String seller = request.sellerPartyReferenceId();
        requireOwn(seller);
        Set<String> states = new HashSet<>();
        for (String state : request.states()) {
            states.add(IndianStates.find(state).orElseThrow(() -> ProductException.invalid("Unknown state: " + state)));
        }
        Set<String> also = Set.copyOf(request.alsoPincodes());
        if (also.isEmpty() && states.size() == (request.allIndia() ? IndianStates.ALL.size() : 0)) {
            throw ProductException.invalid("This leaves no place to deliver to. Choose at least one state or PIN code.");
        }
        List<Rule> rules = new ArrayList<>();
        states.forEach(state -> rules.add(new Rule(false, state, !request.allIndia())));
        also.forEach(pin -> rules.add(new Rule(true, pin, true)));
        for (String pin : Set.copyOf(request.neverPincodes())) {
            if (also.contains(pin)) {
                throw ProductException.invalid("The PIN code " + pin + " is in both lists.");
            }
            rules.add(new Rule(true, pin, false));
        }
        deliveryRepository.save(SellerDelivery.builder().sellerPartyReferenceId(seller).version(request.version()).allIndia(request.allIndia()).rules(rules).build(),
                Caller.current().subject());
        return getSeller(seller);
    }

    private static List<String> places(SellerDelivery delivery, boolean pin, boolean allowed) {
        return delivery.getRules().stream().filter(r -> r.pin() == pin && r.allowed() == allowed).map(Rule::place).toList();
    }

    /** party-service only returns sellers the caller may work with. */
    private void requireOwn(String seller) {
        partyClient.findSeller(seller).orElseThrow(() -> new AccessDeniedException("This is not a seller you can work with."));
    }
}
