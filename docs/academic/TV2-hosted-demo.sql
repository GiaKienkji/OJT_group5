\set ON_ERROR_STOP on
\getenv demo_password SOMS_ACADEMIC_DEMO_PASSWORD
\if :{?demo_password}
\else
\echo 'Set SOMS_ACADEMIC_DEMO_PASSWORD before running'
\quit 3
\endif

BEGIN;
SET LOCAL search_path = public, extensions;
SET LOCAL timezone = 'Asia/Ho_Chi_Minh';
CREATE FUNCTION pg_temp.tv2_id(key text) RETURNS uuid LANGUAGE sql IMMUTABLE
    AS $$ SELECT md5('soms-tv2-completion-v1:' || key)::uuid $$;

DO $$
BEGIN
    IF current_database() <> 'postgres' OR to_regclass('public.academic_schedule_adjustments') IS NULL
       OR EXISTS (SELECT 1 FROM public.schools WHERE id IN (pg_temp.tv2_id('school'), pg_temp.tv2_id('other'))
                  AND code NOT IN ('TV2-DEMO-WORKFLOW', 'TV2-DEMO-OTHER')) THEN
        RAISE EXCEPTION 'Apply the migration and check the TV2 demo target';
    END IF;
END $$;

INSERT INTO public.schools (id, code, name)
VALUES (pg_temp.tv2_id('school'), 'TV2-DEMO-WORKFLOW', 'Trường demo Giáo vụ'),
       (pg_temp.tv2_id('other'), 'TV2-DEMO-OTHER', 'Trường demo đối chiếu')
ON CONFLICT (id) DO NOTHING;

CREATE TEMP TABLE tv2_accounts (key text, full_name text, role_code text, school_key text) ON COMMIT DROP;
INSERT INTO tv2_accounts VALUES
    ('giaovu', 'Giáo vụ Demo', 'academic_affairs', 'school'),
    ('bgh', 'Ban giám hiệu Demo', 'school_management', 'school'),
    ('gv1', 'Giáo viên Một Demo', 'teacher', 'school'),
    ('gv2', 'Giáo viên Hai Demo', 'teacher', 'school'),
    ('gv3', 'Giáo viên Thay Demo', 'teacher', 'school'),
    ('hs', 'Học sinh Demo', 'student', 'school'),
    ('ph', 'Phụ huynh Demo', 'parent', 'school'),
    ('ngoai', 'Học sinh Đối chiếu', 'student', 'other');
INSERT INTO auth.users (id, email, encrypted_password, aud, role, email_confirmed_at, created_at, updated_at,
                        raw_app_meta_data, raw_user_meta_data)
SELECT pg_temp.tv2_id(key), key || '@tv2-workflow.invalid', crypt(:'demo_password', gen_salt('bf')),
       'authenticated', 'authenticated', now(), now(), now(),
       '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('full_name', full_name)
FROM tv2_accounts
ON CONFLICT (id) DO UPDATE SET encrypted_password = EXCLUDED.encrypted_password, updated_at = now()
WHERE auth.users.email = EXCLUDED.email;
INSERT INTO public.profiles (id, full_name)
SELECT pg_temp.tv2_id(key), full_name FROM tv2_accounts
ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name
WHERE profiles.id IN (SELECT id FROM auth.users WHERE email LIKE '%@tv2-workflow.invalid');
INSERT INTO public.school_memberships (school_id, user_id, role_code)
SELECT pg_temp.tv2_id(school_key), pg_temp.tv2_id(key), role_code FROM tv2_accounts
ON CONFLICT (school_id, user_id, role_code) DO NOTHING;

INSERT INTO public.academic_years (id, school_id, name, start_date, end_date, status)
VALUES (pg_temp.tv2_id('year'), pg_temp.tv2_id('school'), 'Năm học Demo', CURRENT_DATE - 30, CURRENT_DATE + 300, 'active')
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.semesters (id, academic_year_id, name, ordinal, start_date, end_date, status)
SELECT pg_temp.tv2_id('semester'), id, 'Học kỳ Demo', 1, start_date, end_date, 'active'
FROM public.academic_years WHERE id = pg_temp.tv2_id('year')
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.grade_levels (id, school_id, grade_number)
VALUES (pg_temp.tv2_id('grade6'), pg_temp.tv2_id('school'), 6)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.classes (id, school_id, academic_year_id, grade_level_id, code, name, capacity)
SELECT pg_temp.tv2_id('class' || n), pg_temp.tv2_id('school'), pg_temp.tv2_id('year'), pg_temp.tv2_id('grade6'),
       '6D' || n, 'Lớp Demo ' || n, 25 FROM generate_series(1, 2) n
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.students (id, school_id, user_id, student_code, full_name, admitted_on)
SELECT pg_temp.tv2_id('student' || n), pg_temp.tv2_id('school'), CASE WHEN n = 1 THEN pg_temp.tv2_id('hs') END,
       'TV2HS' || n, 'Học sinh Mẫu ' || n, CURRENT_DATE - 14 FROM generate_series(1, 4) n
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.students (id, school_id, user_id, student_code, full_name, admitted_on)
SELECT pg_temp.tv2_id('other-student'), pg_temp.tv2_id('other'), pg_temp.tv2_id('ngoai'), 'OUT01', 'Học sinh Đối chiếu', CURRENT_DATE - 14
WHERE NOT EXISTS (SELECT 1 FROM public.students WHERE user_id = pg_temp.tv2_id('ngoai'))
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.class_enrollments (id, class_id, student_id, enrolled_on)
SELECT pg_temp.tv2_id('enrollment' || n), pg_temp.tv2_id('class' || CASE WHEN n < 3 THEN 1 ELSE 2 END),
       pg_temp.tv2_id('student' || n), CURRENT_DATE - 14 FROM generate_series(1, 4) n
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.guardians (id, school_id, user_id, full_name)
VALUES (pg_temp.tv2_id('guardian'), pg_temp.tv2_id('school'), pg_temp.tv2_id('ph'), 'Phụ huynh Demo')
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.student_guardians (student_id, guardian_id, relationship, can_view_academics, verified_at)
VALUES (pg_temp.tv2_id('student1'), pg_temp.tv2_id('guardian'), 'guardian', true, now())
ON CONFLICT (student_id, guardian_id) DO NOTHING;
INSERT INTO public.staff (id, school_id, user_id, employee_code, full_name, kind)
SELECT pg_temp.tv2_id('staff-' || key), pg_temp.tv2_id('school'), pg_temp.tv2_id(key), upper(key), full_name, 'teacher'
FROM tv2_accounts WHERE role_code = 'teacher'
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.subjects (id, school_id, subject_code, subject_name)
VALUES (pg_temp.tv2_id('math'), pg_temp.tv2_id('school'), 'TV2-TOAN', 'Toán Demo'),
       (pg_temp.tv2_id('literature'), pg_temp.tv2_id('school'), 'TV2-VAN', 'Văn Demo')
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.rooms (id, school_id, code, capacity)
VALUES (pg_temp.tv2_id('room1'), pg_temp.tv2_id('school'), 'D101', 30),
       (pg_temp.tv2_id('room2'), pg_temp.tv2_id('school'), 'D102', 30)
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.period_definitions (id, school_id, period_no, starts_at, ends_at)
VALUES (pg_temp.tv2_id('period1'), pg_temp.tv2_id('school'), 1, '07:00', '07:45'),
       (pg_temp.tv2_id('period2'), pg_temp.tv2_id('school'), 2, '08:00', '08:45')
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.teaching_assignments (id, class_id, subject_id, staff_id, semester_id, weekly_periods, status)
VALUES (pg_temp.tv2_id('assignment1'), pg_temp.tv2_id('class1'), pg_temp.tv2_id('math'), pg_temp.tv2_id('staff-gv1'), pg_temp.tv2_id('semester'), 1, 'active'),
       (pg_temp.tv2_id('assignment2'), pg_temp.tv2_id('class2'), pg_temp.tv2_id('literature'), pg_temp.tv2_id('staff-gv2'), pg_temp.tv2_id('semester'), 1, 'active')
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.academic_class_subjects (class_id, subject_id, semester_id, weekly_periods)
VALUES (pg_temp.tv2_id('class1'), pg_temp.tv2_id('math'), pg_temp.tv2_id('semester'), 1),
       (pg_temp.tv2_id('class2'), pg_temp.tv2_id('literature'), pg_temp.tv2_id('semester'), 1)
ON CONFLICT DO NOTHING;

CREATE TEMP TABLE tv2_dates ON COMMIT DROP AS
SELECT cast(min(d) AS date) AS swap_date FROM generate_series(CURRENT_DATE + 1, CURRENT_DATE + 7, interval '1 day') d
WHERE extract(isodow FROM d) = 1;
INSERT INTO public.timetable_versions (id, semester_id, version_no, status, created_by)
VALUES (pg_temp.tv2_id('version'), pg_temp.tv2_id('semester'), 1, 'draft', pg_temp.tv2_id('giaovu'))
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.timetable_slots (id, version_id, teaching_assignment_id, room_id, weekday, period_id)
SELECT pg_temp.tv2_id('slot' || n), v.id, pg_temp.tv2_id('assignment' || n), pg_temp.tv2_id('room' || n),
       1, pg_temp.tv2_id('period' || n)
FROM generate_series(1, 2) n JOIN public.timetable_versions v ON v.id = pg_temp.tv2_id('version') AND v.status = 'draft'
ON CONFLICT (id) DO NOTHING;
UPDATE public.timetable_versions SET status = 'published', effective_from = CURRENT_DATE - 14,
       submitted_by = pg_temp.tv2_id('giaovu'), approved_at = now(),
       approved_by = pg_temp.tv2_id('bgh'), approved_revision = content_revision
WHERE id = pg_temp.tv2_id('version') AND status = 'draft';

INSERT INTO public.schedule_change_requests (id, school_id, requester_id, slot_id, request_type, reason, proposed_date, status)
SELECT pg_temp.tv2_id('swap-' || swap_date), pg_temp.tv2_id('school'), pg_temp.tv2_id('gv1'),
       pg_temp.tv2_id('slot1'), 'swap', 'Đổi hai tiết để tham gia hoạt động chuyên môn', swap_date, 'submitted' FROM tv2_dates
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.workflow_requests (id, school_id, requester_id, request_type, subject, staff_id, starts_on, ends_on, status)
SELECT pg_temp.tv2_id('leave-' || (swap_date + 7)), pg_temp.tv2_id('school'), pg_temp.tv2_id('gv1'), 'teacher_leave',
       'Giáo viên nghỉ phép đã duyệt', pg_temp.tv2_id('staff-gv1'), swap_date + 7, swap_date + 7, 'approved' FROM tv2_dates
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.attendance_sessions (id, teaching_assignment_id, slot_id, session_date, status, finalized_at)
SELECT pg_temp.tv2_id('attendance'), pg_temp.tv2_id('assignment1'), pg_temp.tv2_id('slot1'),
       swap_date - 7, 'finalized', now() FROM tv2_dates
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.assessments (id, teaching_assignment_id, name, kind, assessed_on)
VALUES (pg_temp.tv2_id('assessment'), pg_temp.tv2_id('assignment1'), 'Bài kiểm tra Demo', 'regular', CURRENT_DATE - 1)
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.grades (id, assessment_id, student_id, score, entered_by)
VALUES (pg_temp.tv2_id('grade-row'), pg_temp.tv2_id('assessment'), pg_temp.tv2_id('student1'), 8, pg_temp.tv2_id('gv1'))
ON CONFLICT (assessment_id, student_id) DO NOTHING;
SELECT swap_date AS ngay_doi_tiet, swap_date + 7 AS ngay_day_thay FROM tv2_dates;
COMMIT;
