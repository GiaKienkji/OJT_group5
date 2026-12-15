BEGIN;
SET LOCAL lock_timeout = '5s';
DO $tv1$
BEGIN
IF to_regclass('public.school_announcements') IS NULL THEN
CREATE TABLE IF NOT EXISTS public.school_announcements (
    id uuid PRIMARY KEY,
    school_id uuid NOT NULL,
    title text NOT NULL,
    content text NOT NULL,
    priority text NOT NULL DEFAULT 'normal',
    target_audience text NOT NULL DEFAULT 'all',
    target_audience_name_vi text NOT NULL DEFAULT 'Toàn trường',
    sender_id uuid NULL,
    sender_name text NOT NULL DEFAULT 'Ban Giám Hiệu',
    sender_role text NOT NULL DEFAULT 'Ban Giám Hiệu',
    total_target_count integer NOT NULL DEFAULT 0,
    status text NOT NULL DEFAULT 'published',
    created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.school_announcements ENABLE ROW LEVEL SECURITY;
END IF;
END $tv1$;
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS created_at timestamptz,
    ADD COLUMN IF NOT EXISTS tv1_category text NOT NULL DEFAULT 'general',
    ADD COLUMN IF NOT EXISTS tv1_progress integer CHECK (tv1_progress BETWEEN 0 AND 100);
ALTER TABLE public.workflow_requests ADD COLUMN IF NOT EXISTS tv1_priority text NOT NULL DEFAULT 'medium',
    ADD COLUMN IF NOT EXISTS tv1_payload text;
CREATE TABLE IF NOT EXISTS public.tv1_settings (
    school_id uuid NOT NULL REFERENCES public.schools(id),
    section text NOT NULL CHECK (section IN ('branding','catalog','communication','templates','education','backup')),
    entry_id uuid NOT NULL,
    data jsonb NOT NULL,
    updated_by uuid NOT NULL REFERENCES public.profiles(id),
    updated_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY(school_id,section,entry_id)
);
ALTER TABLE public.tv1_settings ENABLE ROW LEVEL SECURITY;
CREATE TABLE IF NOT EXISTS public.tv1_department_reviews (
    plan_id uuid PRIMARY KEY REFERENCES public.tv3_department_plans(id),
    reviewer uuid NOT NULL REFERENCES public.profiles(id),
    decision text NOT NULL CHECK(decision IN ('approved','rejected')),
    note text NOT NULL,
    reviewed_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.tv1_department_reviews ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS tv1_notification_delivery ON public.notifications ((payload->>'announcementId'),user_id,kind)
    WHERE kind IN ('announcement','announcement_reminder');
CREATE TABLE IF NOT EXISTS public.tv1_delegations (
    request_id uuid PRIMARY KEY REFERENCES public.workflow_requests(id) ON DELETE CASCADE,
    assigned_by uuid NOT NULL REFERENCES public.profiles(id),
    assigned_to uuid NOT NULL REFERENCES public.profiles(id),
    reason text NOT NULL,
    assigned_at timestamptz NOT NULL DEFAULT now(),
    revoked_at timestamptz,
    CHECK (assigned_by <> assigned_to)
);
ALTER TABLE public.tv1_delegations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.tv1_delegations, public.tv1_department_reviews, public.tv1_settings FROM PUBLIC;
COMMIT;
