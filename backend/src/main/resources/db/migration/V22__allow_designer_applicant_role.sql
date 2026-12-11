ALTER TABLE app_user_roles
    DROP CONSTRAINT IF EXISTS ck_app_user_roles_value;

ALTER TABLE app_user_roles
    DROP CONSTRAINT IF EXISTS app_user_roles_role_check;

ALTER TABLE app_user_roles
    ADD CONSTRAINT ck_app_user_roles_value
    CHECK (role IN ('CUSTOMER', 'DESIGNER_APPLICANT', 'DESIGNER', 'ADMIN'));
