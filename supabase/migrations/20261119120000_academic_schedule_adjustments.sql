CREATE TABLE public.academic_schedule_adjustments (
    id uuid PRIMARY KEY REFERENCES public.workflow_requests(id),
    source_request_id uuid REFERENCES public.schedule_change_requests(id),
    leave_request_id uuid REFERENCES public.workflow_requests(id),
    slot_id uuid NOT NULL REFERENCES public.timetable_slots(id),
    on_date date NOT NULL,
    other_slot_id uuid REFERENCES public.timetable_slots(id),
    substitute_staff_id uuid REFERENCES public.staff(id),
    applied_details jsonb,
    CHECK (num_nonnulls(source_request_id, leave_request_id) <= 1),
    CHECK (num_nonnulls(other_slot_id, substitute_staff_id) = 1 AND other_slot_id IS DISTINCT FROM slot_id)
);

CREATE TABLE public.academic_slot_moves (
    slot_id uuid REFERENCES public.timetable_slots(id),
    on_date date NOT NULL,
    target_slot_id uuid NOT NULL REFERENCES public.timetable_slots(id),
    adjustment_id uuid NOT NULL REFERENCES public.academic_schedule_adjustments(id),
    PRIMARY KEY (slot_id, on_date),
    CHECK (slot_id <> target_slot_id)
);

ALTER TABLE public.academic_schedule_adjustments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academic_slot_moves ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.academic_schedule_adjustments, public.academic_slot_moves FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.academic_schedule_adjustments, public.academic_slot_moves TO service_role;
