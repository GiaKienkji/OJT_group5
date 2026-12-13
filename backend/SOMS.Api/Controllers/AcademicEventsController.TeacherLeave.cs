using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SOMS.Application.Common.Security;

namespace SOMS.Api.Controllers;

public sealed partial class AcademicEventsController
{
    public record TeacherLeaveReview(Guid Id, Guid SchoolId, string SchoolName, string TeacherName, string Subject,
        DateOnly StartsOn, DateOnly? EndsOn);

    [HttpGet("teacher-leave/review-queue")]
    public async Task<IActionResult> TeacherLeaveQueue(CancellationToken ct)
    {
        var schools = await GetSchools(PermissionCodes.WorkflowApprove, ct);
        if (schools.Count == 0) return Forbid();
        var schoolIds = schools.Select(school => school.Id).ToArray();
        return Ok(await Db.Database.SqlQuery<TeacherLeaveReview>($"""
            SELECT w.id AS "Id", w.school_id AS "SchoolId", s.name AS "SchoolName",
                   st.full_name AS "TeacherName", w.subject AS "Subject", w.starts_on AS "StartsOn", w.ends_on AS "EndsOn"
            FROM public.workflow_requests w JOIN public.schools s ON s.id = w.school_id
            JOIN public.staff st ON st.id = w.staff_id AND st.school_id = w.school_id
            WHERE w.school_id = ANY({schoolIds}) AND w.request_type = 'teacher_leave'
              AND w.status IN ('submitted', 'in_review') AND w.starts_on IS NOT NULL
              AND w.requester_id <> {ActorId}
            ORDER BY w.starts_on, w.id
            """).ToListAsync(ct));
    }

    public record TeacherLeaveDecision(string Decision, string? Reason);

    [HttpPost("teacher-leave/{id:guid}/decision")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> DecideTeacherLeave(Guid id, TeacherLeaveDecision input, Guid? schoolId, CancellationToken ct)
    {
        var (school, error) = await ResolveSchool(schoolId, PermissionCodes.WorkflowApprove, ct);
        if (error != null) return error;
        var reason = input.Reason?.Trim();
        if (input.Decision is not ("approved" or "rejected") || reason?.Length > 1000
            || input.Decision == "rejected" && string.IsNullOrEmpty(reason))
            return Problem(statusCode: 400, title: "Chọn quyết định hợp lệ và nhập lý do khi từ chối.");

        return await InTransaction(async () =>
        {
            await LockSchoolSchedule(school, ct);
            var request = (await Db.Database.SqlQuery<TeacherLeaveState>($"""
                SELECT requester_id AS "Requester", status AS "Status"
                FROM public.workflow_requests
                WHERE id = {id} AND school_id = {school} AND request_type = 'teacher_leave'
                FOR UPDATE
                """).ToListAsync(ct)).SingleOrDefault();
            if (request == null) return NotFound();
            if (request.Requester == null || request.Requester == ActorId) return Forbid();
            if (request.Status is not ("submitted" or "in_review"))
                return Problem(statusCode: 409, title: "Đơn nghỉ đã được xử lý.");

            var decidedAt = UtcNow;
            await Db.Database.ExecuteSqlInterpolatedAsync($"""
                UPDATE public.workflow_requests SET status = {input.Decision}, decided_at = {decidedAt} WHERE id = {id};
                INSERT INTO public.workflow_events (request_id, actor_id, event_type, old_status, new_status, note)
                VALUES ({id}, {ActorId}, {input.Decision}, {request.Status}, {input.Decision}, {reason});
                """, ct);
            return Ok(new { id, status = input.Decision });
        }, ct);
    }

    private sealed record TeacherLeaveState(Guid? Requester, string Status);
}
