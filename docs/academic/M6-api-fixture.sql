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
ALTER TABLE public.staff ADD COLUMN department_id uuid REFERENCES public.departments(id);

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
    requester_id uuid REFERENCES public.profiles(id),
    slot_id uuid REFERENCES public.timetable_slots(id),
    proposed_date date,
    request_type text NOT NULL,
    reason text NOT NULL,
    status text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.substitutions ADD COLUMN request_id uuid REFERENCES public.schedule_change_requests(id);
CREATE TABLE public.approval_steps (
    id uuid NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    request_id uuid NOT NULL REFERENCES public.workflow_requests(id),
    step_no integer NOT NULL,
    assigned_role_code text,
    assigned_user_id uuid REFERENCES public.profiles(id),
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
    note text,
    created_at timestamptz NOT NULL DEFAULT now()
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
    relationship text NOT NULL DEFAULT 'parent',
    is_primary boolean NOT NULL DEFAULT false,
    verified_at timestamptz,
    PRIMARY KEY (student_id, guardian_id)
);

-- Fixture tables required by the teacher and homeroom dashboards.
ALTER TABLE public.guardians ADD COLUMN full_name text NOT NULL DEFAULT '';
ALTER TABLE public.assessments
    ADD COLUMN kind text NOT NULL DEFAULT 'regular',
    ADD COLUMN status text NOT NULL DEFAULT 'open',
    ADD COLUMN max_score numeric NOT NULL DEFAULT 10,
    ADD COLUMN weight numeric NOT NULL DEFAULT 1;
ALTER TABLE public.grades
    ADD COLUMN feedback text,
    ADD COLUMN entered_by uuid REFERENCES public.profiles(id),
    ADD COLUMN updated_at timestamptz NOT NULL DEFAULT now();
ALTER TABLE public.attendance_sessions
    ALTER COLUMN id SET DEFAULT gen_random_uuid(),
    ADD COLUMN taken_by uuid REFERENCES public.profiles(id),
    ADD COLUMN finalized_at timestamptz,
    ADD UNIQUE (teaching_assignment_id, session_date, slot_id);
CREATE TABLE public.attendance_records (
    session_id uuid NOT NULL REFERENCES public.attendance_sessions(id),
    student_id uuid NOT NULL REFERENCES public.students(id),
    status text NOT NULL,
    note text,
    updated_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (session_id, student_id)
);
CREATE TABLE public.notifications (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES public.profiles(id),
    title text NOT NULL,
    message text NOT NULL,
    kind text NOT NULL DEFAULT 'info',
    payload jsonb NOT NULL DEFAULT '{}',
    read_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.tasks (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id uuid NOT NULL REFERENCES public.schools(id),
    department_id uuid REFERENCES public.departments(id),
    created_by uuid REFERENCES public.profiles(id),
    assigned_to uuid REFERENCES public.profiles(id),
    title text NOT NULL,
    description text,
    priority text NOT NULL DEFAULT 'medium',
    status text NOT NULL DEFAULT 'todo',
    due_at timestamptz,
    completed_at timestamptz
);
CREATE TABLE public.task_comments (
    id uuid PRIMARY KEY,
    task_id uuid NOT NULL REFERENCES public.tasks(id),
    author_id uuid NOT NULL REFERENCES public.profiles(id),
    body text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.meetings (
    id uuid PRIMARY KEY,
    school_id uuid NOT NULL REFERENCES public.schools(id),
    class_id uuid REFERENCES public.classes(id),
    department_id uuid REFERENCES public.departments(id),
    title text NOT NULL,
    starts_at timestamptz NOT NULL,
    ends_at timestamptz NOT NULL,
    organizer_id uuid REFERENCES public.profiles(id),
    location text
);
CREATE TABLE public.meeting_rsvps (
    meeting_id uuid NOT NULL REFERENCES public.meetings(id),
    user_id uuid NOT NULL REFERENCES public.profiles(id),
    response text NOT NULL DEFAULT 'pending',
    responded_at timestamptz,
    PRIMARY KEY (meeting_id, user_id)
);
CREATE TABLE public.conversations (
    id uuid PRIMARY KEY,
    school_id uuid NOT NULL REFERENCES public.schools(id),
    student_id uuid NOT NULL REFERENCES public.students(id)
);
CREATE TABLE public.conversation_members (
    conversation_id uuid NOT NULL REFERENCES public.conversations(id),
    user_id uuid NOT NULL REFERENCES public.profiles(id),
    PRIMARY KEY (conversation_id, user_id)
);
CREATE TABLE public.messages (
    id uuid PRIMARY KEY,
    conversation_id uuid NOT NULL REFERENCES public.conversations(id),
    sender_id uuid NOT NULL REFERENCES public.profiles(id),
    body text NOT NULL,
    sent_at timestamptz NOT NULL DEFAULT now(),
    deleted_at timestamptz
);
CREATE TABLE public.student_notes (
    id uuid PRIMARY KEY,
    student_id uuid NOT NULL REFERENCES public.students(id),
    author_id uuid NOT NULL REFERENCES public.profiles(id),
    kind text NOT NULL,
    body text NOT NULL,
    visibility text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.workflow_requests
    ADD COLUMN student_id uuid REFERENCES public.students(id),
    ADD COLUMN updated_at timestamptz DEFAULT now();
CREATE TABLE public.assets (
    id uuid PRIMARY KEY,
    school_id uuid NOT NULL REFERENCES public.schools(id),
    code text NOT NULL,
    name text NOT NULL,
    status text NOT NULL DEFAULT 'working',
    UNIQUE (school_id, code)
);
CREATE TABLE public.asset_loans (
    id uuid PRIMARY KEY,
    asset_id uuid NOT NULL REFERENCES public.assets(id),
    borrower_user_id uuid NOT NULL REFERENCES public.profiles(id),
    requested_at timestamptz NOT NULL DEFAULT now(),
    due_at timestamptz,
    notes text,
    status text NOT NULL DEFAULT 'requested'
);
CREATE TABLE public.asset_incidents (
    id uuid PRIMARY KEY,
    asset_id uuid NOT NULL REFERENCES public.assets(id),
    reported_by uuid NOT NULL REFERENCES public.profiles(id),
    priority text NOT NULL DEFAULT 'medium',
    description text NOT NULL,
    reported_at timestamptz NOT NULL DEFAULT now(),
    status text NOT NULL DEFAULT 'open'
);
