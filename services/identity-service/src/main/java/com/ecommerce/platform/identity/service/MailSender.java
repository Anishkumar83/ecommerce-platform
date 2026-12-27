package com.ecommerce.platform.identity.service;

public interface MailSender {

    /** Throws when the mail could not be handed over. */
    void send(String to, String subject, String text);
}
