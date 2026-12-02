BEGIN;
CREATE TABLE public.tv3_department_plans (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    department_id uuid NOT NULL REFERENCES public.departments(id),
    created_by uuid NOT NULL REFERENCES public.profiles(id),
    title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 150),
    description text CHECK (char_length(description) <= 2000),
    starts_on date NOT NULL,
    ends_on date NOT NULL CHECK (ends_on >= starts_on),
    status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'completed', 'cancelled')),
    updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX tv3_department_plans_department ON public.tv3_department_plans (department_id, starts_on);
ALTER TABLE public.tv3_department_plans ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.tv3_department_plans FROM PUBLIC;
DO $$
DECLARE
    role_name text;
BEGIN
    FOR role_name IN SELECT rolname FROM pg_roles WHERE rolname IN ('anon', 'authenticated')
    LOOP
        EXECUTE format('REVOKE ALL ON public.tv3_department_plans FROM %I', role_name);
    END LOOP;
END;
$$;
COMMIT;
