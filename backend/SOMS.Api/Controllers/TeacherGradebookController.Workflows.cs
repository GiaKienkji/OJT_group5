using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SOMS.Application.Common.Security;

namespace SOMS.Api.Controllers;

public sealed partial class TeacherGradebookController
{
    private IQueryable<TeacherSchool> TeachingSchools() => db.Database.SqlQuery<TeacherSchool>($"""
        SELECT st.school_id AS "SchoolId", st.id AS "StaffId", sc.name AS "Name"
        FROM public.staff st
        JOIN public.schools sc ON sc.id = st.school_id AND sc.status = 'active'
        WHERE st.user_id = {ActorId} AND st.kind = 'teacher' AND st.employment_status = 'active'
          AND EXISTS (
              SELECT 1 FROM public.school_memberships m
              WHERE m.school_id = st.school_id AND m.user_id = st.user_id
                AND m.role_code = {RoleCodes.Teacher} AND m.status = 'active'
                AND (m.valid_from IS NULL OR m.valid_from <= (now() AT TIME ZONE sc.timezone)::date)
                AND (m.valid_to IS NULL OR m.valid_to >= (now() AT TIME ZONE sc.timezone)::date)
          )
        """);

    [HttpGet("schools")]
    public async Task<IActionResult> GetTeachingSchools(CancellationToken ct) =>
        Ok(await TeachingSchools().OrderBy(school => school.Name).ToListAsync(ct));

    [HttpGet("schools/{schoolId:guid}/requests")]
    public async Task<IActionResult> GetRequests(Guid schoolId, CancellationToken ct)
    {
        if (!await TeachingSchools().AnyAsync(school => school.SchoolId == schoolId, ct)) return NotFound();
        return Ok(await db.Database.SqlQuery<TeacherRequestRow>($"""
            SELECT id AS "Id", request_type AS "Type", subject AS "Subject",
                   description AS "Description", status AS "Status", starts_on AS "StartsOn",
                   ends_on AS "EndsOn", submitted_at AS "SubmittedAt"
            FROM public.workflow_requests
            WHERE school_id = {schoolId} AND requester_id = {ActorId}
              AND request_type IN ('teacher_leave', 'schedule_change', 'grade_change')
            """).OrderByDescending(row => row.SubmittedAt).ToListAsync(ct));
    }

    [HttpPost("schools/{schoolId:guid}/requests/leave")]
    public async Task<IActionResult> SubmitLeave(Guid schoolId, LeaveInput input, CancellationToken ct)
    {
        if (input.StartsOn == default || input.EndsOn < input.StartsOn)
            return BadRequest("Khoảng ngày nghỉ không hợp lệ.");
        var staff = await TeachingSchools().SingleOrDefaultAsync(school => school.SchoolId == schoolId, ct);
        if (staff is null) return NotFound();

        var id = Guid.NewGuid();
        await db.Database.ExecuteSqlInterpolatedAsync($"""
            INSERT INTO public.workflow_requests
                (id, school_id, requester_id, request_type, subject, description,
                 staff_id, starts_on, ends_on, status, submitted_at)
            VALUES ({id}, {schoolId}, {ActorId}, 'teacher_leave', {input.Subject.Trim()},
                    {input.Reason.Trim()}, {staff.StaffId}, {input.StartsOn}, {input.EndsOn}, 'submitted', now())
            ON CONFLICT (id) DO NOTHING
            """, ct);
        return StatusCode(201, new { id });
    }

    [HttpGet("schools/{schoolId:guid}/tasks")]
    public async Task<IActionResult> GetTasks(Guid schoolId, CancellationToken ct)
    {
        if (!await TeachingSchools().AnyAsync(school => school.SchoolId == schoolId, ct)) return NotFound();
        return Ok(await db.Database.SqlQuery<TeacherTaskRow>($"""
            SELECT id AS "Id", title AS "Title", description AS "Description",
                   priority AS "Priority", status AS "Status", due_at AS "DueAt",
                   completed_at AS "CompletedAt"
            FROM public.tasks WHERE school_id = {schoolId} AND assigned_to = {ActorId}
            """).OrderBy(task => task.DueAt).ThenBy(task => task.Title).ToListAsync(ct));
    }

    [HttpPost("schools/{schoolId:guid}/requests/grade-change")]
    public async Task<IActionResult> SubmitGradeChange(Guid schoolId, GradeChangeInput input, CancellationToken ct)
    {
        var staff = await TeachingSchools().SingleOrDefaultAsync(school => school.SchoolId == schoolId, ct);
        if (staff is null) return NotFound();

        var id = Guid.NewGuid();
        var details = System.Text.Json.JsonSerializer.Serialize(new
        {
            assessmentId = input.AssessmentId,
            studentId = input.StudentId,
            proposedScore = input.ProposedScore,
            reason = input.Reason.Trim()
        });
        var inserted = await db.Database.ExecuteSqlInterpolatedAsync($"""
            WITH request AS (
            INSERT INTO public.workflow_requests
                (id, school_id, requester_id, request_type, subject, description,
                 staff_id, student_id, status, submitted_at)
            SELECT {id}, {schoolId}, {ActorId}, 'grade_change', 'Yêu cầu chỉnh sửa điểm',
                   (CAST({details} AS jsonb) || jsonb_build_object('originalScore', g.score))::text,
                   {staff.StaffId}, g.student_id, 'submitted', now()
            FROM public.grades g
            JOIN public.assessments a ON a.id = g.assessment_id
            JOIN public.teaching_assignments ta ON ta.id = a.teaching_assignment_id AND ta.staff_id = {staff.StaffId}
            JOIN public.classes c ON c.id = ta.class_id AND c.school_id = {schoolId}
            JOIN public.students st ON st.id = g.student_id AND st.school_id = c.school_id
            WHERE a.id = {input.AssessmentId} AND g.student_id = {input.StudentId}
              AND a.status = 'locked' AND {input.ProposedScore} BETWEEN 0 AND a.max_score
            ON CONFLICT (id) DO UPDATE SET id = EXCLUDED.id
            RETURNING id
            )
            INSERT INTO public.approval_steps (request_id, step_no, assigned_role_code, status)
            SELECT id, 1, 'school_management', 'pending' FROM request
            """, ct);
        return inserted == 0 ? BadRequest("Không tìm thấy điểm đã khóa hợp lệ trong phân công.")
            : StatusCode(201, new { id });
    }

    [HttpPut("schools/{schoolId:guid}/tasks/{taskId:guid}/progress")]
    public async Task<IActionResult> SaveTaskProgress(Guid schoolId, Guid taskId, TaskProgress input, CancellationToken ct)
    {
        if (input.Status is not ("in_progress" or "blocked" or "done"))
            return BadRequest("Trạng thái tiến độ không hợp lệ.");
        if (!await TeachingSchools().AnyAsync(school => school.SchoolId == schoolId, ct)) return NotFound();
        var note = string.IsNullOrWhiteSpace(input.Note) ? null : input.Note.Trim();
        var commentId = Guid.NewGuid();
        var updated = await db.Database.SqlQuery<Guid>($"""
            WITH updated AS (
                UPDATE public.tasks SET status = {input.Status}
                    , completed_at = CASE WHEN {input.Status} = 'done' THEN now() ELSE NULL END
                WHERE id = {taskId} AND school_id = {schoolId} AND assigned_to = {ActorId}
                  AND status IN ('todo', 'in_progress', 'blocked')
                RETURNING id
            ), feedback AS (
                INSERT INTO public.task_comments (id, task_id, author_id, body, created_at)
                SELECT {commentId}, id, {ActorId}, {note}::text, now()
                FROM updated WHERE {note}::text IS NOT NULL
                ON CONFLICT (id) DO NOTHING
            )
            SELECT id AS "Value" FROM updated
            """).ToListAsync(ct);
        return updated.Count == 0 ? NotFound() : NoContent();
    }

    public sealed record TeacherSchool(Guid SchoolId, Guid StaffId, string Name);
    public sealed record LeaveInput([Required, StringLength(150)] string Subject,
        [Required, StringLength(2000)] string Reason, DateOnly StartsOn, DateOnly EndsOn);
    public sealed record TeacherRequestRow(Guid Id, string Type, string Subject, string? Description,
        string Status, DateOnly? StartsOn, DateOnly? EndsOn, DateTimeOffset? SubmittedAt);
    public sealed record TeacherTaskRow(Guid Id, string Title, string? Description, string Priority,
        string Status, DateTimeOffset? DueAt, DateTimeOffset? CompletedAt);
    public sealed record TaskProgress([Required] string Status, [StringLength(2000)] string? Note);
    public sealed record GradeChangeInput(Guid AssessmentId, Guid StudentId, decimal ProposedScore,
        [Required, StringLength(2000)] string Reason);
}
