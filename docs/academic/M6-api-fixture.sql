-- Shared catalog dependency for the TV3 department plans migration.
CREATE TABLE public.departments (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id uuid NOT NULL REFERENCES public.schools(id),
    code text NOT NULL,
    name text NOT NULL,
    head_teacher_id uuid REFERENCES public.staff(id),
    UNIQUE (school_id, code)
);
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.substitutions (
    id uuid PRIMARY KEY,
    original_slot_id uuid NOT NULL REFERENCES public.timetable_slots(id),
    on_date date NOT NULL,
    substitute_staff_id uuid NOT NULL REFERENCES public.staff(id),
    confirmed_by uuid REFERENCES public.profiles(id),
    status text NOT NULL,
    UNIQUE (original_slot_id, on_date)
);
CREATE TABLE public.exam_schedules (
    id uuid PRIMARY KEY,
    class_id uuid NOT NULL REFERENCES public.classes(id),
    subject_id uuid NOT NULL REFERENCES public.subjects(id),
    semester_id uuid NOT NULL REFERENCES public.semesters(id),
    starts_at timestamptz NOT NULL,
    ends_at timestamptz NOT NULL CHECK (ends_at > starts_at),
    room_id uuid REFERENCES public.rooms(id),
    status text NOT NULL
);
CREATE TABLE public.attendance_sessions (
    id uuid PRIMARY KEY,
    teaching_assignment_id uuid NOT NULL REFERENCES public.teaching_assignments(id),
    slot_id uuid REFERENCES public.timetable_slots(id),
    session_date date NOT NULL,
    status text NOT NULL
);
CREATE TABLE public.workflow_requests (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id uuid NOT NULL REFERENCES public.schools(id),
    requester_id uuid REFERENCES public.profiles(id),
    subject text,
    description text,
    created_at timestamptz DEFAULT now(),
    submitted_at timestamptz,
    decided_at timestamptz,
    staff_id uuid REFERENCES public.staff(id),
    request_type text NOT NULL,
    status text NOT NULL,
    starts_on date,
    ends_on date
);
CREATE TABLE public.schedule_change_requests (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id uuid NOT NULL REFERENCES public.schools(id),
    slot_id uuid REFERENCES public.timetable_slots(id),
    proposed_date date,
    request_type text NOT NULL,
    reason text NOT NULL,
    status text NOT NULL
);
ALTER TABLE public.substitutions ADD COLUMN request_id uuid REFERENCES public.schedule_change_requests(id);
CREATE TABLE public.approval_steps (
    request_id uuid NOT NULL REFERENCES public.workflow_requests(id),
    step_no integer NOT NULL,
    assigned_role_code text,
    status text NOT NULL,
    acted_by uuid,
    acted_at timestamptz,
    comment text,
    PRIMARY KEY (request_id, step_no)
);
CREATE TABLE public.workflow_events (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    request_id uuid NOT NULL REFERENCES public.workflow_requests(id),
    actor_id uuid,
    event_type text,
    old_status text,
    new_status text,
    note text
);
CREATE TABLE public.assessments (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    teaching_assignment_id uuid NOT NULL REFERENCES public.teaching_assignments(id),
    name text NOT NULL,
    assessed_on date
);
CREATE TABLE public.grades (
    assessment_id uuid NOT NULL REFERENCES public.assessments(id),
    student_id uuid NOT NULL REFERENCES public.students(id),
    score numeric,
    PRIMARY KEY (assessment_id, student_id)
);
CREATE TABLE public.guardians (
    id uuid PRIMARY KEY,
    school_id uuid NOT NULL REFERENCES public.schools(id),
    user_id uuid REFERENCES public.profiles(id)
);
CREATE TABLE public.student_guardians (
    student_id uuid NOT NULL REFERENCES public.students(id),
    guardian_id uuid NOT NULL REFERENCES public.guardians(id),
    can_view_academics boolean NOT NULL,
    verified_at timestamptz,
    PRIMARY KEY (student_id, guardian_id)
);
