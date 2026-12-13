using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SOMS.Application.Common.Security;
using SOMS.Infrastructure.Data;

namespace SOMS.Api.Controllers;

[Route("api/approvals/teacher-leave")]
public sealed class TeacherLeaveApprovalController(SomsDbContext db, TimeProvider clock) : AcademicControllerBase(db, clock)
{
    [HttpGet("schools")]
    public async Task<IActionResult> Schools(CancellationToken ct)
    {
        var schools = await GetSchools(PermissionCodes.WorkflowApprove, ct);
        return schools.Count == 0 ? Forbid() : Ok(schools);
    }

    [HttpGet]
    [ProducesResponseType<TeacherLeave[]>(StatusCodes.Status200OK)]
    public async Task<IActionResult> List(Guid? schoolId, CancellationToken ct)
    {
        var (school, error) = await ResolveSchool(schoolId, PermissionCodes.WorkflowApprove, ct);
        if (error is not null) return error;
        return Ok(await Db.Database.SqlQuery<TeacherLeave>($"""
            SELECT r.id AS "Id", r.subject AS "Subject", r.description AS "Description",
                   st.full_name AS "TeacherName", r.starts_on AS "StartsOn", r.ends_on AS "EndsOn",
                   r.status AS "Status", decision.note AS "DecisionNote"
            FROM public.workflow_requests r
            JOIN public.staff st ON st.id = r.staff_id AND st.school_id = r.school_id
            LEFT JOIN LATERAL (
                SELECT e.note FROM public.workflow_events e
                WHERE e.request_id = r.id AND e.new_status IN ('approved', 'rejected')
                ORDER BY e.created_at DESC, e.id DESC LIMIT 1
            ) decision ON true
            WHERE r.school_id = {school} AND r.request_type = 'teacher_leave'
              AND r.status IN ('submitted', 'approved', 'rejected', 'completed')
            ORDER BY (r.status = 'submitted') DESC, r.submitted_at DESC NULLS LAST, r.id
            """).ToListAsync(ct));
    }

    [HttpPost("{requestId:guid}/decision")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Decide(Guid requestId, Guid? schoolId, LeaveDecision input, CancellationToken ct)
    {
        var (school, error) = await ResolveSchool(schoolId, PermissionCodes.WorkflowApprove, ct);
        if (error is not null) return error;
        if (input.Decision is not ("approved" or "rejected")) return BadRequest();
        var changed = await Db.Database.ExecuteSqlInterpolatedAsync($"""
            WITH decided AS (
                UPDATE public.workflow_requests r SET status = {input.Decision}, decided_at = now(), updated_at = now()
                WHERE r.id = {requestId} AND r.school_id = {school} AND r.request_type = 'teacher_leave'
                  AND r.status = 'submitted' AND r.requester_id <> {ActorId}
                  AND NOT EXISTS (
                      SELECT 1 FROM public.approval_steps a WHERE a.request_id = r.id
                      AND (a.step_no <> 1 OR a.status <> 'pending'
                           OR a.assigned_role_code IS DISTINCT FROM 'school_management'
                           OR (a.assigned_user_id IS NOT NULL AND a.assigned_user_id <> {ActorId}))
                  )
                RETURNING r.id
            ), step AS (
                INSERT INTO public.approval_steps (request_id, step_no, assigned_role_code, status, acted_by, acted_at, comment)
                SELECT id, 1, 'school_management', {input.Decision}, {ActorId}, now(), {input.Note} FROM decided
                ON CONFLICT (request_id, step_no) DO UPDATE
                SET status = EXCLUDED.status, acted_by = EXCLUDED.acted_by, acted_at = EXCLUDED.acted_at, comment = EXCLUDED.comment
            )
            INSERT INTO public.workflow_events (request_id, actor_id, event_type, old_status, new_status, note)
            SELECT id, {ActorId}, {input.Decision}, 'submitted', {input.Decision}, {input.Note} FROM decided
            """, ct);
        if (changed > 0) return NoContent();
        return await Db.Database.SqlQuery<Guid>($"""
            SELECT id AS "Value" FROM public.workflow_requests
            WHERE id = {requestId} AND school_id = {school} AND request_type = 'teacher_leave'
            """).AnyAsync(ct) ? Conflict() : NotFound();
    }

    public sealed record TeacherLeave(Guid Id, string Subject, string? Description, string TeacherName,
        DateOnly? StartsOn, DateOnly? EndsOn, string Status, string? DecisionNote);
    public sealed record LeaveDecision([Required] string Decision, [StringLength(2000)] string? Note);
}
