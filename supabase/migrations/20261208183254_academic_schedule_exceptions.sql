CREATE TABLE public.academic_schedule_exceptions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id uuid NOT NULL REFERENCES public.schools(id),
    room_id uuid REFERENCES public.rooms(id),
    on_date date NOT NULL,
    starts_at time,
    ends_at time,
    reason text NOT NULL CHECK (length(trim(reason)) BETWEEN 1 AND 500),
    CHECK ((room_id IS NULL AND starts_at IS NULL AND ends_at IS NULL)
        OR (room_id IS NOT NULL AND starts_at IS NOT NULL AND ends_at IS NOT NULL AND starts_at < ends_at))
);
CREATE INDEX academic_schedule_exceptions_school_date_idx
    ON public.academic_schedule_exceptions (school_id, on_date);
CREATE UNIQUE INDEX academic_schedule_exceptions_holiday_idx
    ON public.academic_schedule_exceptions (school_id, on_date) WHERE room_id IS NULL;

ALTER TABLE public.academic_schedule_exceptions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.academic_schedule_exceptions FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.academic_schedule_exceptions TO service_role;

CREATE TABLE public.academic_exam_invigilators (
    exam_id uuid NOT NULL REFERENCES public.exam_schedules(id) ON DELETE CASCADE,
    staff_id uuid NOT NULL REFERENCES public.staff(id),
    PRIMARY KEY (exam_id, staff_id)
);
CREATE INDEX academic_exam_invigilators_staff_idx ON public.academic_exam_invigilators (staff_id, exam_id);
ALTER TABLE public.academic_exam_invigilators ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.academic_exam_invigilators FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.academic_exam_invigilators TO service_role;
