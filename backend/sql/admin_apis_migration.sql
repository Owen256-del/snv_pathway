ALTER TABLE alumni
ADD COLUMN IF NOT EXISTS user_id INT REFERENCES users(id) ON DELETE SET NULL;

CREATE UNIQUE INDEX IF NOT EXISTS alumni_user_id_unique_idx
ON alumni(user_id);

ALTER TABLE mentorship_requests
ADD COLUMN IF NOT EXISTS response_message TEXT;

ALTER TABLE alumni
ADD COLUMN IF NOT EXISTS mentorship_available BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE alumni
ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ;

DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = current_schema()
          AND table_name = 'alumni'
          AND column_name = 'currentrole'
    ) AND NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = current_schema()
          AND table_name = 'alumni'
          AND column_name = 'current_role'
    ) THEN
        EXECUTE 'ALTER TABLE alumni RENAME COLUMN currentrole TO "current_role"';
    END IF;
END;
$$;
