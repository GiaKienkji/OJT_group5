using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Text.Json;
using SOMS.Api.Authorization;
using SOMS.Application.Common.Security;
using SOMS.Application.Modules.Admin.Interfaces;
using SOMS.Application.Modules.Management.DTOs;
using SOMS.Application.Modules.Management.Interfaces;

namespace SOMS.Api.Controllers;

[ApiController]
[Route("api/approvals")]
[Authorize]
public class ApprovalsController : SchoolScopedController
{
    private readonly IApprovalEngineService _approvalService;
    private readonly IAuditLogService _auditLogService;

    public ApprovalsController(IApprovalEngineService approvalService, IAuditLogService auditLogService)
    {
        _approvalService = approvalService;
        _auditLogService = auditLogService;
    }

    // Dedicated leave, scheduling, assignment and finance workflows have their own decision endpoints.
    private async Task<HashSet<Guid>> Decidable(CancellationToken ct, bool includeGradeChanges = false) =>
        (await Db.Database.SqlQuery<Guid>($"""
            SELECT w.id AS "Value" FROM public.workflow_requests w
            WHERE w.school_id={SchoolId} AND w.requester_id<>{ActorId}
              AND NOT EXISTS (SELECT 1 FROM public.tv1_delegations d WHERE d.request_id=w.id
                  AND d.revoked_at IS NULL AND d.assigned_to<>{ActorId})
              AND (
                (w.status IN ('pending','submitted','in_review') AND w.request_type IN ('other','repair','purchase')
                  AND NOT EXISTS (SELECT 1 FROM public.approval_steps s WHERE s.request_id=w.id))
                OR ({includeGradeChanges} AND w.request_type='grade_change' AND w.status='submitted'
                  AND EXISTS (SELECT 1 FROM public.school_memberships m
                    WHERE m.school_id=w.school_id AND m.user_id={ActorId}
                      AND m.role_code='school_management' AND m.status='active'
                      AND (m.valid_from IS NULL OR m.valid_from <= CURRENT_DATE)
                      AND (m.valid_to IS NULL OR m.valid_to >= CURRENT_DATE))
                  AND EXISTS (SELECT 1 FROM public.approval_steps s
                    WHERE s.request_id=w.id AND s.step_no=1 AND s.status='pending'
                      AND (s.assigned_user_id={ActorId} OR (s.assigned_user_id IS NULL AND s.assigned_role_code='school_management'))))
              )
            """).ToListAsync(ct)).ToHashSet();

    public record DelegateInput(Guid UserId, string Reason);
    public record Delegation(Guid Id, string Name, string Reason, bool CanRevoke);

    [HttpGet("delegations")]
    [RequirePermission(PermissionCodes.WorkflowApprove)]
    public async Task<IActionResult> Delegations(CancellationToken ct)
    {
        var items = await Db.Database.SqlQuery<Delegation>($"""
            SELECT d.request_id AS "Id", p.full_name AS "Name", d.reason AS "Reason", d.assigned_by={ActorId} AS "CanRevoke"
            FROM public.tv1_delegations d JOIN public.workflow_requests w ON w.id=d.request_id
            JOIN public.profiles p ON p.id=d.assigned_to
            WHERE w.school_id={SchoolId} AND d.revoked_at IS NULL AND w.status IN ('submitted','in_review','pending')
            """).ToListAsync(ct);
        var candidates = await Db.SchoolMemberships.Where(m => m.SchoolId == SchoolId && m.UserId != ActorId
            && m.RoleCode == RoleCodes.SchoolManagement && m.Status == "active" && m.Profile.Status == "active"
            && m.Role.RolePermissions.Any(p => p.PermissionCode == PermissionCodes.WorkflowApprove))
            .Select(m => new { id = m.UserId, m.Profile.FullName }).ToListAsync(ct);
        return Ok(new { items, candidates });
    }

    [HttpPut("{id:guid}/delegate")]
    [RequirePermission(PermissionCodes.WorkflowApprove)]
    public async Task<IActionResult> AssignDelegate(Guid id, DelegateInput input, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(input.Reason) || input.UserId == ActorId) return BadRequest();
        await LockRequest(id,ct);
        if (!(await Decidable(ct)).Contains(id)) return Forbid();
        var rows = await Db.Database.ExecuteSqlInterpolatedAsync($"""
            INSERT INTO public.tv1_delegations(request_id,assigned_by,assigned_to,reason)
            SELECT w.id,{ActorId},{input.UserId},{input.Reason} FROM public.workflow_requests w
            JOIN public.school_memberships m ON m.school_id=w.school_id AND m.user_id={input.UserId}
            JOIN public.profiles p ON p.id=m.user_id AND p.status='active'
            JOIN public.role_permissions rp ON rp.role_code=m.role_code AND rp.permission_code={PermissionCodes.WorkflowApprove}
            WHERE w.id={id} AND w.school_id={SchoolId} AND m.status='active' AND m.role_code={RoleCodes.SchoolManagement}
              AND m.user_id<>w.requester_id AND (m.valid_from IS NULL OR m.valid_from<=CURRENT_DATE)
              AND (m.valid_to IS NULL OR m.valid_to>=CURRENT_DATE)
            ON CONFLICT(request_id) DO UPDATE SET assigned_by=excluded.assigned_by, assigned_to=excluded.assigned_to,
              reason=excluded.reason,assigned_at=now(),revoked_at=NULL WHERE tv1_delegations.revoked_at IS NOT NULL
            """,ct);
        return rows == 1 ? Ok(new { id }) : Conflict();
    }

    [HttpDelete("{id:guid}/delegate")]
    [RequirePermission(PermissionCodes.WorkflowApprove)]
    public async Task<IActionResult> RevokeDelegate(Guid id, CancellationToken ct)
    {
        await LockRequest(id,ct);
        var rows = await Db.Database.ExecuteSqlInterpolatedAsync($"""
            UPDATE public.tv1_delegations d SET revoked_at=now() FROM public.workflow_requests w
            WHERE w.id={id} AND w.school_id={SchoolId} AND d.request_id=w.id AND d.assigned_by={ActorId}
              AND d.revoked_at IS NULL AND w.status IN ('pending','submitted','in_review')
            """,ct);
        return rows == 1 ? Ok(new { id }) : NotFound();
    }

    private Task LockRequest(Guid id, CancellationToken ct) =>
        Db.Database.SqlQuery<Guid>($"SELECT id AS \"Value\" FROM public.workflow_requests WHERE id={id} AND school_id={SchoolId} FOR UPDATE").ToListAsync(ct);

    [HttpGet]
    [RequirePermission(PermissionCodes.WorkflowApprove)]
    public async Task<IActionResult> GetApprovalRequests([FromQuery] ApprovalFilter filter, CancellationToken cancellationToken)
    {
        if (filter.SchoolId.HasValue && filter.SchoolId != SchoolId) return Forbid();
        filter.SchoolId = SchoolId;
        var requests = await _approvalService.GetApprovalRequestsAsync(filter, cancellationToken);
        var eligible = await Decidable(cancellationToken, includeGradeChanges: true);
        foreach (var request in requests) request.CanDecide = eligible.Contains(request.Id);
        return Ok(requests);
    }

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetApprovalRequestById(Guid id, CancellationToken cancellationToken)
    {
        if (!await Db.ApprovalRequests.AnyAsync(r => r.SchoolId == SchoolId && r.Id == id &&
            (r.RequesterId == ActorId || Grants.Contains(PermissionCodes.WorkflowApprove)), cancellationToken)) return Forbid();
        var item = await _approvalService.GetApprovalRequestByIdAsync(id, cancellationToken);
        if (item == null) return NotFound(new { message = "Không tìm thấy hồ sơ yêu cầu phê duyệt." });
        return Ok(item);
    }

    [HttpPost]
    [RequirePermission(PermissionCodes.WorkflowSubmit)]
    public async Task<IActionResult> CreateRequest([FromBody] CreateApprovalRequest request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.Title) || string.IsNullOrWhiteSpace(request.RequestType))
        {
            return BadRequest(new { message = "Tiêu đề và loại yêu cầu không được để trống." });
        }

        var currentUserId = GetCurrentUserId();
        if (currentUserId == null) return Unauthorized();

        if (request.SchoolId != SchoolId) return Forbid();
        var created = await _approvalService.CreateRequestAsync(request, currentUserId.Value, cancellationToken);

        await _auditLogService.LogAsync(
            action: "CREATE_APPROVAL_REQUEST",
            entityName: "ApprovalRequest",
            entityId: created.Id.ToString(),
            details: $"Tạo yêu cầu [{created.RequestTypeNameVi}]: {created.Title}",
            userId: currentUserId,
            schoolId: request.SchoolId,
            cancellationToken: cancellationToken
        );

        return CreatedAtAction(nameof(GetApprovalRequestById), new { id = created.Id }, created);
    }

    [HttpPost("{id:guid}/decision")]
    [RequirePermission(PermissionCodes.WorkflowApprove)]
    public async Task<IActionResult> ProcessDecision(Guid id, [FromBody] ApprovalDecisionRequest decision, CancellationToken cancellationToken)
    {
        var currentUserId = GetCurrentUserId();
        if (currentUserId == null) return Unauthorized();

        if (decision.Decision is not ("approved" or "rejected") ||
            decision.Decision == "rejected" && string.IsNullOrWhiteSpace(decision.Note)) return BadRequest();
        if (!await Db.ApprovalRequests.AnyAsync(r => r.SchoolId == SchoolId && r.Id == id && r.RequesterId != ActorId,
            cancellationToken)) return Forbid();
        await LockRequest(id, cancellationToken);
        var isGradeChange = await Db.Database.SqlQuery<Guid>($"""
            SELECT id AS "Value" FROM public.workflow_requests
            WHERE id = {id} AND school_id = {SchoolId} AND request_type = 'grade_change'
            """).AnyAsync(cancellationToken);
        if (!(await Decidable(cancellationToken, includeGradeChanges: isGradeChange)).Contains(id))
            return Conflict(new { message = "Hồ sơ đã xử lý hoặc thuộc quy trình phê duyệt riêng." });
        if (isGradeChange)
            return await DecideGradeChange(id, decision, currentUserId.Value, cancellationToken);
        var success = await _approvalService.ProcessDecisionAsync(id, decision, currentUserId.Value, cancellationToken);
        if (!success) return NotFound(new { message = "Không tìm thấy yêu cầu hoặc đã được xử lý." });

        await _auditLogService.LogAsync(
            action: decision.Decision.Equals("approved", StringComparison.OrdinalIgnoreCase) ? "APPROVE_REQUEST" : "REJECT_REQUEST",
            entityName: "ApprovalRequest",
            entityId: id.ToString(),
            details: $"Quyết định: {decision.Decision}, Ghi chú: {decision.Note}",
            userId: currentUserId,
            schoolId: SchoolId,
            cancellationToken: cancellationToken
        );

        return Ok(new { message = $"Đã xử lý quyết định '{decision.Decision}' thành công." });
    }

    private Guid? GetCurrentUserId()
    {
        var sub = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        return Guid.TryParse(sub, out var g) ? g : null;
    }

    private async Task<IActionResult> DecideGradeChange(Guid id, ApprovalDecisionRequest decision, Guid actor, CancellationToken ct)
    {
        if (decision.Decision is not ("approved" or "rejected")) return BadRequest();
        var requests = await Db.Database.SqlQuery<GradeRequest>($"""
            SELECT w.school_id AS "SchoolId", w.student_id AS "StudentId",
                   w.description AS "Description", w.status AS "Status"
            FROM public.workflow_requests w
            WHERE w.id = {id} AND w.school_id = {SchoolId} AND w.requester_id <> {actor}
              AND w.request_type = 'grade_change'
              AND EXISTS (SELECT 1 FROM public.school_memberships m
                  WHERE m.school_id = w.school_id AND m.user_id = {actor}
                    AND m.role_code = 'school_management' AND m.status = 'active'
                    AND (m.valid_from IS NULL OR m.valid_from <= CURRENT_DATE)
                    AND (m.valid_to IS NULL OR m.valid_to >= CURRENT_DATE))
            FOR UPDATE OF w
            """).ToListAsync(ct);
        var request = requests.SingleOrDefault();
        if (request is null) return NotFound();
        if (request.Status != "submitted") return Conflict();
        if (request.Description is null) return BadRequest();
        JsonDocument json;
        try { json = JsonDocument.Parse(request.Description); }
        catch (JsonException) { return BadRequest("Dữ liệu yêu cầu không hợp lệ."); }
        using var document = json;
        var details = json.RootElement;
        if (details.ValueKind != JsonValueKind.Object
            || !details.TryGetProperty("assessmentId", out var assessment) || assessment.ValueKind != JsonValueKind.String || !assessment.TryGetGuid(out var assessmentId)
            || !details.TryGetProperty("proposedScore", out var score) || score.ValueKind != JsonValueKind.Number || !score.TryGetDecimal(out var proposed))
            return BadRequest("Dữ liệu yêu cầu không hợp lệ.");
        if (decision.Decision == "approved" && (!details.TryGetProperty("originalScore", out var original) || original.ValueKind != JsonValueKind.Number))
            return Conflict("Yêu cầu cũ thiếu điểm gốc. Vui lòng gửi lại.");
        if (decision.Decision == "approved")
        {
            var updated = await Db.Database.ExecuteSqlInterpolatedAsync($"""
                UPDATE public.grades g SET score = {proposed}
                FROM public.assessments a, public.teaching_assignments ta, public.classes c
                WHERE g.assessment_id = a.id AND a.id = {assessmentId}
                  AND ta.id = a.teaching_assignment_id AND c.id = ta.class_id
                  AND c.school_id = {request.SchoolId} AND g.student_id = {request.StudentId}
                  AND a.status = 'locked' AND {proposed} BETWEEN 0 AND a.max_score
                  AND g.score = CAST(CAST({request.Description} AS jsonb) ->> 'originalScore' AS numeric)
                """, ct);
            if (updated != 1) return Conflict("Điểm không còn hợp lệ.");
        }
        var steps = await Db.Database.ExecuteSqlInterpolatedAsync($"""
            UPDATE public.approval_steps SET status = {decision.Decision}, acted_by = {actor},
                acted_at = now(), comment = {decision.Note}
            WHERE request_id = {id} AND status = 'pending' AND step_no = 1
              AND (assigned_user_id = {actor} OR (assigned_user_id IS NULL AND assigned_role_code = 'school_management'))
            """, ct);
        if (steps != 1) return Conflict("Không có bước duyệt phù hợp.");
        await Db.Database.ExecuteSqlInterpolatedAsync($"""
            UPDATE public.workflow_requests SET status = {decision.Decision}, decided_at = now(),
                updated_at = now() WHERE id = {id};
            INSERT INTO public.workflow_events (request_id, actor_id, event_type, old_status, new_status, note)
            VALUES ({id}, {actor}, {decision.Decision}, 'submitted', {decision.Decision},
                COALESCE({decision.Note}::text, '') || ' ' || CAST({request.Description} AS text))
            """, ct);
        return Ok(new { message = "Đã xử lý yêu cầu." });
    }

    private sealed record GradeRequest(Guid SchoolId, Guid? StudentId, string? Description, string Status);
}

