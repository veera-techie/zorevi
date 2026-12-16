-- Hibernate maps these String fields as VARCHAR; normalize the legacy fixed-
-- width PostgreSQL columns so schema validation matches the entity mappings.
ALTER TABLE account_auth_challenges
    ALTER COLUMN code_hash TYPE VARCHAR(64)
    USING rtrim(code_hash)::VARCHAR(64);

ALTER TABLE booking_payment_attempts
    ALTER COLUMN currency DROP DEFAULT;

ALTER TABLE booking_payment_attempts
    ALTER COLUMN currency TYPE VARCHAR(3)
    USING rtrim(currency)::VARCHAR(3);

ALTER TABLE booking_payment_attempts
    ALTER COLUMN currency SET DEFAULT 'INR';
