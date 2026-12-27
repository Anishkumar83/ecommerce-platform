package com.ecommerce.platform.order.service;

import com.ecommerce.platform.order.constants.ReferenceIdPrefix;
import com.ecommerce.platform.order.domain.CustomerAddress;
import com.ecommerce.platform.order.dto.request.CheckoutRequest.Address;
import com.ecommerce.platform.order.dto.request.SaveAddressRequest;
import com.ecommerce.platform.order.dto.response.AddressResponse;
import com.ecommerce.platform.order.dto.response.SavedAddressResponse;
import com.ecommerce.platform.order.exception.OrderException;
import com.ecommerce.platform.order.repository.AddressRepository;
import com.ecommerce.platform.order.util.ReferenceIdGenerator;
import com.ecommerce.platform.web.security.Caller;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.transaction.support.TransactionTemplate;

import java.util.List;
import java.util.function.Consumer;

@Setter
@NoArgsConstructor
public class AddressServiceImpl implements AddressService {

    private static final int MOST = 10;

    private AddressRepository addressRepository;
    private TransactionTemplate transactionTemplate;

    @Override
    public List<SavedAddressResponse> getMine() {
        return addressRepository.findByCustomer(customer()).stream().map(AddressServiceImpl::toResponse).toList();
    }

    @Override
    public List<SavedAddressResponse> save(SaveAddressRequest request) {
        Address address = tidy(request.address());
        String user = Caller.current().subject();
        return change(book -> {
            String reference = request.referenceId();
            if (reference != null) {
                CustomerAddress known = find(book, reference);
                known.setAddress(address);
                known.setVersion(request.version());
                addressRepository.update(known, user);
            } else {
                // Saving the same address again keeps one of it.
                reference = book.stream().filter(b -> b.getAddress().equals(address)).map(CustomerAddress::getReferenceId).findFirst().orElse(null);
                if (reference == null) {
                    if (book.size() >= MOST) {
                        throw OrderException.conflict("You can keep " + MOST + " addresses. Remove one first.");
                    }
                    reference = ReferenceIdGenerator.generate(ReferenceIdPrefix.ADDRESS);
                    addressRepository.insert(CustomerAddress.builder().referenceId(reference).customerUserReferenceId(customer()).address(address).build(), user);
                }
            }
            if (request.preferred() || book.isEmpty()) {
                addressRepository.prefer(customer(), reference, user);
            }
        });
    }

    @Override
    public List<SavedAddressResponse> delete(String referenceId) {
        return change(book -> {
            CustomerAddress gone = find(book, referenceId);
            addressRepository.delete(gone.getId());
            if (gone.isPreferred()) {
                book.stream().filter(b -> b != gone).findFirst().ifPresent(next -> addressRepository.prefer(customer(), next.getReferenceId(), Caller.current().subject()));
            }
        });
    }

    private List<SavedAddressResponse> change(Consumer<List<CustomerAddress>> work) {
        String customer = customer();
        transactionTemplate.executeWithoutResult(tx -> {
            addressRepository.lock(customer);
            work.accept(addressRepository.findByCustomer(customer));
        });
        return getMine();
    }

    /** Only looks in the customer's own book, so the address of somebody else does not exist for them. */
    private static CustomerAddress find(List<CustomerAddress> book, String referenceId) {
        return book.stream().filter(b -> b.getReferenceId().equals(referenceId)).findFirst().orElseThrow(() -> OrderException.notFound("This address does not exist any more."));
    }

    private static Address tidy(Address a) {
        return new Address(a.recipientName().trim(), a.phone().trim(), a.line1().trim(), blankToNull(a.line2()), a.city().trim(), blankToNull(a.state()), a.postalCode().trim(), a.countryCode());
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private static String customer() {
        String user = Caller.current().userReferenceId();
        if (user == null) {
            throw OrderException.invalid("Only a signed-in person has addresses.");
        }
        return user;
    }

    private static SavedAddressResponse toResponse(CustomerAddress entry) {
        Address a = entry.getAddress();
        return new SavedAddressResponse(entry.getReferenceId(), entry.getVersion(), entry.isPreferred(),
                new AddressResponse(a.recipientName(), a.phone(), a.line1(), a.line2(), a.city(), a.state(), a.postalCode(), a.countryCode()));
    }
}
