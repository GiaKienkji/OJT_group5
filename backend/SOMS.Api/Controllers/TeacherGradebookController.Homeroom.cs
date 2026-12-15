using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace SOMS.Api.Controllers;

public sealed partial class TeacherGradebookController
{
    [HttpGet("schools/{schoolId:guid}/schedule-changes")]
    public async Task<IActionResult> GetScheduleChanges(Guid schoolId, CancellationToken ct)
    {
        if (!await TeachingSchools().AnyAsync(row => row.SchoolId == schoolId, ct)) return NotFound();
        return Ok(await db.Database.SqlQuery<ScheduleChangeRow>($"""
            SELECT id AS "Id", slot_id AS "SlotId", proposed_date AS "ProposedDate",
                   reason AS "Reason", status AS "Status"
            FROM public.schedule_change_requests
            WHERE school_id = {schoolId} AND requester_id = {ActorId} AND request_type = 'swap'
            ORDER BY created_at DESC
            """).ToListAsync(ct));
    }

    [HttpPost("schools/{schoolId:guid}/schedule-changes")]
    public async Task<IActionResult> SubmitScheduleChange(Guid schoolId, SwapInput input, CancellationToken ct)
    {
        var staff = await TeachingSchools().SingleOrDefaultAsync(row => row.SchoolId == schoolId, ct);
        if (staff is null) return NotFound();

        var id = Guid.NewGuid();
        var submitted = await db.Database.SqlQuery<Guid>($"""
            WITH submitted AS (
            INSERT INTO public.schedule_change_requests
                (id, school_id, requester_id, slot_id, request_type, proposed_date, reason, status)
            SELECT {id}, {schoolId}, {ActorId}, s.id, 'swap', {input.ProposedDate}, {input.Reason.Trim()}, 'submitted'
            FROM public.timetable_slots s
            JOIN public.teaching_assignments a ON a.id = s.teaching_assignment_id AND a.staff_id = {staff.StaffId}
            JOIN public.classes c ON c.id = a.class_id AND c.school_id = {schoolId}
            JOIN public.schools sc ON sc.id = c.school_id
            JOIN public.timetable_versions v ON v.id = s.version_id AND v.semester_id = a.semester_id
            JOIN public.semesters term ON term.id = v.semester_id AND term.academic_year_id = c.academic_year_id
            WHERE s.id = {input.SlotId} AND a.status = 'active' AND v.status = 'published'
              AND {input.ProposedDate} BETWEEN term.start_date AND term.end_date
              AND {input.ProposedDate} >= ({clock.GetUtcNow()} AT TIME ZONE sc.timezone)::date
            ON CONFLICT (id) DO UPDATE SET id = EXCLUDED.id
            RETURNING id
            ), notices AS (
                INSERT INTO public.notifications (user_id, title, message, kind, payload)
                SELECT DISTINCT m.user_id, 'Yêu cầu đổi tiết', {input.Reason.Trim()}, 'academic_swap',
                       jsonb_build_object('requestId', submitted.id)
                FROM submitted JOIN public.school_memberships m ON m.school_id = {schoolId}
                WHERE m.status = 'active' AND (m.valid_from IS NULL OR m.valid_from <= CURRENT_DATE)
                  AND (m.valid_to IS NULL OR m.valid_to >= CURRENT_DATE)
                  AND (m.role_code = 'academic_affairs' OR EXISTS (
                    SELECT 1 FROM public.staff teacher
                    JOIN public.departments d ON d.id = teacher.department_id AND d.school_id = m.school_id
                    JOIN public.staff head ON head.id = d.head_teacher_id AND head.school_id = m.school_id
                    WHERE teacher.id = {staff.StaffId} AND head.user_id = m.user_id AND head.employment_status = 'active'
                  ))
            )
            SELECT id AS "Value" FROM submitted
            """).ToListAsync(ct);
        return submitted.Count == 0 ? BadRequest("Tiết học hoặc ngày đề xuất không hợp lệ.") : StatusCode(201, new { id });
    }

    private IQueryable<HomeroomClass> HomeroomClasses(Guid schoolId, Guid staffId) =>
        db.Database.SqlQuery<HomeroomClass>($"""
            SELECT c.id AS "Id", c.name AS "Name"
            FROM public.classes c
            JOIN public.schools sc ON sc.id = c.school_id
            JOIN public.academic_years y ON y.id = c.academic_year_id AND y.school_id = c.school_id
            WHERE c.school_id = {schoolId} AND y.status = 'active'
              AND (
                  EXISTS (
                      SELECT 1 FROM public.academic_homeroom_assignments h
                      WHERE h.class_id = c.id AND h.staff_id = {staffId}
                        AND h.starts_on <= (now() AT TIME ZONE sc.timezone)::date
                        AND (h.ends_before IS NULL OR h.ends_before > (now() AT TIME ZONE sc.timezone)::date)
                  )
                  OR (c.homeroom_staff_id = {staffId} AND NOT EXISTS (
                      SELECT 1 FROM public.academic_homeroom_assignments h WHERE h.class_id = c.id
                  ))
              )
            """);

    [HttpGet("schools/{schoolId:guid}/homeroom")]
    public async Task<IActionResult> GetHomeroomClasses(Guid schoolId, CancellationToken ct)
    {
        var staff = await TeachingSchools().SingleOrDefaultAsync(row => row.SchoolId == schoolId, ct);
        if (staff is null) return NotFound();
        return Ok(await HomeroomClasses(schoolId, staff.StaffId).OrderBy(row => row.Name).ToListAsync(ct));
    }

    [HttpGet("schools/{schoolId:guid}/homeroom/{classId:guid}/students")]
    public async Task<IActionResult> GetHomeroomStudents(Guid schoolId, Guid classId, CancellationToken ct)
    {
        var staff = await TeachingSchools().SingleOrDefaultAsync(row => row.SchoolId == schoolId, ct);
        if (staff is null || !await HomeroomClasses(schoolId, staff.StaffId).AnyAsync(row => row.Id == classId, ct))
            return NotFound();

        return Ok(await db.Database.SqlQuery<HomeroomStudent>($"""
            SELECT st.id AS "Id", st.full_name AS "Name", st.student_code AS "Code", st.status AS "Status"
            FROM public.students st
            WHERE st.school_id = {schoolId} AND EXISTS (
                SELECT 1 FROM public.class_enrollments e
                WHERE e.student_id = st.id AND e.class_id = {classId} AND e.status = 'active'
            )
            """).OrderBy(row => row.Name).ToListAsync(ct));
    }

    public sealed record HomeroomClass(Guid Id, string Name);
    public sealed record HomeroomStudent(Guid Id, string Name, string Code, string Status);

    [HttpGet("schools/{schoolId:guid}/homeroom/{classId:guid}/notes")]
    public async Task<IActionResult> GetStudentNotes(Guid schoolId, Guid classId, CancellationToken ct)
    {
        if (!await OwnsHomeroom(schoolId, classId, ct)) return NotFound();
        return Ok(await db.Database.SqlQuery<HomeroomNote>($"""
            SELECT n.id AS "Id", s.id AS "StudentId", s.full_name AS "StudentName",
                   n.kind AS "Kind", n.body AS "Body", n.created_at AS "CreatedAt"
            FROM public.student_notes n
            JOIN public.students s ON s.id = n.student_id AND s.school_id = {schoolId}
            JOIN public.schools school ON school.id = s.school_id
            WHERE EXISTS (
                SELECT 1 FROM public.class_enrollments e
                WHERE e.class_id = {classId} AND e.student_id = s.id AND e.status = 'active'
                  AND e.enrolled_on <= (n.created_at AT TIME ZONE school.timezone)::date
            )
            ORDER BY n.created_at DESC, n.id
            LIMIT 200
            """).ToListAsync(ct));
    }

    [HttpPost("schools/{schoolId:guid}/homeroom/{classId:guid}/notes")]
    public async Task<IActionResult> CreateStudentNote(Guid schoolId, Guid classId, StudentNoteInput input, CancellationToken ct)
    {
        if (input.Kind is not ("general" or "behavior" or "support" or "achievement"))
            return BadRequest("Loại nhận xét không hợp lệ.");
        if (!await OwnsHomeroom(schoolId, classId, ct)) return NotFound();
        var id = Guid.NewGuid();
        var count = await db.Database.ExecuteSqlInterpolatedAsync($"""
            INSERT INTO public.student_notes (id, student_id, author_id, kind, body, visibility)
            SELECT {id}, s.id, {ActorId}, {input.Kind}, {input.Body.Trim()}, 'staff_only'
            FROM public.students s
            WHERE s.id = {input.StudentId} AND s.school_id = {schoolId} AND EXISTS (
                SELECT 1 FROM public.class_enrollments e
                WHERE e.class_id = {classId} AND e.student_id = s.id AND e.status = 'active'
            )
            ON CONFLICT (id) DO UPDATE SET id = EXCLUDED.id
            """, ct);
        return count == 0 ? NotFound() : StatusCode(201, new { id });
    }

    public sealed record StudentNoteInput(Guid StudentId, [Required] string Kind, [Required, StringLength(2000)] string Body);
    public sealed record HomeroomNote(Guid Id, Guid StudentId, string StudentName, string Kind, string Body, DateTimeOffset CreatedAt);

    /// <summary>Lists submitted workflow leave requests for students in the teacher's homeroom.</summary>
    [HttpGet("schools/{schoolId:guid}/homeroom/{classId:guid}/leave-requests")]
    [ProducesResponseType<HomeroomLeaveRow[]>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetHomeroomLeaveRequests(Guid schoolId, Guid classId, CancellationToken ct)
    {
        var staff = await TeachingSchools().SingleOrDefaultAsync(row => row.SchoolId == schoolId, ct);
        if (staff is null || !await HomeroomClasses(schoolId, staff.StaffId).AnyAsync(row => row.Id == classId, ct))
            return NotFound();

        return Ok(await db.Database.SqlQuery<HomeroomLeaveRow>($"""
            SELECT r.id AS "Id", st.id AS "StudentId", st.full_name AS "StudentName",
                   r.subject AS "Subject", r.description AS "Description", r.status AS "Status",
                   r.starts_on AS "StartsOn", r.ends_on AS "EndsOn",
                   (p.attachment_name IS NOT NULL) AS "HasAttachment"
            FROM public.workflow_requests r
            JOIN public.students st ON st.id = r.student_id AND st.school_id = r.school_id
            LEFT JOIN public.parent_leave_workflow p ON p.request_id = r.id
            WHERE r.school_id = {schoolId} AND r.request_type = 'student_leave' AND r.status <> 'draft'
              AND EXISTS (
                  SELECT 1 FROM public.class_enrollments e
                  WHERE e.class_id = {classId} AND e.student_id = st.id AND e.status = 'active'
              )
            ORDER BY r.submitted_at DESC NULLS LAST, r.id
            """).ToListAsync(ct));
    }

    public sealed record HomeroomLeaveRow(Guid Id, Guid StudentId, string StudentName,
        string Subject, string? Description, string Status, DateOnly? StartsOn, DateOnly? EndsOn, bool HasAttachment);

    [HttpGet("schools/{schoolId:guid}/homeroom/{classId:guid}/leave-requests/{requestId:guid}/attachment")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> DownloadHomeroomLeave(Guid schoolId, Guid classId, Guid requestId,
        [FromServices] IWebHostEnvironment env, CancellationToken ct)
    {
        if (!await OwnsHomeroom(schoolId, classId, ct)) return NotFound();
        var file = await db.Database.SqlQuery<LeaveAttachment>($"""
            SELECT r.requester_id AS "Owner", p.attachment_name AS "Name"
            FROM public.parent_leave_workflow p
            JOIN public.workflow_requests r ON r.id = p.request_id AND r.request_type = 'student_leave'
            JOIN public.students s ON s.id = r.student_id AND s.school_id = r.school_id
            WHERE r.id = {requestId} AND r.school_id = {schoolId} AND p.attachment_name IS NOT NULL
              AND EXISTS (
                  SELECT 1 FROM public.class_enrollments e
                  WHERE e.class_id = {classId} AND e.student_id = s.id AND e.status = 'active'
              )
            """).SingleOrDefaultAsync(ct);
        if (file is null) return NotFound();
        Response.Headers.CacheControl = "private, no-store";
        return (IActionResult?)ParentController.LeaveFile(env, file.Owner, file.Name) ?? NotFound();
    }

    private sealed record LeaveAttachment(Guid Owner, string Name);

    /// <summary>Approves or rejects the current workflow step assigned to this homeroom teacher.</summary>
    [HttpPut("schools/{schoolId:guid}/homeroom/{classId:guid}/leave-requests/{requestId:guid}/decision")]
    [ProducesResponseType<HomeroomLeaveDecision>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public Task<IActionResult> DecideHomeroomLeave(
        Guid schoolId, Guid classId, Guid requestId, LeaveDecision input, CancellationToken ct)
    {
        if (input.Decision is not ("approved" or "rejected"))
            return Task.FromResult<IActionResult>(BadRequest("Quyết định không hợp lệ."));

        return db.Database.CreateExecutionStrategy().ExecuteAsync(async token =>
        {
            await using var tx = await db.Database.BeginTransactionAsync(token);
            var staff = await TeachingSchools().SingleOrDefaultAsync(row => row.SchoolId == schoolId, token);
            if (staff is null || !await HomeroomClasses(schoolId, staff.StaffId).AnyAsync(row => row.Id == classId, token))
                return (IActionResult)NotFound();

            var locked = await db.Database.SqlQuery<string>($"""
                SELECT r.status AS "Value"
                FROM public.workflow_requests r
                JOIN public.students s ON s.id = r.student_id AND s.school_id = r.school_id
                WHERE r.id = {requestId} AND r.school_id = {schoolId} AND r.request_type = 'student_leave'
                  AND EXISTS (
                      SELECT 1 FROM public.class_enrollments e
                      WHERE e.class_id = {classId} AND e.student_id = s.id AND e.status = 'active'
                  )
                FOR UPDATE OF r
                """).ToListAsync(token);
            var previous = locked.SingleOrDefault();
            if (previous is null) return NotFound();
            if (previous is not ("submitted" or "in_review")) return Conflict("Đơn đã được xử lý.");

            var decision = await db.Database.SqlQuery<Guid>($"""
                WITH next_step AS (
                    SELECT id, assigned_user_id, assigned_role_code FROM public.approval_steps
                    WHERE request_id = {requestId} AND status = 'pending'
                    ORDER BY step_no LIMIT 1 FOR UPDATE
                ), changed AS (
                    UPDATE public.approval_steps a SET status = {input.Decision}, comment = {input.Comment},
                        acted_at = now(), acted_by = {ActorId}
                    FROM next_step n
                    WHERE a.id = n.id AND (n.assigned_user_id = {ActorId}
                        OR (n.assigned_user_id IS NULL AND n.assigned_role_code = 'teacher'))
                    RETURNING a.id
                )
                SELECT id AS "Value" FROM changed
                """).ToListAsync(token);
            if (decision.Count == 0) return Forbid();

            var waiting = await db.Database.SqlQuery<Guid>($"""
                SELECT id AS "Value" FROM public.approval_steps
                WHERE request_id = {requestId} AND status = 'pending'
                """).AnyAsync(token);
            var status = input.Decision == "rejected" ? "rejected" : waiting ? "in_review" : "approved";
            await db.Database.ExecuteSqlInterpolatedAsync($"""
                UPDATE public.workflow_requests SET status = {status}, updated_at = now(),
                    decided_at = CASE WHEN {status} IN ('approved', 'rejected') THEN now() ELSE NULL END
                WHERE id = {requestId}
                """, token);
            await db.Database.ExecuteSqlInterpolatedAsync($"""
                INSERT INTO public.workflow_events (request_id, actor_id, event_type, old_status, new_status, note)
                VALUES ({requestId}, {ActorId}, {input.Decision}, {previous}, {status}, {input.Comment})
                """, token);
            await tx.CommitAsync(token);

            // Sync decision back to student_leave_requests if this request originated from Student Portal
            if (status is "approved" or "rejected")
            {
                try
                {
                    var statusTextVi = status == "approved" ? "Đã duyệt (Có phép)" : "Từ chối";
                    await db.Database.ExecuteSqlInterpolatedAsync($"""
                        UPDATE public.student_leave_requests
                        SET status = {status},
                            status_text_vi = {statusTextVi},
                            note = COALESCE(NULLIF({input.Comment}, ''), note)
                        WHERE id = {requestId}
                        """, token);
                }
                catch
                {
                    // Ignore when student_leave_requests table is not provisioned (e.g. minimal TV3 test schema)
                }
            }

            return Ok(new HomeroomLeaveDecision(status));
        }, ct);
    }

    public sealed record LeaveDecision([Required] string Decision, [StringLength(2000)] string? Comment);
    public sealed record HomeroomLeaveDecision(string Status);
    public sealed record SwapInput(Guid SlotId, DateOnly ProposedDate, [Required, StringLength(2000)] string Reason);
    public sealed record ScheduleChangeRow(Guid Id, Guid? SlotId, DateOnly? ProposedDate, string Reason, string Status);
}
