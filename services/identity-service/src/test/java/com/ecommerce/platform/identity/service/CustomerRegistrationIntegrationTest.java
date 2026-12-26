package com.ecommerce.platform.identity.service;

import com.ecommerce.platform.identity.AbstractIntegrationTest;
import com.ecommerce.platform.identity.controller.AuthController;
import com.ecommerce.platform.identity.dto.request.RegisterCustomerRequest;
import com.ecommerce.platform.identity.dto.response.LoginResponse;
import com.ecommerce.platform.identity.exception.ResourceAlreadyExistsException;
import com.ecommerce.platform.identity.security.JwtTokenProvider;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

@SpringBootTest
@Transactional
class CustomerRegistrationIntegrationTest extends AbstractIntegrationTest {

    @Autowired private AuthController authController;
    @Autowired private JwtTokenProvider tokens;

    @Test
    void newAccountsAreSignedInAndCanOnlyShop() {
        RegisterCustomerRequest request = RegisterCustomerRequest.builder().email("new.shopper@example.com").password("Shopper@123").build();
        LoginResponse login = authController.register(request, new MockHttpServletRequest()).getData();
        assertEquals("new.shopper@example.com", login.getUser().getEmail());
        assertEquals(List.of("CUSTOMER"), tokens.getRolesFromToken(login.getAccessToken()));
        assertEquals(List.of("ORDER_PLACE"), tokens.getPermissionsFromToken(login.getAccessToken()));
        assertThrows(ResourceAlreadyExistsException.class, () -> authController.register(request, new MockHttpServletRequest()));
    }
}
