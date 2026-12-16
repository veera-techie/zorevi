-- Run only during a maintenance window, after stopping the renamed application.
-- This reverses V32's names and data labels without dropping rows.
BEGIN;

DO $$
DECLARE
    object_name record;
    old_exists boolean;
    new_exists boolean;
BEGIN
    IF EXISTS (
        SELECT 1 FROM app_user_roles legacy
        JOIN app_user_roles canonical ON canonical.user_id = legacy.user_id
        WHERE (legacy.role = 'PERSONAL_STYLIST' AND canonical.role = 'DESIGNER')
           OR (legacy.role = 'PERSONAL_STYLIST_APPLICANT' AND canonical.role = 'DESIGNER_APPLICANT')
    ) THEN
        RAISE EXCEPTION 'Duplicate canonical and legacy stylist roles exist; resolve them before rollback';
    END IF;

    IF EXISTS (
        SELECT 1 FROM customer_wishlist_items canonical
        JOIN customer_wishlist_items legacy
          ON legacy.customer_id = canonical.customer_id
         AND legacy.item_id = canonical.item_id
         AND legacy.item_type = 'DESIGNER'
        WHERE canonical.item_type = 'PERSONAL_STYLIST'
    ) THEN
        RAISE EXCEPTION 'Duplicate canonical and legacy stylist wishlist items exist; resolve them before rollback';
    END IF;

    ALTER TABLE app_user_roles DROP CONSTRAINT IF EXISTS ck_app_user_roles_value;
    UPDATE app_user_roles
    SET role = CASE role
        WHEN 'PERSONAL_STYLIST' THEN 'DESIGNER'
        WHEN 'PERSONAL_STYLIST_APPLICANT' THEN 'DESIGNER_APPLICANT'
        ELSE role
    END
    WHERE role IN ('PERSONAL_STYLIST', 'PERSONAL_STYLIST_APPLICANT');
    ALTER TABLE app_user_roles ALTER COLUMN role TYPE VARCHAR(24);
    ALTER TABLE app_user_roles
        ADD CONSTRAINT ck_app_user_roles_value
        CHECK (role IN ('CUSTOMER', 'DESIGNER_APPLICANT', 'DESIGNER', 'ADMIN'));

    ALTER TABLE customer_wishlist_items DROP CONSTRAINT IF EXISTS ck_customer_wishlist_item_type;
    UPDATE customer_wishlist_items
    SET item_type = 'DESIGNER'
    WHERE item_type = 'PERSONAL_STYLIST';
    ALTER TABLE customer_wishlist_items
        ADD CONSTRAINT customer_wishlist_items_item_type_check
        CHECK (item_type IN ('DESIGNER', 'MALL'));

    UPDATE booking_history SET actor_role = 'DESIGNER' WHERE actor_role = 'PERSONAL_STYLIST';
    UPDATE bookings SET cancelled_by_role = 'DESIGNER' WHERE cancelled_by_role = 'PERSONAL_STYLIST';

    FOR object_name IN
        SELECT n.nspname AS schema_name, t.relname AS table_name, c.conname AS constraint_name
        FROM pg_constraint c
        JOIN pg_class t ON t.oid = c.conrelid
        JOIN pg_namespace n ON n.oid = t.relnamespace
        WHERE n.nspname = 'public'
          AND c.conname LIKE '%personal_stylist%'
    LOOP
        EXECUTE format('ALTER TABLE %I.%I RENAME CONSTRAINT %I TO %I',
            object_name.schema_name, object_name.table_name, object_name.constraint_name,
            replace(object_name.constraint_name, 'personal_stylist', 'designer'));
    END LOOP;

    FOR object_name IN
        SELECT n.nspname AS schema_name, c.relname AS object_name, c.relkind
        FROM pg_class c
        JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname = 'public'
          AND c.relkind IN ('i', 'S')
          AND c.relname LIKE '%personal_stylist%'
    LOOP
        IF object_name.relkind = 'i' THEN
            EXECUTE format('ALTER INDEX %I.%I RENAME TO %I',
                object_name.schema_name, object_name.object_name,
                replace(object_name.object_name, 'personal_stylist', 'designer'));
        ELSE
            EXECUTE format('ALTER SEQUENCE %I.%I RENAME TO %I',
                object_name.schema_name, object_name.object_name,
                replace(object_name.object_name, 'personal_stylist', 'designer'));
        END IF;
    END LOOP;

    FOR object_name IN
        SELECT * FROM (VALUES
            ('personal_stylist_profiles', 'designer_profiles'),
            ('personal_stylist_applications', 'designer_applications'),
            ('personal_stylist_application_reviews', 'designer_application_reviews'),
            ('personal_stylist_application_account_links', 'designer_application_account_links'),
            ('personal_stylist_store_locations', 'designer_store_locations'),
            ('personal_stylist_services', 'designer_services'),
            ('personal_stylist_portfolio_items', 'designer_portfolio_items'),
            ('personal_stylist_availability_settings', 'designer_availability_settings'),
            ('personal_stylist_weekly_availability', 'designer_weekly_availability'),
            ('personal_stylist_availability_exceptions', 'designer_availability_exceptions'),
            ('personal_stylist_payouts', 'designer_payouts')
        ) AS names(new_name, old_name)
    LOOP
        old_exists := to_regclass(format('public.%I', object_name.old_name)) IS NOT NULL;
        new_exists := to_regclass(format('public.%I', object_name.new_name)) IS NOT NULL;
        IF old_exists AND new_exists THEN
            RAISE EXCEPTION 'Both canonical table public.% and legacy table public.% exist',
                object_name.new_name, object_name.old_name;
        ELSIF new_exists THEN
            EXECUTE format('ALTER TABLE public.%I RENAME TO %I', object_name.new_name, object_name.old_name);
        END IF;
    END LOOP;
END $$;

DO $$
DECLARE
    column_name record;
    old_exists boolean;
    new_exists boolean;
BEGIN
    FOR column_name IN
        SELECT * FROM (VALUES
            ('app_users', 'personal_stylist_code', 'designer_code'),
            ('designer_services', 'personal_stylist_id', 'designer_id'),
            ('designer_portfolio_items', 'personal_stylist_id', 'designer_id'),
            ('designer_availability_settings', 'personal_stylist_id', 'designer_id'),
            ('designer_weekly_availability', 'personal_stylist_id', 'designer_id'),
            ('designer_availability_exceptions', 'personal_stylist_id', 'designer_id'),
            ('bookings', 'personal_stylist_id', 'designer_id'),
            ('bookings', 'personal_stylist_name', 'designer_name'),
            ('bookings', 'personal_stylist_code', 'designer_code'),
            ('bookings', 'personal_stylist_note', 'designer_note'),
            ('booking_reviews', 'personal_stylist_id', 'designer_id'),
            ('booking_reviews', 'personal_stylist_response', 'designer_response'),
            ('booking_refunds', 'personal_stylist_id', 'designer_id'),
            ('booking_refunds', 'personal_stylist_compensation', 'designer_compensation'),
            ('designer_payouts', 'personal_stylist_id', 'designer_id')
        ) AS names(table_name, new_name, old_name)
    LOOP
        IF to_regclass(format('public.%I', column_name.table_name)) IS NOT NULL THEN
            SELECT EXISTS (
                SELECT 1 FROM information_schema.columns cols
                WHERE cols.table_schema = 'public' AND cols.table_name = column_name.table_name
                  AND cols.column_name = column_name.old_name
            ) INTO old_exists;
            SELECT EXISTS (
                SELECT 1 FROM information_schema.columns cols
                WHERE cols.table_schema = 'public' AND cols.table_name = column_name.table_name
                  AND cols.column_name = column_name.new_name
            ) INTO new_exists;
            IF old_exists AND new_exists THEN
                RAISE EXCEPTION 'Both legacy and canonical columns exist on public.%: %, %',
                    column_name.table_name, column_name.old_name, column_name.new_name;
            ELSIF new_exists THEN
                EXECUTE format('ALTER TABLE public.%I RENAME COLUMN %I TO %I',
                    column_name.table_name, column_name.new_name, column_name.old_name);
            END IF;
        END IF;
    END LOOP;
END $$;

CREATE OR REPLACE FUNCTION fn_enforce_booking_slot_integrity()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.slot_reserved = TRUE AND NEW.status IN ('PENDING_APPROVAL', 'AWAITING_PAYMENT', 'ALTERNATIVE_PROPOSED', 'CONFIRMED') THEN
        PERFORM pg_advisory_xact_lock(hashtext(NEW.designer_id::text || ':' || NEW.scheduled_date::text));
        PERFORM pg_advisory_xact_lock(hashtext(NEW.customer_id::text || ':' || NEW.scheduled_date::text));

        IF EXISTS (
            SELECT 1 FROM bookings b
            WHERE b.id <> NEW.id
              AND b.designer_id = NEW.designer_id
              AND b.scheduled_date = NEW.scheduled_date
              AND b.slot_reserved = TRUE
              AND b.status IN ('PENDING_APPROVAL', 'AWAITING_PAYMENT', 'ALTERNATIVE_PROPOSED', 'CONFIRMED')
              AND NEW.start_time < b.end_time
              AND NEW.end_time > b.start_time
        ) THEN
            RAISE EXCEPTION 'BOOKING_DESIGNER_SLOT_CONFLICT' USING ERRCODE = '23P01';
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
    BEFORE INSERT OR UPDATE OF designer_id, customer_id, scheduled_date, start_time, end_time, status, slot_reserved
    ON bookings
    FOR EACH ROW
    EXECUTE FUNCTION fn_enforce_booking_slot_integrity();

COMMIT;
