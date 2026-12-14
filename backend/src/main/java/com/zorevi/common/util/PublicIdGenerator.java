package com.zorevi.common.util;

import java.security.SecureRandom;
import java.util.Objects;
import java.util.function.Predicate;
import java.util.function.Supplier;

/**
 * Generates collision-checked public business identifiers with a 10-character
 * suffix composed of 5 uppercase letters followed by 5 digits (ABCDE12345),
 * omitting visually ambiguous characters (I, O, and 0).
 */
public final class PublicIdGenerator {
    static final String LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ";
    static final String DIGITS = "123456789";
    static final int LETTER_COUNT = 5;
    static final int DIGIT_COUNT = 5;
    static final int MAX_COLLISION_RETRIES = 1_000;

    private static final SecureRandom RANDOM = new SecureRandom();

    private PublicIdGenerator() {
    }

    /** Generates a 10-character public code suffix: 5 uppercase letters + 5 digits. */
    public static String generateSuffix() {
        StringBuilder suffix = new StringBuilder(LETTER_COUNT + DIGIT_COUNT);
        for (int i = 0; i < LETTER_COUNT; i++) {
            suffix.append(LETTERS.charAt(RANDOM.nextInt(LETTERS.length())));
        }
        for (int i = 0; i < DIGIT_COUNT; i++) {
            suffix.append(DIGITS.charAt(RANDOM.nextInt(DIGITS.length())));
        }
        return suffix.toString();
    }

    /** Generates a prefixed public ID in the form {@code PREFIX-ABCDE12345}. */
    public static String generateCode(String prefix) {
        if (prefix == null || prefix.isBlank()) {
            throw new IllegalArgumentException("Public ID prefix is required.");
        }
        return prefix.trim() + "-" + generateSuffix();
    }

    /** Generates a collision-free prefixed public ID by retrying while {@code existsCheck} returns true. */
    public static String generateUniqueCode(String prefix, Predicate<String> existsCheck) {
        Objects.requireNonNull(existsCheck, "Collision check predicate is required.");
        return generateUniqueCode(() -> generateCode(prefix), existsCheck);
    }

    static String generateUniqueCode(Supplier<String> candidateSupplier, Predicate<String> existsCheck) {
        Objects.requireNonNull(candidateSupplier, "Candidate supplier is required.");
        Objects.requireNonNull(existsCheck, "Collision check predicate is required.");
        for (int attempt = 0; attempt < MAX_COLLISION_RETRIES; attempt++) {
            String candidate = candidateSupplier.get();
            if (!existsCheck.test(candidate)) {
                return candidate;
            }
        }
        throw new IllegalStateException("Could not generate a collision-free public ID after " + MAX_COLLISION_RETRIES + " attempts.");
    }
}
