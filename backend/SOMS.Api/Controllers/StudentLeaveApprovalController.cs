using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SOMS.Application.Common.Security;
using SOMS.Infrastructure.Data;

namespace SOMS.Api.Controllers;

[Route("api/approvals/student-leave")]
public sealed class StudentLeaveApprovalController(SomsDbContext db, TimeProvider clock) : AcademicControllerBase(db, clock)
{
    [HttpGet("{requestId:guid}")]
    [ProducesResponseType<StudentLeaveAudit>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetAudit(Guid requestId, Guid? schoolId, CancellationToken ct)
    {
        var (school, error) = await ResolveSchool(schoolId, PermissionCodes.WorkflowApprove, ct);
        if (error is not null) return error;
        var rows = await Db.Database.SqlQuery<AuditRow>($"""
            SELECT r.status AS "Status", e.event_type AS "Action", e.actor_id AS "ActorId",
                   e.old_status AS "OldStatus", e.new_status AS "NewStatus", e.note AS "Note"
            FROM public.workflow_requests r
            JOIN public.parent_leave_workflow p ON p.request_id = r.id
            LEFT JOIN public.workflow_events e ON e.request_id = r.id
            WHERE r.id = {requestId} AND r.school_id = {school} AND r.request_type = 'student_leave'
            ORDER BY e.created_at, e.id
            """).ToListAsync(ct);
        if (rows.Count == 0) return NotFound();
        var events = rows.Where(row => row.Action is not null)
            .Select(row => new LeaveAuditEvent(row.Action!, row.ActorId, row.OldStatus, row.NewStatus, row.Note))
            .ToList();
        return Ok(new StudentLeaveAudit(requestId, rows[0].Status, events));
    }

    private sealed record AuditRow(string Status, string? Action, Guid? ActorId, string? OldStatus, string? NewStatus, string? Note);
    public sealed record StudentLeaveAudit(Guid Id, string Status, List<LeaveAuditEvent> Events);
    public sealed record LeaveAuditEvent(string Action, Guid? ActorId, string? OldStatus, string? NewStatus, string? Note);
}
