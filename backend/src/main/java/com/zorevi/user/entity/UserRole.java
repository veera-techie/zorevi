package com.zorevi.user.entity;

public enum UserRole {
    CUSTOMER,
    DESIGNER_APPLICANT,
    DESIGNER,
    PERSONAL_STYLIST_APPLICANT,
    PERSONAL_STYLIST,
    ADMIN;

    public static boolean isPersonalStylist(UserRole role) {
        return role == DESIGNER || role == PERSONAL_STYLIST;
    }

    public static boolean isPersonalStylistApplicant(UserRole role) {
        return role == DESIGNER_APPLICANT || role == PERSONAL_STYLIST_APPLICANT;
    }

    public static UserRole fromApiValue(String value) {
        if (value == null) throw new IllegalArgumentException("Account role is required.");
        return switch (value.trim().toUpperCase(java.util.Locale.ROOT)) {
            case "DESIGNER" -> PERSONAL_STYLIST;
            case "DESIGNER_APPLICANT" -> PERSONAL_STYLIST_APPLICANT;
            default -> valueOf(value.trim().toUpperCase(java.util.Locale.ROOT));
        };
    }

    public UserRole canonical() {
        if (isPersonalStylist(this)) return PERSONAL_STYLIST;
        if (isPersonalStylistApplicant(this)) return PERSONAL_STYLIST_APPLICANT;
        return this;
    }
}
