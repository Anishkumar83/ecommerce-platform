package com.ecommerce.platform.identity.service;

import com.ecommerce.platform.identity.exception.TooManyAttemptsException;
import com.ecommerce.platform.identity.repository.SignUpRepository;
import com.ecommerce.platform.identity.util.TokenHashUtil;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Duration;

/** Slows down whoever tries the same thing again and again. */
@Setter
@NoArgsConstructor
public class AttemptLimiter {

    /** What is limited, and how often it may happen. An address can be shared by a whole office, so it gets more room. */
    public enum Limit {
        SIGN_UP_BY_ADDRESS(20, Duration.ofHours(1)),
        SIGN_UP_BY_EMAIL(5, Duration.ofHours(1)),
        CODE_BY_ADDRESS(40, Duration.ofMinutes(15)),
        LOGIN_BY_ADDRESS(100, Duration.ofMinutes(5)),
        RESET_BY_ADDRESS(20, Duration.ofHours(1)),
        RESET_BY_ACCOUNT(3, Duration.ofHours(1));

        private final int most;
        private final Duration window;

        Limit(int most, Duration window) {
            this.most = most;
            this.window = window;
        }
    }

    private SignUpRepository signUpRepository;

    /** Counts this attempt, and refuses it when there were too many. */
    public void check(Limit limit, String who) {
        String key = TokenHashUtil.hash(limit.name() + "|" + who);
        if (signUpRepository.countAttempt(key, limit.window) > limit.most) {
            long minutes = Math.max(1, (signUpRepository.secondsLeft(key, limit.window) + 59) / 60);
            throw new TooManyAttemptsException("Too many attempts. Try again in " + (minutes == 1 ? "a minute." : minutes + " minutes."));
        }
    }
}
