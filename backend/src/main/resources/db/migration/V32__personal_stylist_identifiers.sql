-- Rename the existing schema in place. PostgreSQL keeps column dependencies,
-- indexes, constraints, and sequence state attached to their objects.
DO $$
DECLARE
    object_name record;
    old_exists boolean;
    new_exists boolean;
BEGIN
    FOR object_name IN
        SELECT * FROM (VALUES
            ('designer_profiles', 'personal_stylist_profiles'),
            ('designer_applications', 'personal_stylist_applications'),
            ('designer_application_reviews', 'personal_stylist_application_reviews'),
            ('designer_application_account_links', 'personal_stylist_application_account_links'),
            ('designer_store_locations', 'personal_stylist_store_locations'),
            ('designer_services', 'personal_stylist_services'),
            ('designer_portfolio_items', 'personal_stylist_portfolio_items'),
            ('designer_availability_settings', 'personal_stylist_availability_settings'),
            ('designer_weekly_availability', 'personal_stylist_weekly_availability'),
            ('designer_availability_exceptions', 'personal_stylist_availability_exceptions'),
            ('designer_payouts', 'personal_stylist_payouts')
        ) AS names(old_name, new_name)
    LOOP
        old_exists := to_regclass(format('public.%I', object_name.old_name)) IS NOT NULL;
        new_exists := to_regclass(format('public.%I', object_name.new_name)) IS NOT NULL;

        IF old_exists AND new_exists THEN
            RAISE EXCEPTION 'Both legacy table public.% and canonical table public.% exist; refusing ambiguous rename',
                object_name.old_name, object_name.new_name;
        ELSIF old_exists THEN
            EXECUTE format('ALTER TABLE public.%I RENAME TO %I', object_name.old_name, object_name.new_name);
        END IF;
    END LOOP;

    IF to_regclass('public.personal_stylist_applications') IS NULL THEN
        CREATE TABLE public.personal_stylist_applications (
            application_id VARCHAR(64) PRIMARY KEY,
            full_name VARCHAR(255) NOT NULL,
            phone VARCHAR(255) NOT NULL,
            email VARCHAR(255) NOT NULL,
            address VARCHAR(2000) NOT NULL,
            city VARCHAR(255) NOT NULL,
            skills_json VARCHAR(20000) NOT NULL,
            experience VARCHAR(255) NOT NULL,
            starting_price NUMERIC(12,2) NOT NULL,
            portfolio_link VARCHAR(2000),
            attachments_json VARCHAR(30000) NOT NULL,
            status VARCHAR(255) NOT NULL,
            submitted_at TIMESTAMPTZ NOT NULL
        );
    END IF;
END $$;

DO $$
DECLARE
    column_name record;
    old_exists boolean;
    new_exists boolean;
BEGIN
    FOR column_name IN
        SELECT * FROM (VALUES
            ('app_users', 'designer_code', 'personal_stylist_code'),
            ('personal_stylist_services', 'designer_id', 'personal_stylist_id'),
            ('personal_stylist_portfolio_items', 'designer_id', 'personal_stylist_id'),
            ('personal_stylist_availability_settings', 'designer_id', 'personal_stylist_id'),
            ('personal_stylist_weekly_availability', 'designer_id', 'personal_stylist_id'),
            ('personal_stylist_availability_exceptions', 'designer_id', 'personal_stylist_id'),
            ('bookings', 'designer_id', 'personal_stylist_id'),
            ('bookings', 'designer_name', 'personal_stylist_name'),
            ('bookings', 'designer_code', 'personal_stylist_code'),
            ('bookings', 'designer_note', 'personal_stylist_note'),
            ('booking_reviews', 'designer_id', 'personal_stylist_id'),
            ('booking_reviews', 'designer_response', 'personal_stylist_response'),
            ('booking_refunds', 'designer_id', 'personal_stylist_id'),
            ('booking_refunds', 'designer_compensation', 'personal_stylist_compensation'),
            ('personal_stylist_payouts', 'designer_id', 'personal_stylist_id')
        ) AS names(table_name, old_name, new_name)
    LOOP
        IF to_regclass(format('public.%I', column_name.table_name)) IS NOT NULL THEN
            SELECT EXISTS (
                SELECT 1 FROM information_schema.columns cols
                    WHERE cols.table_schema = 'public'
                      AND cols.table_name = column_name.table_name
                      AND cols.column_name = column_name.old_name
            ) INTO old_exists;
            SELECT EXISTS (
                SELECT 1 FROM information_schema.columns cols
                WHERE cols.table_schema = 'public'
                  AND cols.table_name = column_name.table_name
                  AND cols.column_name = column_name.new_name
            ) INTO new_exists;

            IF old_exists AND new_exists THEN
                RAISE EXCEPTION 'Both legacy column public.%.% and canonical column public.%.% exist; refusing ambiguous rename',
                    column_name.table_name, column_name.old_name, column_name.table_name, column_name.new_name;
            ELSIF old_exists THEN
                EXECUTE format('ALTER TABLE public.%I RENAME COLUMN %I TO %I',
                    column_name.table_name, column_name.old_name, column_name.new_name);
            END IF;
        END IF;
    END LOOP;
END $$;

ALTER TABLE app_user_roles ALTER COLUMN role TYPE VARCHAR(32);

DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM app_user_roles legacy
        JOIN app_user_roles canonical
          ON canonical.user_id = legacy.user_id
         AND ((legacy.role = 'DESIGNER' AND canonical.role = 'PERSONAL_STYLIST')
           OR (legacy.role = 'DESIGNER_APPLICANT' AND canonical.role = 'PERSONAL_STYLIST_APPLICANT'))
    ) THEN
        RAISE EXCEPTION 'Duplicate legacy and canonical stylist roles exist for the same user; resolve them before migration';
    END IF;

    ALTER TABLE app_user_roles DROP CONSTRAINT IF EXISTS ck_app_user_roles_value;
    ALTER TABLE app_user_roles DROP CONSTRAINT IF EXISTS app_user_roles_role_check;

    UPDATE app_user_roles
    SET role = CASE role
        WHEN 'DESIGNER' THEN 'PERSONAL_STYLIST'
        WHEN 'DESIGNER_APPLICANT' THEN 'PERSONAL_STYLIST_APPLICANT'
        ELSE role
    END
    WHERE role IN ('DESIGNER', 'DESIGNER_APPLICANT');

    ALTER TABLE app_user_roles
        ADD CONSTRAINT ck_app_user_roles_value
        CHECK (role IN ('CUSTOMER', 'PERSONAL_STYLIST_APPLICANT', 'PERSONAL_STYLIST', 'ADMIN'));
END $$;

DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM customer_wishlist_items legacy
        JOIN customer_wishlist_items canonical
          ON canonical.customer_id = legacy.customer_id
         AND canonical.item_id = legacy.item_id
         AND canonical.item_type = 'PERSONAL_STYLIST'
        WHERE legacy.item_type = 'DESIGNER'
    ) THEN
        RAISE EXCEPTION 'Duplicate legacy and canonical stylist wishlist items exist; resolve them before migration';
    END IF;

    ALTER TABLE customer_wishlist_items
        DROP CONSTRAINT IF EXISTS customer_wishlist_items_item_type_check;

    UPDATE customer_wishlist_items
    SET item_type = 'PERSONAL_STYLIST'
    WHERE item_type = 'DESIGNER';

    ALTER TABLE customer_wishlist_items
        ADD CONSTRAINT ck_customer_wishlist_item_type
        CHECK (item_type IN ('PERSONAL_STYLIST', 'MALL'));
END $$;

UPDATE booking_history SET actor_role = 'PERSONAL_STYLIST' WHERE actor_role = 'DESIGNER';
UPDATE bookings SET cancelled_by_role = 'PERSONAL_STYLIST' WHERE cancelled_by_role = 'DESIGNER';

-- Rename legacy constraint identifiers. Column and table dependencies remain attached.
DO $$
DECLARE
    object_name record;
    new_name text;
BEGIN
    FOR object_name IN
        SELECT n.nspname AS schema_name, t.relname AS table_name, c.conname AS constraint_name
        FROM pg_constraint c
        JOIN pg_class t ON t.oid = c.conrelid
        JOIN pg_namespace n ON n.oid = t.relnamespace
        WHERE n.nspname = 'public'
          AND c.conname LIKE '%designer%'
    LOOP
        new_name := replace(object_name.constraint_name, 'designer', 'personal_stylist');
        IF EXISTS (
            SELECT 1 FROM pg_constraint existing
            JOIN pg_class t ON t.oid = existing.conrelid
            JOIN pg_namespace n ON n.oid = t.relnamespace
            WHERE n.nspname = object_name.schema_name
              AND t.relname = object_name.table_name
              AND existing.conname = new_name
        ) THEN
            RAISE EXCEPTION 'Both legacy and canonical constraint names exist on %.%: %, %',
                object_name.schema_name, object_name.table_name, object_name.constraint_name, new_name;
        END IF;
        EXECUTE format('ALTER TABLE %I.%I RENAME CONSTRAINT %I TO %I',
            object_name.schema_name, object_name.table_name, object_name.constraint_name, new_name);
    END LOOP;
END $$;

DO $$
DECLARE
    object_name record;
    new_name text;
BEGIN
    FOR object_name IN
        SELECT n.nspname AS schema_name, c.relname AS object_name, c.relkind
        FROM pg_class c
        JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname = 'public'
          AND c.relkind IN ('i', 'S')
          AND c.relname LIKE '%designer%'
    LOOP
        new_name := replace(object_name.object_name, 'designer', 'personal_stylist');
        IF EXISTS (
            SELECT 1 FROM pg_class existing
            JOIN pg_namespace n ON n.oid = existing.relnamespace
            WHERE n.nspname = object_name.schema_name
              AND existing.relname = new_name
              AND existing.oid <> to_regclass(format('%I.%I', object_name.schema_name, object_name.object_name))
        ) THEN
            RAISE EXCEPTION 'Both legacy and canonical database object names exist: %.%, %',
                object_name.schema_name, object_name.object_name, new_name;
        END IF;

        IF object_name.relkind = 'i' THEN
            EXECUTE format('ALTER INDEX %I.%I RENAME TO %I',
                object_name.schema_name, object_name.object_name, new_name);
        ELSE
            EXECUTE format('ALTER SEQUENCE %I.%I RENAME TO %I',
                object_name.schema_name, object_name.object_name, new_name);
        END IF;
    END LOOP;
END $$;

CREATE OR REPLACE FUNCTION fn_enforce_booking_slot_integrity()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.slot_reserved = TRUE AND NEW.status IN ('PENDING_APPROVAL', 'AWAITING_PAYMENT', 'ALTERNATIVE_PROPOSED', 'CONFIRMED') THEN
        PERFORM pg_advisory_xact_lock(hashtext(NEW.personal_stylist_id::text || ':' || NEW.scheduled_date::text));
        PERFORM pg_advisory_xact_lock(hashtext(NEW.customer_id::text || ':' || NEW.scheduled_date::text));

        IF EXISTS (
            SELECT 1 FROM bookings b
            WHERE b.id <> NEW.id
              AND b.personal_stylist_id = NEW.personal_stylist_id
              AND b.scheduled_date = NEW.scheduled_date
              AND b.slot_reserved = TRUE
              AND b.status IN ('PENDING_APPROVAL', 'AWAITING_PAYMENT', 'ALTERNATIVE_PROPOSED', 'CONFIRMED')
              AND NEW.start_time < b.end_time
              AND NEW.end_time > b.start_time
        ) THEN
            RAISE EXCEPTION 'BOOKING_PERSONAL_STYLIST_SLOT_CONFLICT' USING ERRCODE = '23P01';
        END IF;

        IF EXISTS (
            SELECT 1 FROM bookings b
            WHERE b.id <> NEW.id
              AND b.customer_id = NEW.customer_id
              AND b.scheduled_date = NEW.scheduled_date
              AND b.slot_reserved = TRUE
              AND b.status IN ('AWAITING_PAYMENT', 'CONFIRMED')
              AND (NEW.booking_group_id IS NULL OR b.booking_group_id IS DISTINCT FROM NEW.booking_group_id)
              AND NEW.status IN ('AWAITING_PAYMENT', 'CONFIRMED')
              AND NEW.start_time < b.end_time
              AND NEW.end_time > b.start_time
        ) THEN
            RAISE EXCEPTION 'BOOKING_CUSTOMER_SLOT_CONFLICT' USING ERRCODE = '23P01';
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_enforce_booking_slot_integrity ON bookings;
CREATE TRIGGER trg_enforce_booking_slot_integrity
    BEFORE INSERT OR UPDATE OF personal_stylist_id, customer_id, scheduled_date, start_time, end_time, status, slot_reserved
    ON bookings
    FOR EACH ROW
    EXECUTE FUNCTION fn_enforce_booking_slot_integrity();
