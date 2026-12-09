using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace SOMS.Api.Controllers;

public sealed partial class TeacherGradebookController
{
    [HttpPost("schools/{schoolId:guid}/homeroom/{classId:guid}/notifications")]
    public async Task<IActionResult> NotifyGuardians(Guid schoolId, Guid classId, GuardianNoticeInput input, CancellationToken ct)
    {
        if (!await OwnsHomeroom(schoolId, classId, ct)) return NotFound();
        var noticeId = Guid.NewGuid();
        var recipients = await db.Database.ExecuteSqlInterpolatedAsync($"""
            INSERT INTO public.notifications (user_id, title, message, kind, payload)
            SELECT DISTINCT g.user_id, {input.Title.Trim()}, {input.Message.Trim()}, 'homeroom',
                   jsonb_build_object('classId', {classId}, 'notificationId', {noticeId})
            FROM public.class_enrollments e
            JOIN public.students st ON st.id = e.student_id AND st.school_id = {schoolId}
            JOIN public.student_guardians sg ON sg.student_id = st.id AND sg.verified_at IS NOT NULL
            JOIN public.guardians g ON g.id = sg.guardian_id AND g.school_id = {schoolId} AND g.user_id IS NOT NULL
            WHERE e.class_id = {classId} AND e.status = 'active'
              AND NOT EXISTS (
                  SELECT 1 FROM public.notifications n WHERE n.user_id = g.user_id
                    AND n.payload ->> 'notificationId' = {noticeId.ToString()}
              )
            """, ct);
        return Ok(new { recipients });
    }

    public sealed record GuardianNoticeInput([Required, StringLength(150)] string Title,
        [Required, StringLength(2000)] string Message);

    [HttpGet("schools/{schoolId:guid}/homeroom/{classId:guid}/meetings")]
    public async Task<IActionResult> GetParentMeetings(Guid schoolId, Guid classId, CancellationToken ct)
    {
        if (!await OwnsHomeroom(schoolId, classId, ct)) return NotFound();

        return Ok(await db.Database.SqlQuery<TeachingMeetingRow>($"""
            SELECT m.id AS "Id", m.title AS "Title", m.starts_at AS "StartsAt", m.ends_at AS "EndsAt",
                   m.location AS "Location", count(r.user_id)::integer AS "Invited",
                   count(*) FILTER (WHERE r.response = 'yes')::integer AS "Accepted",
                   count(*) FILTER (WHERE r.response = 'no')::integer AS "Declined",
                   count(*) FILTER (WHERE r.response = 'maybe')::integer AS "Tentative"
            FROM public.meetings m
            LEFT JOIN public.meeting_rsvps r ON r.meeting_id = m.id
            WHERE m.class_id = {classId} AND m.school_id = {schoolId} AND m.department_id IS NULL
            GROUP BY m.id
            ORDER BY m.starts_at DESC
            """).ToListAsync(ct));
    }

    [HttpPost("schools/{schoolId:guid}/homeroom/{classId:guid}/meetings")]
    public async Task<IActionResult> CreateParentMeeting(Guid schoolId, Guid classId, TeachingMeetingInput input, CancellationToken ct)
    {
        if (!input.HasValidTime) return BadRequest("Thời gian họp không hợp lệ.");
        if (!await OwnsHomeroom(schoolId, classId, ct)) return NotFound();

        var id = Guid.NewGuid();
        await db.Database.ExecuteSqlInterpolatedAsync($"""
            WITH meeting AS (
                INSERT INTO public.meetings (id, school_id, class_id, title, starts_at, ends_at, organizer_id, location)
                VALUES ({id}, {schoolId}, {classId}, {input.Title.Trim()}, {input.StartsAt.ToUniversalTime()},
                        {input.EndsAt.ToUniversalTime()}, {ActorId}, {input.Location})
                ON CONFLICT (id) DO NOTHING
                RETURNING id, title, starts_at
            ), invitations AS (
                INSERT INTO public.meeting_rsvps (meeting_id, user_id)
                SELECT DISTINCT m.id, g.user_id
                FROM meeting m
                JOIN public.class_enrollments e ON e.class_id = {classId} AND e.status = 'active'
                JOIN public.students st ON st.id = e.student_id AND st.school_id = {schoolId}
                JOIN public.student_guardians sg ON sg.student_id = st.id AND sg.verified_at IS NOT NULL
                JOIN public.guardians g ON g.id = sg.guardian_id AND g.school_id = {schoolId} AND g.user_id IS NOT NULL
                RETURNING meeting_id, user_id
            )
            INSERT INTO public.notifications (user_id, title, message, kind, payload)
            SELECT i.user_id, m.title, 'Bạn được mời tham dự họp phụ huynh.', 'meeting',
                   jsonb_build_object('meetingId', m.id, 'startsAt', m.starts_at)
            FROM invitations i JOIN meeting m ON m.id = i.meeting_id
            """, ct);
        return StatusCode(201, new { id });
    }

    private async Task<bool> OwnsHomeroom(Guid schoolId, Guid classId, CancellationToken ct)
    {
        var staff = await TeachingSchools().SingleOrDefaultAsync(row => row.SchoolId == schoolId, ct);
        return staff is not null && await HomeroomClasses(schoolId, staff.StaffId).AnyAsync(row => row.Id == classId, ct);
    }

    [HttpGet("schools/{schoolId:guid}/homeroom/{classId:guid}/summary")]
    [ProducesResponseType(typeof(HomeroomSummary), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetHomeroomSummary(Guid schoolId, Guid classId, [FromQuery] Guid? semesterId, CancellationToken ct)
    {
        if (!await OwnsHomeroom(schoolId, classId, ct)) return NotFound();
        var semesters = await db.Database.SqlQuery<HomeroomSemester>($"""
            SELECT term.id AS "Id", term.name AS "Name"
            FROM public.semesters term
            JOIN public.classes c ON c.academic_year_id = term.academic_year_id
            WHERE c.id = {classId} AND c.school_id = {schoolId}
            ORDER BY term.start_date, term.id
            """).ToListAsync(ct);
        if (semesterId.HasValue && !semesters.Any(term => term.Id == semesterId.Value))
            return NotFound();
        var attendance = await db.Database.SqlQuery<HomeroomAttendanceSummary>($"""
            SELECT st.id AS "StudentId", st.full_name AS "Name",
                   count(*) FILTER (WHERE r.status = 'present')::integer AS "Present",
                   count(*) FILTER (WHERE r.status = 'late')::integer AS "Late",
                   count(*) FILTER (WHERE r.status = 'absent_excused')::integer AS "Excused",
                   count(*) FILTER (WHERE r.status = 'absent_unexcused')::integer AS "Unexcused"
            FROM public.students st
            LEFT JOIN (
                SELECT ar.student_id, ar.status
                FROM public.attendance_records ar
                JOIN public.attendance_sessions session ON session.id = ar.session_id AND session.status = 'finalized'
                JOIN public.teaching_assignments ta ON ta.id = session.teaching_assignment_id
                WHERE ta.class_id = {classId}
                  AND ({semesterId}::uuid IS NULL OR ta.semester_id = {semesterId})
            ) r ON r.student_id = st.id
            WHERE st.school_id = {schoolId} AND EXISTS (
                SELECT 1 FROM public.class_enrollments e
                WHERE e.class_id = {classId} AND e.student_id = st.id AND e.status = 'active'
            )
            GROUP BY st.id
            ORDER BY st.full_name, st.id
            """).ToListAsync(ct);
        var grades = await db.Database.SqlQuery<HomeroomGradeSummary>($"""
            SELECT st.id AS "StudentId", st.full_name AS "Name", s.subject_name AS "SubjectName",
                   ta.semester_id AS "SemesterId", term.name AS "SemesterName",
                   round(sum(g.score / a.max_score * 10 * a.weight) / sum(a.weight), 2) AS "MeanOutOfTen"
            FROM public.grades g
            JOIN public.students st ON st.id = g.student_id AND st.school_id = {schoolId}
            JOIN public.assessments a ON a.id = g.assessment_id
            JOIN public.teaching_assignments ta ON ta.id = a.teaching_assignment_id AND ta.class_id = {classId}
            JOIN public.subjects s ON s.id = ta.subject_id
            JOIN public.semesters term ON term.id = ta.semester_id
            WHERE g.score IS NOT NULL AND ({semesterId}::uuid IS NULL OR ta.semester_id = {semesterId}) AND EXISTS (
                SELECT 1 FROM public.class_enrollments e
                WHERE e.class_id = {classId} AND e.student_id = st.id AND e.status = 'active'
            )
            GROUP BY st.id, s.id, ta.semester_id, term.name
            ORDER BY st.full_name, term.name, s.subject_name
            """).ToListAsync(ct);
        return Ok(new HomeroomSummary(attendance, grades, semesters));
    }

    [HttpGet("assignments/{assignmentId:guid}/exams")]
    public async Task<IActionResult> GetExams(Guid assignmentId, CancellationToken ct)
    {
        if (!await Assignments().AnyAsync(row => row.Id == assignmentId, ct)) return NotFound();
        return Ok(await db.Database.SqlQuery<TeacherExam>($"""
            SELECT e.id AS "Id", e.starts_at AS "StartsAt", e.ends_at AS "EndsAt", e.room_id AS "RoomId"
            FROM public.teaching_assignments a
            JOIN public.exam_schedules e ON e.class_id = a.class_id AND e.subject_id = a.subject_id AND e.semester_id = a.semester_id
            WHERE a.id = {assignmentId} AND e.status = 'published'
            ORDER BY e.starts_at
            """).ToListAsync(ct));
    }

    [HttpGet("schools/{schoolId:guid}/substitutions")]
    public async Task<IActionResult> GetSubstitutions(Guid schoolId, CancellationToken ct)
    {
        var staff = await TeachingSchools().SingleOrDefaultAsync(row => row.SchoolId == schoolId, ct);
        if (staff is null) return NotFound();
        return Ok(await db.Database.SqlQuery<TeacherSubstitution>($"""
            SELECT s.id AS "Id", s.on_date AS "Date", c.name AS "ClassName", subject.subject_name AS "SubjectName",
                   p.period_no::integer AS "Period", p.shift AS "Shift", s.status AS "Status",
                   (to_jsonb(s) ->> 'tv3_acknowledged_at')::timestamptz AS "AcknowledgedAt"
            FROM public.substitutions s
            JOIN public.timetable_slots slot ON slot.id = s.original_slot_id
            JOIN public.period_definitions p ON p.id = slot.period_id
            JOIN public.teaching_assignments a ON a.id = slot.teaching_assignment_id
            JOIN public.classes c ON c.id = a.class_id AND c.school_id = {schoolId}
            JOIN public.subjects subject ON subject.id = a.subject_id
            WHERE s.substitute_staff_id = {staff.StaffId} AND s.status IN ('confirmed', 'completed')
            ORDER BY s.on_date, p.period_no
            """).ToListAsync(ct));
    }

    [HttpPut("schools/{schoolId:guid}/substitutions/{substitutionId:guid}/acknowledge")]
    public async Task<IActionResult> AcknowledgeSubstitution(Guid schoolId, Guid substitutionId, CancellationToken ct)
    {
        var staff = await TeachingSchools().SingleOrDefaultAsync(row => row.SchoolId == schoolId, ct);
        if (staff is null) return NotFound();
        var migrationsReady = await db.Database.SqlQuery<bool>($"""
            SELECT EXISTS (
                SELECT 1 FROM information_schema.columns
                WHERE table_schema = 'public' AND table_name = 'substitutions'
                  AND column_name = 'tv3_acknowledged_at'
            ) AS "Value"
            """).SingleAsync(ct);
        if (!migrationsReady) return Problem(statusCode: 503, title: "Cần cập nhật cơ sở dữ liệu để xác nhận dạy thay.");

        var changed = await db.Database.ExecuteSqlInterpolatedAsync($"""
            UPDATE public.substitutions s
            SET tv3_acknowledged_at = COALESCE(s.tv3_acknowledged_at, now())
            FROM public.timetable_slots slot
            JOIN public.teaching_assignments a ON a.id = slot.teaching_assignment_id
            JOIN public.classes c ON c.id = a.class_id AND c.school_id = {schoolId}
            WHERE s.id = {substitutionId} AND s.original_slot_id = slot.id
              AND s.substitute_staff_id = {staff.StaffId} AND s.status = 'confirmed'
            """, ct);
        return changed == 0 ? NotFound() : NoContent();
    }

    public sealed record TeacherExam(Guid Id, DateTimeOffset StartsAt, DateTimeOffset EndsAt, Guid? RoomId);
    public sealed record TeacherSubstitution(Guid Id, DateOnly Date, string ClassName, string SubjectName,
        int Period, string Shift, string Status, DateTimeOffset? AcknowledgedAt);
    public sealed record HomeroomAttendanceSummary(Guid StudentId, string Name, int Present, int Late, int Excused, int Unexcused);
    public sealed record HomeroomSemester(Guid Id, string Name);
    public sealed record HomeroomSummary(
        IReadOnlyList<HomeroomAttendanceSummary> Attendance,
        IReadOnlyList<HomeroomGradeSummary> Grades,
        IReadOnlyList<HomeroomSemester> Semesters);
    public sealed record HomeroomGradeSummary(Guid StudentId, string Name, string SubjectName, Guid SemesterId,
        string SemesterName, decimal MeanOutOfTen);
}
