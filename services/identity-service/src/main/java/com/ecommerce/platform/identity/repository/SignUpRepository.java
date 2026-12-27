package com.ecommerce.platform.identity.repository;

import java.time.Duration;
import java.util.Optional;

/** Sign-ups that wait for their code, and how often things were tried. */
public interface SignUpRepository {

    record SignUp(String passwordHash, String codeHash) {
    }

    /** Starts over if the address is waiting already: the earlier code stops working. */
    void save(String email, String passwordHash, String codeHash, Duration validFor);

    /** Uses up one of the tries. Empty when there are none left, or the code has expired. */
    Optional<SignUp> tryCode(String email, int maxTries);

    /** False when somebody else has finished it in the meantime. */
    boolean delete(String email);

    /** Counts an attempt and returns how many there were in this window. Starts a new window once the last one is over. */
    int countAttempt(String key, Duration window);

    long secondsLeft(String key, Duration window);

    void forgetOld();
}
