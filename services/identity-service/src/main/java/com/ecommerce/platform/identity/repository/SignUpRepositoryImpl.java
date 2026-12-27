package com.ecommerce.platform.identity.repository;

import com.ecommerce.platform.data.jdbc.query.JdbcQueryExecutor;
import com.ecommerce.platform.data.jdbc.update.JdbcUpdateExecutor;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.jdbc.core.RowMapper;

import java.time.Duration;
import java.util.Optional;

@Setter
@NoArgsConstructor
public class SignUpRepositoryImpl implements SignUpRepository {

    private JdbcQueryExecutor jdbcQueryExecutor;
    private JdbcUpdateExecutor jdbcUpdateExecutor;

    @Override
    public void save(String email, String passwordHash, String codeHash, Duration validFor) {
        jdbcUpdateExecutor.update("INSERT INTO identity.iam_sign_up (email, password_hash, code_hash, expires_at) "
                + "VALUES (?, ?, ?, CURRENT_TIMESTAMP + make_interval(secs => ?)) ON CONFLICT (email) DO UPDATE "
                + "SET password_hash = EXCLUDED.password_hash, code_hash = EXCLUDED.code_hash, expires_at = EXCLUDED.expires_at, tries = 0",
                email, passwordHash, codeHash, validFor.toSeconds());
    }

    @Override
    public Optional<SignUp> tryCode(String email, int maxTries) {
        // Counts first and compares later, so that guessing in parallel gains nothing.
        if (jdbcUpdateExecutor.update("UPDATE identity.iam_sign_up SET tries = tries + 1 WHERE email = ? AND tries < ? AND expires_at > CURRENT_TIMESTAMP",
                email, maxTries) == 0) {
            return Optional.empty();
        }
        RowMapper<SignUp> row = (rs, rowNum) -> new SignUp(rs.getString("password_hash"), rs.getString("code_hash"));
        return jdbcQueryExecutor.queryForOptional("SELECT * FROM identity.iam_sign_up WHERE email = ?", row, email);
    }

    @Override
    public boolean delete(String email) {
        return jdbcUpdateExecutor.update("DELETE FROM identity.iam_sign_up WHERE email = ?", email) == 1;
    }

    @Override
    public int countAttempt(String key, Duration window) {
        jdbcUpdateExecutor.update("INSERT INTO identity.iam_attempt AS a (attempt_key) VALUES (?) ON CONFLICT (attempt_key) DO UPDATE "
                + "SET attempts = CASE WHEN a.window_start < CURRENT_TIMESTAMP - make_interval(secs => ?) THEN 1 ELSE a.attempts + 1 END, "
                + "window_start = CASE WHEN a.window_start < CURRENT_TIMESTAMP - make_interval(secs => ?) THEN CURRENT_TIMESTAMP ELSE a.window_start END",
                key, window.toSeconds(), window.toSeconds());
        RowMapper<Integer> row = (rs, rowNum) -> rs.getInt("attempts");
        return jdbcQueryExecutor.queryForObject("SELECT attempts FROM identity.iam_attempt WHERE attempt_key = ?", row, key);
    }

    @Override
    public long secondsLeft(String key, Duration window) {
        RowMapper<Long> row = (rs, rowNum) -> rs.getLong("seconds");
        return jdbcQueryExecutor.queryForObject("SELECT CEIL(EXTRACT(EPOCH FROM window_start + make_interval(secs => ?) - CURRENT_TIMESTAMP)) AS seconds "
                + "FROM identity.iam_attempt WHERE attempt_key = ?", row, window.toSeconds(), key);
    }

    @Override
    public void forgetOld() {
        jdbcUpdateExecutor.update("DELETE FROM identity.iam_sign_up WHERE expires_at < CURRENT_TIMESTAMP - INTERVAL '1 day'");
        jdbcUpdateExecutor.update("DELETE FROM identity.iam_attempt WHERE window_start < CURRENT_TIMESTAMP - INTERVAL '1 day'");
    }
}
