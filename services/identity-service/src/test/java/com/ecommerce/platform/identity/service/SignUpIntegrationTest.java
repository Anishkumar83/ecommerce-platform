package com.ecommerce.platform.identity.service;

import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.authentication.TestingAuthenticationToken;
import com.ecommerce.platform.identity.dto.request.UpdateUserStatusRequest;
import com.ecommerce.platform.identity.repository.ActivityQueries;
import com.ecommerce.platform.web.activity.ActivityRequest;
import com.ecommerce.platform.web.activity.ActivityReader;
import com.ecommerce.platform.web.activity.Activity;
import com.ecommerce.platform.identity.AbstractIntegrationTest;
import com.ecommerce.platform.identity.controller.AuthController;
import com.ecommerce.platform.identity.dto.request.ConfirmSignUpRequest;
import com.ecommerce.platform.identity.dto.request.ForgotPasswordRequest;
import com.ecommerce.platform.identity.dto.request.LoginRequest;
import com.ecommerce.platform.identity.dto.request.RefreshTokenRequest;
import com.ecommerce.platform.identity.dto.request.RegisterCustomerRequest;
import com.ecommerce.platform.identity.dto.request.ResetPasswordRequest;
import com.ecommerce.platform.identity.dto.response.LoginResponse;
import com.ecommerce.platform.identity.exception.AuthenticationFailedException;
import com.ecommerce.platform.identity.exception.IdentityException;
import com.ecommerce.platform.identity.exception.InvalidTokenException;
import com.ecommerce.platform.identity.exception.TooManyAttemptsException;
import com.ecommerce.platform.identity.security.JwtTokenProvider;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import java.util.List;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.atLeastOnce;
import static org.mockito.Mockito.timeout;
import static org.mockito.Mockito.verify;

/** Creating a shop account, and what stops people who try too often. Every test has its own person and network address. */
@SpringBootTest
class SignUpIntegrationTest extends AbstractIntegrationTest {

    private static final String PASSWORD = "Shopper@123";

    @Autowired private AuthController auth;
    @Autowired private JwtTokenProvider tokens;
    @Autowired private JdbcTemplate jdbc;
    @MockitoBean(name = "mailSender") private MailSender mailSender;
    private String email;
    private MockHttpServletRequest http;

    @BeforeEach
    void setUp() {
        email = "p" + UUID.randomUUID().toString().substring(0, 8) + "@example.com";
        http = new MockHttpServletRequest();
        http.setRemoteAddr("10." + (int) (Math.random() * 250) + "." + (int) (Math.random() * 250) + "." + (int) (Math.random() * 250));
    }

    private void register(String address) {
        auth.register(RegisterCustomerRequest.builder().email(address).password(PASSWORD).build(), http);
    }

    private String lastMail(String part) {
        ArgumentCaptor<String> subject = ArgumentCaptor.forClass(String.class);
        ArgumentCaptor<String> text = ArgumentCaptor.forClass(String.class);
        verify(mailSender, timeout(3000).atLeastOnce()).send(eq(email), subject.capture(), text.capture());
        Matcher found = Pattern.compile(part).matcher(subject.getValue() + "\n" + text.getValue());
        assertTrue(found.find(), text.getValue());
        return found.group(1);
    }

    private LoginResponse confirm(String code) {
        return auth.confirmRegistration(new ConfirmSignUpRequest(email, code, "browser"), http).getData();
    }

    private LoginResponse signIn(String password) {
        LoginRequest request = new LoginRequest();
        request.setUsername(email);
        request.setPassword(password);
        return auth.login(request, http).getData();
    }

    private int accounts() {
        return jdbc.queryForObject("SELECT COUNT(*) FROM identity.iam_user WHERE email = ?", Integer.class, email);
    }

    @Test
    void anAccountExistsOnlyAfterTheCodeFromTheMail() {
        register(" " + email.toUpperCase() + " ");
        assertEquals(0, accounts());
        assertThrows(AuthenticationFailedException.class, () -> signIn(PASSWORD));

        LoginResponse login = confirm(lastMail("code is (\\d{6})"));
        assertTrue(login.getUser().isEmailVerified());
        assertEquals(List.of("CUSTOMER"), tokens.getRolesFromToken(login.getAccessToken()));
        assertEquals(List.of("ORDER_PLACE"), tokens.getPermissionsFromToken(login.getAccessToken()));
        assertEquals(email, signIn(PASSWORD).getUser().getEmail());
    }

    @Test
    void aCodeWorksOnceAndAllowsFiveTries() {
        register(email);
        String code = lastMail("code is (\\d{6})");
        String wrong = code.equals("000000") ? "000001" : "000000";
        for (int i = 0; i < 5; i++) {
            assertEquals("CODE_WRONG", assertThrows(IdentityException.class, () -> confirm(wrong)).getErrorCode());
        }
        assertEquals("CODE_EXPIRED", assertThrows(IdentityException.class, () -> confirm(code)).getErrorCode());
        assertEquals(0, accounts());

        register(email);
        String second = lastMail("code is (\\d{6})");
        confirm(second);
        assertThrows(IdentityException.class, () -> confirm(second));
        assertEquals(1, accounts());
    }

    @Test
    void anOldCodeIsRefused() {
        register(email);
        jdbc.update("UPDATE identity.iam_sign_up SET expires_at = CURRENT_TIMESTAMP - INTERVAL '1 second' WHERE email = ?", email);
        assertThrows(IdentityException.class, () -> confirm(lastMail("code is (\\d{6})")));
    }

    @Test
    void anAddressThatIsTakenIsOnlyToldSoByMail() {
        register(email);
        confirm(lastMail("code is (\\d{6})"));
        register(email); // Answers just as before.
        assertTrue(lastMail("(already have an account)").startsWith("already"));
        assertEquals(1, accounts());
    }

    @Test
    void signingUpAgainAndAgainIsStopped() {
        for (int i = 0; i < 5; i++) {
            register(email);
        }
        String message = assertThrows(TooManyAttemptsException.class, () -> register(email)).getMessage();
        assertTrue(message.matches("Too many attempts\\. Try again in \\d+ minutes\\."), message);
        for (int i = 0; i < 14; i++) {
            register("x" + i + email);
        }
        assertThrows(TooManyAttemptsException.class, () -> register("new" + email));
        // Claiming to come from elsewhere does not help.
        http.addHeader("X-Forwarded-For", "8.8.8.8");
        assertThrows(TooManyAttemptsException.class, () -> register("new" + email));

        jdbc.update("UPDATE identity.iam_attempt SET window_start = window_start - INTERVAL '1 hour'");
        register("new" + email);
    }

    @Test
    void aForgottenPasswordIsReplacedThroughTheLink() {
        register(email);
        LoginResponse before = confirm(lastMail("code is (\\d{6})"));
        auth.forgotPassword(new ForgotPasswordRequest(email), http);
        verify(mailSender, timeout(3000).atLeastOnce()).send(eq(email), eq("Choose a new password"), any());
        String token = lastMail("4300/reset-password\\?token=(\\w+)");

        ResetPasswordRequest reset = new ResetPasswordRequest();
        reset.setResetToken(token);
        reset.setNewPassword("Another@456");
        auth.resetPassword(reset, http);
        assertThrows(AuthenticationFailedException.class, () -> signIn(PASSWORD));
        assertFalse(signIn("Another@456").getAccessToken().isBlank());
        assertThrows(InvalidTokenException.class, () -> refresh(before.getRefreshToken()));
        verify(mailSender, atLeastOnce()).send(any(), any(), any());
    }

    @Test
    void aStolenTokenEndsAllSessionsButTwoTabsDoNot() {
        register(email);
        String first = confirm(lastMail("code is (\\d{6})")).getRefreshToken();
        String second = refresh(first).getRefreshToken();
        assertThrows(InvalidTokenException.class, () -> refresh(first));
        String third = refresh(second).getRefreshToken();

        jdbc.update("UPDATE identity.iam_refresh_token SET revoked_at = revoked_at - INTERVAL '5 minutes' WHERE revoked_at IS NOT NULL");
        assertThrows(InvalidTokenException.class, () -> refresh(first));
        assertThrows(InvalidTokenException.class, () -> refresh(third));
    }

    private LoginResponse refresh(String token) {
        RefreshTokenRequest request = new RefreshTokenRequest();
        request.setRefreshToken(token);
        request.setDeviceId("browser");
        return auth.refreshToken(request, http).getData();
    }

    @Autowired private ActivityReader activities;
    @Autowired private UserService users;

    @Test
    void activitiesTellCustomersFromStaff() {
        register(email);
        LoginResponse login = confirm(lastMail("code is (\\d{6})"));
        SecurityContextHolder.getContext().setAuthentication(new TestingAuthenticationToken("the.admin", null, "ROLE_PLATFORM_ADMIN"));
        try {
            users.updateUserStatus(UpdateUserStatusRequest.builder().referenceId(login.getUser().getReferenceId()).statusCode("SUSPENDED").build());
        } finally {
            SecurityContextHolder.clearContext();
        }
        List<Activity> found = activities.read(ActivityQueries.ALL, new ActivityRequest(null, null, null, null, email, null, null, null)).items();
        assertEquals(List.of("UPDATE_USER_STATUS", "LOGIN_SUCCESS", "CREATE_USER"), found.stream().map(Activity::eventCode).toList());
        assertEquals(List.of("STAFF", "CUSTOMER", "CUSTOMER"), found.stream().map(Activity::byCode).toList());
        assertEquals("the.admin", found.getFirst().actor());
        assertEquals("SIGN_IN", found.get(1).kindCode());
    }
}
