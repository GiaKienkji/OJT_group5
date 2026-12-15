using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SOMS.Infrastructure.Data;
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
public class ApprovalsController : ControllerBase
{
    private readonly IApprovalEngineService _approvalService;
    private readonly IAuditLogService _auditLogService;
    private readonly SomsDbContext _db;

    public ApprovalsController(IApprovalEngineService approvalService, IAuditLogService auditLogService, SomsDbContext db)
    {
        _approvalService = approvalService;
        _auditLogService = auditLogService;
        _db = db;
    }

    [HttpGet]
    public async Task<IActionResult> GetApprovalRequests([FromQuery] ApprovalFilter filter, CancellationToken cancellationToken)
    {
        var requests = await _approvalService.GetApprovalRequestsAsync(filter, cancellationToken);
        return Ok(requests);
    }

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetApprovalRequestById(Guid id, CancellationToken cancellationToken)
    {
        var item = await _approvalService.GetApprovalRequestByIdAsync(id, cancellationToken);
        if (item == null) return NotFound(new { message = "Không tìm thấy hồ sơ yêu cầu phê duyệt." });
        return Ok(item);
    }

    [HttpPost]
    public async Task<IActionResult> CreateRequest([FromBody] CreateApprovalRequest request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.Title) || string.IsNullOrWhiteSpace(request.RequestType))
        {
            return BadRequest(new { message = "Tiêu đề và loại yêu cầu không được để trống." });
        }

        var currentUserId = GetCurrentUserId();
        if (currentUserId == null) return Unauthorized();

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

        var isGradeChange = await _db.Database.SqlQuery<Guid>($"""
            SELECT id AS "Value" FROM public.workflow_requests
            WHERE id = {id} AND request_type = 'grade_change'
            """).AnyAsync(cancellationToken);
        if (isGradeChange)
            return await _db.Database.CreateExecutionStrategy().ExecuteAsync(
                token => DecideGradeChange(id, decision, currentUserId.Value, token), cancellationToken);

        var success = await _approvalService.ProcessDecisionAsync(id, decision, currentUserId.Value, cancellationToken);
        if (!success) return NotFound(new { message = "Không tìm thấy yêu cầu hoặc đã được xử lý." });

        await _auditLogService.LogAsync(
            action: decision.Decision.Equals("approved", StringComparison.OrdinalIgnoreCase) ? "APPROVE_REQUEST" : "REJECT_REQUEST",
            entityName: "ApprovalRequest",
            entityId: id.ToString(),
            details: $"Quyết định: {decision.Decision}, Ghi chú: {decision.Note}",
            userId: currentUserId,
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
        await using var transaction = await _db.Database.BeginTransactionAsync(ct);
        var requests = await _db.Database.SqlQuery<GradeRequest>($"""
            SELECT w.school_id AS "SchoolId", w.student_id AS "StudentId",
                   w.description AS "Description", w.status AS "Status"
            FROM public.workflow_requests w
            WHERE w.id = {id} AND w.request_type = 'grade_change'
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
            var updated = await _db.Database.ExecuteSqlInterpolatedAsync($"""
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
        var steps = await _db.Database.ExecuteSqlInterpolatedAsync($"""
            UPDATE public.approval_steps SET status = {decision.Decision}, acted_by = {actor},
                acted_at = now(), comment = {decision.Note}
            WHERE request_id = {id} AND status = 'pending' AND step_no = 1
              AND (assigned_user_id = {actor} OR (assigned_user_id IS NULL AND assigned_role_code = 'school_management'))
            """, ct);
        if (steps != 1) return Conflict("Không có bước duyệt phù hợp.");
        await _db.Database.ExecuteSqlInterpolatedAsync($"""
            UPDATE public.workflow_requests SET status = {decision.Decision}, decided_at = now(),
                updated_at = now() WHERE id = {id};
            INSERT INTO public.workflow_events (request_id, actor_id, event_type, old_status, new_status, note)
            VALUES ({id}, {actor}, {decision.Decision}, 'submitted', {decision.Decision},
                COALESCE({decision.Note}::text, '') || ' ' || CAST({request.Description} AS text))
            """, ct);
        await transaction.CommitAsync(ct);
        return Ok(new { message = "Đã xử lý yêu cầu." });
    }

    private sealed record GradeRequest(Guid SchoolId, Guid? StudentId, string? Description, string Status);
}

