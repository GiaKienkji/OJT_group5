-- Run manually on the SOMS demo database only. Never transfer existing students.
DO $seed$
DECLARE
    target public.classes%ROWTYPE;
    demo_day CONSTANT date := DATE '2026-12-15';
    added integer;
BEGIN
    SELECT c.* INTO STRICT target
    FROM public.classes c
    JOIN public.schools school ON school.id = c.school_id
    WHERE c.name = 'TV3-TEST' AND school.name = 'Trường THPT Chuyên NNT'
      AND c.status = 'active'
      AND EXISTS (
        SELECT 1 FROM public.teaching_assignments a
        JOIN public.semesters t ON t.id = a.semester_id
        JOIN public.subjects sub ON sub.id = a.subject_id
        WHERE a.class_id = c.id AND a.status = 'active' AND sub.subject_name = 'Toán'
          AND t.academic_year_id = c.academic_year_id AND demo_day BETWEEN t.start_date AND t.end_date
      )
    FOR UPDATE OF c;

    IF EXISTS (SELECT 1 FROM public.class_enrollments WHERE class_id = target.id) THEN
        RAISE NOTICE 'TV3-TEST đã có lịch sử ghi danh. Không thêm dữ liệu.';
        RETURN;
    END IF;
    IF EXISTS (SELECT 1 FROM public.attendance_sessions s
               JOIN public.teaching_assignments a ON a.id = s.teaching_assignment_id
               WHERE a.class_id = target.id AND s.session_date >= demo_day AND s.status = 'finalized') THEN
        RAISE EXCEPTION 'Lớp đã có điểm danh chốt trong khoảng ghi danh.';
    END IF;

    WITH created AS (
        INSERT INTO public.students (school_id, student_code, full_name, status, admitted_on)
        SELECT target.school_id, 'TV3-TEST-0' || n, 'Học sinh thử nghiệm TV3 0' || n, 'enrolled', demo_day
        FROM generate_series(1, least(5, target.capacity)) AS n
        RETURNING id
    )
    INSERT INTO public.class_enrollments (class_id, student_id, enrolled_on, status)
    SELECT target.id, id, demo_day, 'active' FROM created;
    GET DIAGNOSTICS added = ROW_COUNT;
    IF added = 0 THEN RAISE EXCEPTION 'Lớp không còn chỗ.'; END IF;
    RAISE NOTICE 'Đã ghi danh % học sinh mẫu.', added;
END
$seed$;
