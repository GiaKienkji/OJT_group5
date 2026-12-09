using System.ComponentModel.DataAnnotations;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace SOMS.Api.Controllers;

public sealed partial class DepartmentTeachingController
{
    [HttpGet("{departmentId:guid}/assignment-proposals")]
    public async Task<IActionResult> GetAssignmentProposals(Guid departmentId, CancellationToken ct)
    {
        var department = await Departments().SingleOrDefaultAsync(row => row.Id == departmentId, ct);
        if (department is null) return NotFound();
        return Ok(await db.Database.SqlQuery<AssignmentProposalRow>($"""
            SELECT w.id AS "Id", w.subject AS "Subject", st.full_name AS "TeacherName",
                   w.status AS "Status", w.submitted_at AS "SubmittedAt"
            FROM public.workflow_requests w
            JOIN public.staff st ON st.id = w.staff_id AND st.school_id = w.school_id
            WHERE w.school_id = {department.SchoolId} AND st.department_id = {departmentId}
              AND w.request_type = 'other' AND w.subject LIKE 'Đề xuất phân công giảng dạy: %'
            ORDER BY w.submitted_at DESC NULLS LAST, w.id
            """).ToListAsync(ct));
    }

    [HttpPost("{departmentId:guid}/assignment-proposals")]
    public async Task<IActionResult> CreateAssignmentProposal(Guid departmentId, AssignmentProposalInput input, CancellationToken ct)
    {
        var department = await Departments().SingleOrDefaultAsync(row => row.Id == departmentId, ct);
        if (department is null) return NotFound();
        var id = Guid.NewGuid();
        var description = JsonSerializer.Serialize(new
        {
            kind = "teaching_assignment_proposal",
            assignmentId = input.AssignmentId,
            proposedStaffId = input.StaffId,
            weeklyPeriods = input.WeeklyPeriods,
            reason = input.Reason.Trim()
        });

        var affected = await db.Database.ExecuteSqlInterpolatedAsync($"""
            WITH submitted AS (
                INSERT INTO public.workflow_requests
                    (id, school_id, requester_id, request_type, subject, description, staff_id, status, submitted_at)
                SELECT {id}, {department.SchoolId}, {ActorId}, 'other',
                       concat('Đề xuất phân công giảng dạy: ', c.name, ' · ', s.subject_name),
                       {description}, candidate.id, 'submitted', now()
                FROM public.teaching_assignments ta
                JOIN public.classes c ON c.id = ta.class_id AND c.school_id = {department.SchoolId}
                JOIN public.subjects s ON s.id = ta.subject_id
                JOIN public.staff original ON original.id = ta.staff_id
                    AND original.department_id = {departmentId} AND original.school_id = c.school_id
                JOIN public.staff candidate ON candidate.id = {input.StaffId}
                    AND candidate.department_id = {departmentId} AND candidate.school_id = c.school_id
                WHERE ta.id = {input.AssignmentId} AND ta.status = 'active'
                  AND candidate.kind = 'teacher' AND candidate.employment_status = 'active'
                  AND (candidate.id <> original.id OR ta.weekly_periods <> {input.WeeklyPeriods})
                ON CONFLICT (id) DO NOTHING
                RETURNING id
            ), review AS (
                INSERT INTO public.approval_steps (request_id, step_no, assigned_role_code, status)
                SELECT id, 1, 'academic_affairs', 'pending' FROM submitted
            )
            INSERT INTO public.workflow_events (request_id, actor_id, event_type, new_status)
            SELECT id, {ActorId}, 'submitted', 'submitted' FROM submitted
            """, ct);
        if (affected == 0 && !await db.Database.SqlQuery<Guid>($"""
            SELECT id AS "Value" FROM public.workflow_requests WHERE id = {id}
            """).AnyAsync(ct))
            return BadRequest("Phân công hoặc giáo viên đề xuất không hợp lệ.");
        return StatusCode(201, new { id });
    }

    public sealed record AssignmentProposalInput(Guid AssignmentId, Guid StaffId,
        [Range(1, 50)] int WeeklyPeriods, [Required, StringLength(1500)] string Reason);
    public sealed record AssignmentProposalRow(Guid Id, string Subject, string TeacherName, string Status,
        DateTimeOffset? SubmittedAt);
}
