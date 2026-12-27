package com.ecommerce.platform.identity.service;

import com.ecommerce.platform.identity.AbstractIntegrationTest;
import com.ecommerce.platform.identity.dto.request.CreateUserRequest;
import com.ecommerce.platform.identity.dto.request.LoginRequest;
import com.ecommerce.platform.identity.exception.AccountLockedException;
import com.ecommerce.platform.identity.exception.AuthenticationFailedException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import static org.junit.jupiter.api.Assertions.assertThrows;

/** Runs without a surrounding transaction on purpose: the count of wrong passwords has to survive the failed sign-in. */
@SpringBootTest
class LoginLockIntegrationTest extends AbstractIntegrationTest {

    @Autowired private UserService userService;
    @Autowired private AuthenticationService authenticationService;

    @Test
    void anAccountLocksAfterFiveWrongPasswords() {
        userService.createUser(CreateUserRequest.builder().username("lock.me").email("lock.me@example.com").password("Correct@123").build());
        for (int i = 0; i < 4; i++) {
            assertThrows(AuthenticationFailedException.class, () -> signIn("Wrong@1234"));
        }
        assertThrows(AccountLockedException.class, () -> signIn("Wrong@1234"));
        assertThrows(AccountLockedException.class, () -> signIn("Correct@123"));
    }

    private void signIn(String password) {
        LoginRequest request = new LoginRequest();
        request.setUsername("lock.me");
        request.setPassword(password);
        authenticationService.login(request, "10.0.0.1", "test");
    }
}
