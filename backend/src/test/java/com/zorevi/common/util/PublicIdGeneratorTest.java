package com.zorevi.common.util;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.regex.Pattern;

import org.junit.jupiter.api.Test;

class PublicIdGeneratorTest {
    private static final Pattern SUFFIX_PATTERN = Pattern.compile("^[A-HJ-NP-Z]{5}[1-9]{5}$");

    @Test
    void generatedSuffixHasExactlyTenUppercaseAlphanumericCharactersFiveLettersAndFiveDigits() {
        for (int i = 0; i < 200; i++) {
            String suffix = PublicIdGenerator.generateSuffix();
            assertEquals(10, suffix.length());
            assertEquals(suffix.toUpperCase(), suffix);
            assertTrue(SUFFIX_PATTERN.matcher(suffix).matches(), "Unexpected suffix format: " + suffix);
            assertFalse(suffix.contains("I"));
            assertFalse(suffix.contains("O"));
            assertFalse(suffix.contains("0"));

            long letterCount = suffix.chars().filter(Character::isLetter).count();
            long digitCount = suffix.chars().filter(Character::isDigit).count();
            assertEquals(5, letterCount);
            assertEquals(5, digitCount);
        }
    }

    @Test
    void prefixedCodesPreservePrefixAndTenCharacterSuffixWithoutYearOrUuid() {
        String customerCode = PublicIdGenerator.generateCode("ZCU");
        String designerCode = PublicIdGenerator.generateCode("ZFD");
        String bookingRef = PublicIdGenerator.generateCode("ZV");
        String applicationId = PublicIdGenerator.generateCode("DSN");

        assertTrue(customerCode.matches("^ZCU-[A-HJ-NP-Z]{5}[1-9]{5}$"));
        assertTrue(designerCode.matches("^ZFD-[A-HJ-NP-Z]{5}[1-9]{5}$"));
        assertTrue(bookingRef.matches("^ZV-[A-HJ-NP-Z]{5}[1-9]{5}$"));
        assertTrue(applicationId.matches("^DSN-[A-HJ-NP-Z]{5}[1-9]{5}$"));
    }

    @Test
    void generateUniqueCodeRetriesOnCollisionsUntilCollisionFree() {
        List<String> candidates = List.of("ZCU-ABCDE12345", "ZCU-ABCDE12345", "ZCU-FGHJK67891");
        AtomicInteger index = new AtomicInteger();
        AtomicInteger checks = new AtomicInteger();

        String result = PublicIdGenerator.generateUniqueCode(
                () -> candidates.get(index.getAndIncrement()),
                candidate -> {
                    checks.incrementAndGet();
                    return "ZCU-ABCDE12345".equals(candidate);
                });

        assertEquals("ZCU-FGHJK67891", result);
        assertEquals(3, checks.get());
    }

    @Test
    void generateUniqueCodeThrowsIfAllRetryAttemptsCollide() {
        assertThrows(IllegalStateException.class,
                () -> PublicIdGenerator.generateUniqueCode("ZCU", candidate -> true));
    }
}
