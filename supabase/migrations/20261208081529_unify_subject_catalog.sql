-- Keep the existing subject IDs and their timetable and exam references.
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'subjects' AND column_name = 'code'
    ) THEN
        ALTER TABLE public.subjects RENAME COLUMN code TO subject_code;
    END IF;

    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'subjects' AND column_name = 'name'
    ) THEN
        ALTER TABLE public.subjects RENAME COLUMN name TO subject_name;
    END IF;
END $$;

ALTER TABLE public.subjects
    ADD COLUMN IF NOT EXISTS school_id uuid REFERENCES public.schools(id),
    ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true,
    ADD COLUMN IF NOT EXISTS order_index integer NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS is_evaluation_only boolean NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS category varchar(50) NOT NULL DEFAULT 'Chung',
    ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now(),
    ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

-- Shared catalog rows from the student portal have no assigned school.
ALTER TABLE public.subjects
    ALTER COLUMN school_id DROP NOT NULL,
    DROP CONSTRAINT IF EXISTS subjects_subject_code_key;

DROP INDEX IF EXISTS public.idx_subjects_subject_code;
CREATE UNIQUE INDEX idx_subjects_subject_code
    ON public.subjects (subject_code) WHERE school_id IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS subjects_school_id_code_key
    ON public.subjects (school_id, subject_code);
