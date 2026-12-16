package com.zorevi.user.entity;

import static org.junit.jupiter.api.Assertions.assertEquals;

import org.junit.jupiter.api.Test;

class UserRoleTest {
    @Test
    void acceptsLegacyAndCanonicalStylistRoleValues() {
        assertEquals(UserRole.PERSONAL_STYLIST, UserRole.fromApiValue("designer"));
        assertEquals(UserRole.PERSONAL_STYLIST, UserRole.fromApiValue("personal_stylist"));
        assertEquals(UserRole.PERSONAL_STYLIST_APPLICANT, UserRole.fromApiValue("designer_applicant"));
        assertEquals(UserRole.PERSONAL_STYLIST_APPLICANT,
                UserRole.fromApiValue("personal_stylist_applicant"));
    }
}
