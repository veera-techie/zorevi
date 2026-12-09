package com.zorevi.user.service;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

@Component
@Order(0)
public class AccountIdentifierBackfillRunner implements ApplicationRunner {
    private final UserAccountService accounts;

    public AccountIdentifierBackfillRunner(UserAccountService accounts) { this.accounts = accounts; }

    @Override
    public void run(ApplicationArguments args) { accounts.backfillAccountIdentifiers(); }
}
