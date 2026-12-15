CREATE TABLE public.profiles (id uuid PRIMARY KEY);
CREATE TABLE public.schools (id uuid PRIMARY KEY, name text, timezone text, status text);
CREATE TABLE public.school_memberships (user_id uuid, school_id uuid, role_code text, status text, valid_from date, valid_to date);
CREATE TABLE public.departments (id uuid PRIMARY KEY, school_id uuid, head_teacher_id uuid, name text NOT NULL);
CREATE TABLE public.staff (id uuid PRIMARY KEY, school_id uuid, user_id uuid, full_name text, kind text, employment_status text, department_id uuid, started_on date, ended_on date);
CREATE TABLE public.academic_years (id uuid PRIMARY KEY, school_id uuid, status text, name text NOT NULL);
CREATE TABLE public.semesters (id uuid PRIMARY KEY, academic_year_id uuid, start_date date, end_date date, name text NOT NULL, ordinal integer NOT NULL);
CREATE TABLE public.classes (id uuid PRIMARY KEY, school_id uuid, academic_year_id uuid, name text, homeroom_staff_id uuid);
CREATE TABLE public.academic_homeroom_assignments (class_id uuid, staff_id uuid, starts_on date, ends_before date);
CREATE TABLE public.students (
    id uuid PRIMARY KEY, school_id uuid, full_name text, student_code text NOT NULL,
    status text NOT NULL DEFAULT 'enrolled', user_id uuid
);
CREATE TABLE public.class_enrollments (class_id uuid, student_id uuid, status text, enrolled_on date, left_on date);
CREATE TABLE public.subjects (id uuid PRIMARY KEY, subject_name text);
CREATE TABLE public.exam_schedules (
    id uuid PRIMARY KEY, class_id uuid NOT NULL, subject_id uuid NOT NULL, semester_id uuid NOT NULL,
    starts_at timestamptz NOT NULL, ends_at timestamptz NOT NULL, room_id uuid, status text NOT NULL
);
CREATE TABLE public.teaching_assignments (id uuid PRIMARY KEY, class_id uuid, subject_id uuid, semester_id uuid, staff_id uuid, status text, weekly_periods integer);
CREATE TABLE public.assessments (id uuid PRIMARY KEY, teaching_assignment_id uuid, name text, kind text, assessed_on date, max_score numeric(5,2), weight numeric(6,2), status text DEFAULT 'open');
CREATE TABLE public.grades (assessment_id uuid, student_id uuid, score numeric(5,2), feedback text, entered_by uuid, updated_at timestamptz DEFAULT now(), UNIQUE (assessment_id, student_id));
CREATE TABLE public.period_definitions (id uuid PRIMARY KEY, period_no smallint, shift text, school_id uuid, starts_at time);
CREATE TABLE public.timetable_versions (id uuid PRIMARY KEY, semester_id uuid, status text);
CREATE TABLE public.timetable_slots (id uuid PRIMARY KEY, period_id uuid, room_id uuid, version_id uuid, teaching_assignment_id uuid, weekday smallint);
CREATE TABLE public.attendance_sessions (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), teaching_assignment_id uuid, session_date date, slot_id uuid, taken_by uuid, status text DEFAULT 'draft', finalized_at timestamptz, UNIQUE(teaching_assignment_id, session_date, slot_id));
CREATE TABLE public.attendance_records (session_id uuid REFERENCES public.attendance_sessions, student_id uuid, status text, note text, updated_at timestamptz DEFAULT now(), UNIQUE(session_id, student_id));
CREATE TABLE public.substitutions (id uuid PRIMARY KEY, original_slot_id uuid, on_date date, substitute_staff_id uuid, confirmed_by uuid, status text, UNIQUE(original_slot_id, on_date));
CREATE TABLE public.schedule_change_requests (
    id uuid PRIMARY KEY, school_id uuid NOT NULL REFERENCES public.schools(id),
    requester_id uuid NOT NULL REFERENCES public.profiles(id), slot_id uuid NOT NULL REFERENCES public.timetable_slots(id),
    proposed_date date NOT NULL, request_type text NOT NULL, reason text NOT NULL, status text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.guardians (id uuid PRIMARY KEY, school_id uuid, user_id uuid, full_name text);
CREATE TABLE public.student_guardians (
    student_id uuid, guardian_id uuid, verified_at timestamptz, can_view_academics boolean NOT NULL DEFAULT true
);
CREATE TABLE public.student_notes (
    id uuid PRIMARY KEY, student_id uuid NOT NULL REFERENCES public.students(id),
    author_id uuid NOT NULL REFERENCES public.profiles(id), kind text NOT NULL,
    body text NOT NULL, visibility text NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.conversations (id uuid PRIMARY KEY, school_id uuid, student_id uuid);
CREATE TABLE public.conversation_members (conversation_id uuid REFERENCES public.conversations, user_id uuid, PRIMARY KEY(conversation_id, user_id));
CREATE TABLE public.messages (id uuid PRIMARY KEY, conversation_id uuid REFERENCES public.conversations, sender_id uuid, body text, sent_at timestamptz DEFAULT now(), deleted_at timestamptz);
CREATE TABLE public.workflow_requests (id uuid PRIMARY KEY, school_id uuid, requester_id uuid, request_type text, subject text, description text, staff_id uuid, student_id uuid, status text, submitted_at timestamptz, starts_on date, ends_on date, updated_at timestamptz, decided_at timestamptz);
CREATE TABLE public.workflow_events (
    created_at timestamptz NOT NULL DEFAULT now(),
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(), request_id uuid REFERENCES public.workflow_requests,
    actor_id uuid, event_type text, old_status text, new_status text, note text
);
CREATE TABLE public.approval_steps (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(), request_id uuid REFERENCES public.workflow_requests,
    step_no integer, assigned_role_code text, assigned_user_id uuid, status text, acted_by uuid,
    acted_at timestamptz, comment text, UNIQUE (request_id, step_no)
);
CREATE TABLE public.parent_leave_workflow (
    request_id uuid PRIMARY KEY REFERENCES public.workflow_requests(id),
    class_id uuid NOT NULL REFERENCES public.classes(id),
    attachment_name text
);
CREATE TABLE public.meetings (id uuid PRIMARY KEY, school_id uuid, class_id uuid, department_id uuid, title text, starts_at timestamptz, ends_at timestamptz, organizer_id uuid, location text);
CREATE TABLE public.meeting_rsvps (meeting_id uuid REFERENCES public.meetings, user_id uuid, response text DEFAULT 'pending', responded_at timestamptz, PRIMARY KEY (meeting_id, user_id));
CREATE TABLE public.notifications (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid, title text, message text,
    kind text, payload jsonb, read_at timestamptz, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.tasks (
    id uuid PRIMARY KEY, school_id uuid NOT NULL, department_id uuid, created_by uuid, assigned_to uuid,
    title text NOT NULL, description text, priority text NOT NULL, status text NOT NULL,
    due_at timestamptz, completed_at timestamptz
);
CREATE TABLE public.task_comments (
    id uuid PRIMARY KEY, task_id uuid NOT NULL REFERENCES public.tasks(id), author_id uuid NOT NULL,
    body text NOT NULL, created_at timestamptz NOT NULL
);
CREATE TABLE public.assets (id uuid PRIMARY KEY, school_id uuid NOT NULL, name text NOT NULL, status text NOT NULL);
CREATE TABLE public.asset_loans (
    id uuid PRIMARY KEY, asset_id uuid NOT NULL REFERENCES public.assets,
    borrower_user_id uuid NOT NULL, due_at timestamptz NOT NULL, notes text,
    status text NOT NULL, requested_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.asset_incidents (
    id uuid PRIMARY KEY,
    asset_id uuid NOT NULL REFERENCES public.assets,
    reported_by uuid NOT NULL,
    priority text NOT NULL,
    description text NOT NULL,
    status text NOT NULL,
    reported_at timestamptz NOT NULL DEFAULT now()
);
