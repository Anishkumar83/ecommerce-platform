package com.ecommerce.platform.identity.service;

import com.ecommerce.platform.identity.exception.IdentityException;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSenderImpl;

import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Properties;

/** Sends through the mail server in MAIL_HOST. Without one, as in development, every mail becomes a text file in a folder. */
@Slf4j
@Setter
@NoArgsConstructor
public class MailSenderImpl implements MailSender {

    private static final DateTimeFormatter NAME = DateTimeFormatter.ofPattern("yyyyMMdd-HHmmss-SSS");

    private String host;
    private int port;
    private String username;
    private String password;
    private String from;
    private String folder;
    private JavaMailSenderImpl server;

    /** Called by Spring once everything is set. */
    public void start() {
        if (host == null || host.isBlank()) {
            log.warn("MAIL_HOST is not set. Mails are not sent but written to {}", Path.of(folder).toAbsolutePath());
            return;
        }
        server = new JavaMailSenderImpl();
        server.setHost(host);
        server.setPort(port);
        server.setUsername(username);
        server.setPassword(password);
        Properties settings = server.getJavaMailProperties();
        settings.put("mail.smtp.auth", username != null && !username.isBlank());
        settings.put("mail.smtp.starttls.enable", true);
        settings.put("mail.smtp.connectiontimeout", 5000);
        settings.put("mail.smtp.timeout", 10000);
        settings.put("mail.smtp.writetimeout", 10000);
    }

    @Override
    public void send(String to, String subject, String text) {
        try {
            if (server == null) {
                Path file = Files.createDirectories(Path.of(folder)).resolve(LocalDateTime.now().format(NAME) + ".txt");
                Files.writeString(file, "To: " + to + "\nSubject: " + subject + "\n\n" + text + "\n");
                return;
            }
            SimpleMailMessage mail = new SimpleMailMessage();
            mail.setFrom(from);
            mail.setTo(to);
            mail.setSubject(subject);
            mail.setText(text);
            server.send(mail);
        } catch (Exception ex) {
            log.error("A mail could not be sent: {}", ex.toString());
            throw new IdentityException("MAIL_FAILED", "We could not send the email. Try again in a moment.", ex);
        }
    }
}
