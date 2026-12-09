BEGIN;

ALTER TABLE public.substitutions
    ADD COLUMN tv3_acknowledged_at timestamptz;

CREATE FUNCTION public.tv3_reset_substitution_acknowledgement()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    IF NEW.substitute_staff_id IS DISTINCT FROM OLD.substitute_staff_id
        OR NEW.original_slot_id IS DISTINCT FROM OLD.original_slot_id
        OR NEW.on_date IS DISTINCT FROM OLD.on_date
        OR NEW.status IN ('proposed', 'cancelled') THEN
        NEW.tv3_acknowledged_at := NULL;
    END IF;
    RETURN NEW;
END;
$$;

CREATE TRIGGER tv3_reset_substitution_acknowledgement
BEFORE UPDATE ON public.substitutions
FOR EACH ROW EXECUTE FUNCTION public.tv3_reset_substitution_acknowledgement();

COMMIT;
