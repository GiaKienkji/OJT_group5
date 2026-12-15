using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.StaticFiles;
using Microsoft.EntityFrameworkCore;
using System.Text.RegularExpressions;
using SOMS.Application.Modules.ParentPortal.DTOs;
using SOMS.Infrastructure.Data;

namespace SOMS.Api.Controllers;

public partial class ParentController
{
    private static volatile bool _parentLeaveWorkflowTableEnsured;

    private static async Task EnsureParentLeaveWorkflowTableAsync(SomsDbContext db, CancellationToken ct)
    {
        if (_parentLeaveWorkflowTableEnsured) return;
        await db.Database.ExecuteSqlRawAsync("""
            CREATE TABLE IF NOT EXISTS public.parent_leave_workflow (
                request_id uuid PRIMARY KEY REFERENCES public.workflow_requests(id) ON DELETE CASCADE,
                class_id uuid NOT NULL REFERENCES public.classes(id),
                attachment_name text
            );
            """, ct);
        _parentLeaveWorkflowTableEnsured = true;
    }
    internal static string LeaveUploadDirectory(IWebHostEnvironment env, Guid userId) =>
        Path.Combine(env.ContentRootPath, "private-uploads", "leave-requests", userId.ToString("N"));

    internal static PhysicalFileResult? LeaveFile(IWebHostEnvironment env, Guid owner, string? name)
    {
        if (name is null || !Regex.IsMatch(name, @"\A[0-9]{14}_[a-f0-9]{9}_[a-zA-Z0-9_-]{1,80}\.(pdf|jpe?g|png|webp)\z"))
            return null;
        return DownloadLeaveFile(LeaveUploadDirectory(env, owner), name);
    }

    private static PhysicalFileResult? DownloadLeaveFile(string directory, string name)
    {
        if (!Regex.IsMatch(name, @"\A[0-9]{14}_[a-f0-9]{9}_[a-zA-Z0-9_-]{1,230}\.(pdf|jpe?g|png|webp)\z"))
            return null;
        var path = Path.Combine(directory, name);
        if (!System.IO.File.Exists(path)) return null;
        if (!new FileExtensionContentTypeProvider().TryGetContentType(name, out var contentType))
            contentType = "application/octet-stream";
        return new PhysicalFileResult(path, contentType) { FileDownloadName = name };
    }

    private async Task<IActionResult> SubmitWorkflowLeave(SomsDbContext db, IWebHostEnvironment env, Guid parent,
        CreateParentLeaveRequestDto input, DateOnly start, DateOnly end, CancellationToken ct)
    {
        await EnsureParentLeaveWorkflowTableAsync(db, ct);
        if (input.AttachmentUrl is not null && LeaveFile(env, parent, input.AttachmentUrl) is null)
            return BadRequest(new { message = "Tệp minh chứng không hợp lệ." });

        var id = Guid.NewGuid();
        var affected = await db.Database.ExecuteSqlInterpolatedAsync($"""
            WITH eligible AS (
                SELECT s.id AS student_id, s.school_id, c.id AS class_id
                FROM public.students s
                JOIN public.class_enrollments e ON e.student_id = s.id AND e.status = 'active'
                JOIN public.classes c ON c.id = e.class_id AND c.school_id = s.school_id
                JOIN public.academic_years y ON y.id = c.academic_year_id AND y.school_id = s.school_id AND y.status = 'active'
                JOIN public.schools sc ON sc.id = s.school_id AND sc.status = 'active'
                WHERE s.id = {input.StudentId}
                  AND EXISTS (
                    SELECT 1 FROM public.student_guardians sg
                    JOIN public.guardians g ON g.id = sg.guardian_id AND g.school_id = s.school_id
                    WHERE sg.student_id = s.id AND sg.verified_at IS NOT NULL AND g.user_id = {parent}
                  )
                ORDER BY e.enrolled_on DESC, c.id LIMIT 1
            ), submitted AS (
                INSERT INTO public.workflow_requests
                    (id, school_id, requester_id, request_type, subject, description, student_id, status, submitted_at, starts_on, ends_on)
                SELECT {id}, school_id, {parent}, 'student_leave', 'Đơn xin nghỉ học',
                       {input.Reason.Trim()}, student_id, 'submitted', now(), {start}, {end}
                FROM eligible RETURNING id
            ), details AS (
                INSERT INTO public.parent_leave_workflow (request_id, class_id, attachment_name)
                SELECT submitted.id, eligible.class_id, {input.AttachmentUrl} FROM submitted CROSS JOIN eligible
            ), step AS (
                INSERT INTO public.approval_steps (id, request_id, step_no, assigned_role_code, status)
                SELECT gen_random_uuid(), id, 1, 'teacher', 'pending' FROM submitted
            )
            INSERT INTO public.workflow_events (request_id, actor_id, event_type, new_status)
            SELECT id, {parent}, 'submitted', 'submitted' FROM submitted
            """, ct);

        if (affected == 0)
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "Học sinh cần có lớp đang học và liên kết phụ huynh đã xác minh." });
        var created = (await ReadWorkflowLeaves(db, parent, input.StudentId, ct, id)).SingleOrDefault();
        return created is null ? NotFound() : StatusCode(StatusCodes.Status201Created, created);
    }

    private static async Task<List<ParentLeaveRequestDto>> ReadWorkflowLeaves(SomsDbContext db, Guid parent,
        Guid? student, CancellationToken ct, Guid? requestId = null)
    {
        await EnsureParentLeaveWorkflowTableAsync(db, ct);
        var rows = await db.Database.SqlQuery<WorkflowLeave>($"""
            SELECT r.id AS "Id", r.student_id AS "StudentId", s.full_name AS "StudentName",
                   c.name AS "ClassName", r.starts_on AS "StartsOn", r.ends_on AS "EndsOn",
                   r.description AS "Reason", r.status AS "Status", r.submitted_at AS "SubmittedAt",
                   r.decided_at AS "DecidedAt", decision.note AS "ResponseNote", p.attachment_name AS "AttachmentName"
            FROM public.parent_leave_workflow p
            JOIN public.workflow_requests r ON r.id = p.request_id AND r.request_type = 'student_leave'
            JOIN public.students s ON s.id = r.student_id AND s.school_id = r.school_id
            JOIN public.classes c ON c.id = p.class_id AND c.school_id = r.school_id
            LEFT JOIN LATERAL (
                SELECT e.note FROM public.workflow_events e
                WHERE e.request_id = r.id AND e.new_status IN ('approved', 'rejected')
                ORDER BY e.id DESC LIMIT 1
            ) decision ON true
            WHERE r.requester_id = {parent} AND ({student}::uuid IS NULL OR r.student_id = {student})
              AND ({requestId}::uuid IS NULL OR r.id = {requestId})
              AND EXISTS (
                  SELECT 1 FROM public.student_guardians sg
                  JOIN public.guardians g ON g.id = sg.guardian_id AND g.school_id = r.school_id
                  WHERE sg.student_id = r.student_id AND sg.verified_at IS NOT NULL AND g.user_id = {parent}
              )
            ORDER BY r.submitted_at DESC, r.id
            """).ToListAsync(ct);
        return rows.Select(row => new ParentLeaveRequestDto
        {
            Id = row.Id, StudentId = row.StudentId, StudentName = row.StudentName, ClassName = row.ClassName,
            StartDate = row.StartsOn.ToString("dd/MM/yyyy"), EndDate = row.EndsOn.ToString("dd/MM/yyyy"),
            TotalDays = row.EndsOn.DayNumber - row.StartsOn.DayNumber + 1, Reason = row.Reason,
            Status = row.Status is "submitted" or "in_review" ? "pending" : row.Status,
            StatusTextVi = row.Status switch
            {
                "approved" => "Đã duyệt", "rejected" => "Từ chối", "cancelled" => "Đã hủy", _ => "Chờ GVCN duyệt"
            },
            CreatedAt = row.SubmittedAt.ToString("dd/MM/yyyy HH:mm"),
            ConfirmedAt = row.SubmittedAt.ToString("dd/MM/yyyy HH:mm"), IsConfirmedByParent = true,
            DecidedAt = row.DecidedAt?.ToString("dd/MM/yyyy HH:mm"), ResponseNote = row.ResponseNote,
            AttachmentUrl = row.AttachmentName is null ? null : $"/api/parent/leave-requests/{row.Id}/attachment",
        }).ToList();
    }

    [HttpGet("leave-requests/{id:guid}/attachment")]
    [Authorize(Roles = "parent")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> DownloadWorkflowLeave(Guid id, [FromServices] SomsDbContext db,
        [FromServices] IWebHostEnvironment env, CancellationToken ct)
    {
        if (!TryGetUserId(out var parent)) return Unauthorized();
        await EnsureParentLeaveWorkflowTableAsync(db, ct);
        var name = await db.Database.SqlQuery<string>($"""
            SELECT p.attachment_name AS "Value" FROM public.parent_leave_workflow p
            JOIN public.workflow_requests r ON r.id = p.request_id AND r.request_type = 'student_leave'
            JOIN public.student_guardians sg ON sg.student_id = r.student_id AND sg.verified_at IS NOT NULL
            JOIN public.guardians g ON g.id = sg.guardian_id AND g.school_id = r.school_id AND g.user_id = {parent}
            WHERE p.request_id = {id} AND r.requester_id = {parent} AND p.attachment_name IS NOT NULL
            """).Distinct().SingleOrDefaultAsync(ct);
        Response.Headers.CacheControl = "private, no-store";
        if (name is not null) return (IActionResult?)LeaveFile(env, parent, name) ?? NotFound();

        foreach (var child in await _parentPortalService.GetLinkedChildrenAsync(parent, ct))
        {
            var legacy = (await _parentPortalService.GetLeaveRequestsAsync(parent, child.StudentId, ct))
                .FirstOrDefault(row => row.Id == id);
            var prefix = $"/uploads/leave-requests/{parent:N}/";
            if (legacy?.AttachmentUrl?.StartsWith(prefix, StringComparison.Ordinal) == true)
            {
                var directory = Path.Combine(env.ContentRootPath, "wwwroot", "uploads", "leave-requests", parent.ToString("N"));
                return (IActionResult?)DownloadLeaveFile(directory, legacy.AttachmentUrl[prefix.Length..]) ?? NotFound();
            }
        }
        return NotFound();
    }

    private static string? ProtectLegacyLeaveUrl(string? url, Guid parent, string id)
    {
        if (url?.StartsWith("/uploads/leave-requests/", StringComparison.OrdinalIgnoreCase) != true) return url;
        return url.StartsWith($"/uploads/leave-requests/{parent:N}/", StringComparison.Ordinal)
            ? $"/api/parent/leave-requests/{id}/attachment" : null;
    }

    private async Task<IActionResult?> CancelWorkflowLeave(SomsDbContext db, Guid parent, Guid id, CancellationToken ct)
    {
        await EnsureParentLeaveWorkflowTableAsync(db, ct);
        if (!await db.Database.SqlQuery<Guid>($"""
            SELECT request_id AS "Value" FROM public.parent_leave_workflow WHERE request_id = {id}
            """).AnyAsync(ct)) return null;
        if ((await ReadWorkflowLeaves(db, parent, null, ct, id)).Count == 0) return NotFound();

        var changed = await db.Database.ExecuteSqlInterpolatedAsync($"""
            WITH cancelled AS (
                UPDATE public.workflow_requests r SET status = 'cancelled', updated_at = now()
                WHERE r.id = {id} AND r.requester_id = {parent} AND r.status = 'submitted'
                  AND EXISTS (
                      SELECT 1 FROM public.student_guardians sg
                      JOIN public.guardians g ON g.id = sg.guardian_id AND g.school_id = r.school_id
                      WHERE sg.student_id = r.student_id AND sg.verified_at IS NOT NULL AND g.user_id = {parent}
                  )
                RETURNING r.id
            ), skipped AS (
                UPDATE public.approval_steps step SET status = 'skipped'
                FROM cancelled WHERE step.request_id = cancelled.id AND step.status = 'pending'
            )
            INSERT INTO public.workflow_events (request_id, actor_id, event_type, old_status, new_status)
            SELECT id, {parent}, 'cancelled', 'submitted', 'cancelled' FROM cancelled
            """, ct);
        if (changed == 0) return Conflict(new { message = "Chỉ có thể hủy đơn đang chờ GVCN duyệt." });
        var cancelled = (await ReadWorkflowLeaves(db, parent, null, ct, id)).SingleOrDefault();
        return cancelled is null ? NotFound() : Ok(cancelled);
    }

    private sealed record WorkflowLeave(Guid Id, Guid StudentId, string StudentName, string ClassName, DateOnly StartsOn,
        DateOnly EndsOn, string Reason, string Status, DateTimeOffset SubmittedAt, DateTimeOffset? DecidedAt,
        string? ResponseNote, string? AttachmentName);

    private static ParentUnifiedProcedureDto AsLeaveProcedure(ParentLeaveRequestDto leave) => new()
    {
        Id = leave.Id.ToString(), ProcedureKey = $"leave-{leave.Id}", Category = "leave", CategoryLabel = "Đơn xin nghỉ học",
        Title = $"Xin nghỉ học: {leave.StartDate} – {leave.EndDate}", Description = leave.Reason,
        StudentId = leave.StudentId, StudentName = leave.StudentName, ClassName = leave.ClassName,
        Status = leave.Status, StatusTextVi = leave.StatusTextVi, RequiresParentConfirm = true, IsConfirmedByParent = true,
        ConfirmedAt = leave.ConfirmedAt, ConfirmedBy = "Phụ huynh", AttachmentUrl = leave.AttachmentUrl,
        ResponseNote = leave.ResponseNote, CreatedAtFormatted = leave.CreatedAt,
    };
}
