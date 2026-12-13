ALTER TABLE public.substitutions
    ADD COLUMN academic_adjustment_id uuid REFERENCES public.academic_schedule_adjustments(id);

-- Match the latest completed proposal for an existing effective substitution.
WITH linked AS (
    SELECT DISTINCT ON (s.id) s.id AS substitution_id, a.id AS adjustment_id
    FROM public.substitutions s
    JOIN public.academic_schedule_adjustments a ON a.slot_id = s.original_slot_id AND a.on_date = s.on_date
        AND a.other_slot_id IS NULL AND a.substitute_staff_id = s.substitute_staff_id
        AND a.source_request_id IS NOT DISTINCT FROM s.request_id
    JOIN public.workflow_requests w ON w.id = a.id AND w.status = 'completed'
    WHERE s.status = 'confirmed' AND a.applied_details IS NOT NULL
    ORDER BY s.id, w.decided_at DESC NULLS LAST, a.id
)
UPDATE public.substitutions s SET academic_adjustment_id = linked.adjustment_id
FROM linked WHERE s.id = linked.substitution_id;

CREATE TABLE public.academic_substitution_revocations (
    id uuid PRIMARY KEY,
    school_id uuid NOT NULL REFERENCES public.schools(id),
    substitution_id uuid NOT NULL REFERENCES public.substitutions(id),
    adjustment_id uuid UNIQUE REFERENCES public.academic_schedule_adjustments(id),
    on_date date NOT NULL,
    actor_id uuid NOT NULL REFERENCES public.profiles(id),
    revoked_at timestamptz NOT NULL,
    reason text CHECK (length(reason) BETWEEN 1 AND 1000),
    details jsonb NOT NULL
);
CREATE INDEX academic_substitution_revocations_school_time_idx
    ON public.academic_substitution_revocations (school_id, revoked_at DESC);
ALTER TABLE public.academic_substitution_revocations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.academic_substitution_revocations FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT, INSERT ON public.academic_substitution_revocations TO service_role;
