-- Read-only check against the baseline plus migrations in the TV2 PostgreSQL fixture.
BEGIN TRANSACTION READ ONLY;

DO $$
DECLARE
    missing text;
BEGIN
    SELECT string_agg(format('%s → %s', expected.child, expected.parent), ', ')
      INTO missing
      FROM (VALUES
          ('class_enrollments', 'classes'), ('class_enrollments', 'students'),
          ('teaching_assignments', 'subjects'), ('teaching_assignments', 'staff'),
          ('academic_class_subjects', 'subjects'), ('academic_homeroom_assignments', 'staff'),
          ('timetable_slots', 'teaching_assignments'), ('timetable_slots', 'rooms'),
          ('academic_schedule_adjustments', 'workflow_requests'), ('academic_schedule_adjustments', 'schedule_change_requests'),
          ('academic_slot_moves', 'academic_schedule_adjustments'), ('academic_schedule_exceptions', 'rooms'),
          ('academic_exam_invigilators', 'exam_schedules'), ('academic_exam_invigilators', 'staff'),
          ('student_guardians', 'guardians'), ('notifications', 'profiles')
      ) AS expected(child, parent)
     WHERE NOT EXISTS (
         SELECT 1 FROM pg_constraint fk
         WHERE fk.contype = 'f' AND fk.convalidated
           AND fk.conrelid = to_regclass('public.' || expected.child)
           AND fk.confrelid = to_regclass('public.' || expected.parent)
     );
    IF missing IS NOT NULL THEN
        RAISE EXCEPTION 'Missing validated TV2 foreign keys: %', missing;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = 'public.academic_exam_invigilators'::regclass
          AND confrelid = 'public.exam_schedules'::regclass AND confdeltype = 'c'
    ) OR NOT EXISTS (
        SELECT 1 FROM pg_index
        WHERE indexrelid = to_regclass('public.academic_schedule_exceptions_holiday_idx')
          AND indisunique AND indisvalid AND pg_get_expr(indpred, indrelid) = '(room_id IS NULL)'
    ) THEN
        RAISE EXCEPTION 'TV2 exam cascade or per-school holiday uniqueness differs from the data contract';
    END IF;
END $$;

SELECT c.relname AS table_name, con.conname, pg_get_constraintdef(con.oid) AS definition
FROM pg_constraint con JOIN pg_class c ON c.oid = con.conrelid
WHERE con.conrelid = ANY(ARRAY[
    'public.classes'::regclass, 'public.grade_levels'::regclass, 'public.students'::regclass,
    'public.subjects'::regclass, 'public.class_enrollments'::regclass, 'public.teaching_assignments'::regclass,
    'public.academic_class_subjects'::regclass, 'public.academic_homeroom_assignments'::regclass,
    'public.timetable_versions'::regclass, 'public.timetable_slots'::regclass, 'public.exam_schedules'::regclass,
    'public.academic_schedule_adjustments'::regclass, 'public.academic_slot_moves'::regclass,
    'public.academic_schedule_exceptions'::regclass, 'public.academic_exam_invigilators'::regclass,
    'public.substitutions'::regclass, 'public.notifications'::regclass
])
ORDER BY c.relname, con.conname;

ROLLBACK;
