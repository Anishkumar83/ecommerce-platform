package com.ecommerce.platform.identity.service;

import com.ecommerce.platform.identity.dto.request.RegisterCustomerRequest;
import com.ecommerce.platform.identity.exception.IdentityException;
import com.ecommerce.platform.identity.repository.SignUpRepository;
import com.ecommerce.platform.identity.repository.SignUpRepository.SignUp;
import com.ecommerce.platform.identity.repository.UserRepository;
import com.ecommerce.platform.identity.util.TokenHashUtil;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.transaction.support.TransactionTemplate;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Duration;
import java.util.Locale;

@Setter
@NoArgsConstructor
public class SignUpServiceImpl implements SignUpService {

    private static final Duration VALID_FOR = Duration.ofMinutes(15);
    private static final int MAX_TRIES = 5;

    private final SecureRandom random = new SecureRandom();
    private SignUpRepository signUpRepository;
    private UserRepository userRepository;
    private UserService userService;
    private PasswordService passwordService;
    private MailSender mailSender;
    private TransactionTemplate transactionTemplate;
    private String shopName;
    private String shopUrl;

    @Override
    public void start(RegisterCustomerRequest request) {
        passwordService.validatePasswordPolicy(request.getPassword());
        String email = normalize(request.getEmail());
        signUpRepository.forgetOld();
        // Both ways hash a password and send a mail, so they also take equally long.
        String passwordHash = passwordService.hashPassword(request.getPassword());
        if (userRepository.existsByEmail(email) || userRepository.existsByUsername(email)) {
            mailSender.send(email, "You already have an account at " + shopName, """
                    Somebody, probably you, tried to create an account with this email address. There already is one.

                    Sign in: %1$s/sign-in
                    Forgot your password? %1$s/forgot-password

                    If this was not you, there is nothing to do. Nobody got into your account.""".formatted(shopUrl));
            return;
        }
        String code = "%06d".formatted(random.nextInt(1_000_000));
        signUpRepository.save(email, passwordHash, hash(email, code), VALID_FOR);
        mailSender.send(email, code + " is your code for " + shopName, """
                Your code is %s

                Enter it in the shop to finish creating your account. It works for %d minutes.
                Nobody from %s will ever ask you for it.

                If you did not want an account, ignore this email.""".formatted(code, VALID_FOR.toMinutes(), shopName));
    }

    @Override
    public String confirm(String address, String code) {
        String email = normalize(address);
        SignUp signUp = signUpRepository.tryCode(email, MAX_TRIES)
                .orElseThrow(() -> new IdentityException("CODE_EXPIRED", "This code no longer works. Request a new one."));
        if (!MessageDigest.isEqual(hash(email, code.trim()).getBytes(StandardCharsets.UTF_8), signUp.codeHash().getBytes(StandardCharsets.UTF_8))) {
            throw new IdentityException("CODE_WRONG", "This code is not right. Check the email and try again.");
        }
        transactionTemplate.executeWithoutResult(tx -> {
            if (!signUpRepository.delete(email)) {
                throw new IdentityException("CODE_EXPIRED", "This code no longer works. Request a new one.");
            }
            userService.registerCustomer(email, signUp.passwordHash());
        });
        return email;
    }

    private static String normalize(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private static String hash(String email, String code) {
        return TokenHashUtil.hash(email + "|" + code);
    }
}
