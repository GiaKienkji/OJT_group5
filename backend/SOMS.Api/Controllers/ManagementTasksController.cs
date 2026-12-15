using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SOMS.Api.Authorization;
using SOMS.Application.Common.Security;
using SOMS.Application.Modules.Admin.Interfaces;
using SOMS.Application.Modules.Management.DTOs;
using SOMS.Application.Modules.Management.Interfaces;

namespace SOMS.Api.Controllers;

[ApiController]
[Route("api/management/tasks")]
[Authorize]
public class ManagementTasksController : SchoolScopedController
{
    private readonly ITaskManagementService _taskService;
    private readonly IAuditLogService _auditLogService;

    public ManagementTasksController(ITaskManagementService taskService, IAuditLogService auditLogService)
    {
        _taskService = taskService;
        _auditLogService = auditLogService;
    }

    [HttpGet("assignees")]
    [RequirePermission(PermissionCodes.OperationsView)]
    public async Task<IActionResult> Assignees(CancellationToken ct) =>
        Ok(await Staff().Select(m => new { id = m.UserId, name = m.Profile.FullName, role = m.Role.NameVi })
            .Distinct().OrderBy(x => x.name).ToListAsync(ct));

    private IQueryable<SOMS.Domain.Entities.SchoolMembership> Staff()
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow.AddHours(7));
        return Db.SchoolMemberships.Where(m => m.SchoolId == SchoolId && m.Status == "active" &&
            m.Profile.Status == "active" && m.RoleCode != "student" && m.RoleCode != "parent" &&
            (m.ValidFrom == null || m.ValidFrom <= today) && (m.ValidTo == null || m.ValidTo >= today));
    }

    [HttpGet]
    [RequirePermission(PermissionCodes.OperationsView)]
    public async Task<IActionResult> GetTasks([FromQuery] Guid schoolId, [FromQuery] string? status = null, [FromQuery] string? category = null, CancellationToken cancellationToken = default)
    {
        var tasks = await _taskService.GetTasksAsync(schoolId, status, category, cancellationToken);
        return Ok(tasks);
    }

    [HttpGet("{id:guid}")]
    [RequirePermission(PermissionCodes.OperationsView)]
    public async Task<IActionResult> GetTaskById(Guid id, CancellationToken cancellationToken)
    {
        if (!await Db.SchoolTasks.AnyAsync(t => t.Id == id && t.SchoolId == SchoolId, cancellationToken)) return NotFound();
        var task = await _taskService.GetTaskByIdAsync(id, cancellationToken);
        if (task == null) return NotFound(new { message = "Không tìm thấy nhiệm vụ." });
        return Ok(task);
    }

    [HttpPost]
    [RequirePermission(PermissionCodes.WorkflowApprove)]
    public async Task<IActionResult> CreateTask([FromBody] CreateTaskRequest request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.Title))
        {
            return BadRequest(new { message = "Tiêu đề nhiệm vụ không được để trống." });
        }

        var currentUserId = GetCurrentUserId();
        if (currentUserId == null) return Unauthorized();

        if (request.SchoolId != SchoolId) return Forbid();
        if (request.AssigneeIds.Count != 1 || !await Staff().AnyAsync(m => m.UserId == request.AssigneeIds[0], cancellationToken)
            || request.Priority is not ("low" or "medium" or "high" ) || request.Category.Length > 50)
            return BadRequest(new { message = "Người phụ trách hoặc thông tin nhiệm vụ không hợp lệ." });
        var created = await _taskService.CreateTaskAsync(request, currentUserId.Value, cancellationToken);

        await _auditLogService.LogAsync(
            action: "CREATE_TASK",
            entityName: "SchoolTask",
            entityId: created.Id.ToString(),
            details: $"Giao nhiệm vụ: {created.Title}",
            userId: currentUserId,
            schoolId: request.SchoolId,
            cancellationToken: cancellationToken
        );

        return CreatedAtAction(nameof(GetTaskById), new { id = created.Id }, created);
    }

    [HttpPut("{id:guid}/progress")]
    public async Task<IActionResult> UpdateProgress(Guid id, [FromBody] UpdateTaskProgressRequest request, CancellationToken cancellationToken)
    {
        if (!await Db.SchoolTasks.AnyAsync(t => t.Id == id && t.SchoolId == SchoolId, cancellationToken)) return NotFound();
        var currentUserId = GetCurrentUserId();
        if (currentUserId == null) return Unauthorized();

        if (request.ProgressPercent is < 0 or > 100) return BadRequest();
        if (!Grants.Contains(PermissionCodes.WorkflowApprove) &&
            !await Db.SchoolTasks.AnyAsync(t => t.Id == id && t.AssignedTo == ActorId, cancellationToken)) return Forbid();
        var success = await _taskService.UpdateProgressAsync(id, currentUserId.Value, request, cancellationToken);
        if (!success) return BadRequest(new { message = "Không thể cập nhật tiến độ nhiệm vụ." });

        return Ok(new { message = "Cập nhật tiến độ thành công." });
    }

    [HttpPost("{id:guid}/complete")]
    [RequirePermission(PermissionCodes.WorkflowApprove)]
    public async Task<IActionResult> CompleteTask(Guid id, CancellationToken cancellationToken)
    {
        if (!await Db.SchoolTasks.AnyAsync(t => t.Id == id && t.SchoolId == SchoolId, cancellationToken)) return NotFound();
        var success = await _taskService.CompleteTaskAsync(id, cancellationToken);
        if (!success) return NotFound(new { message = "Không tìm thấy nhiệm vụ." });

        return Ok(new { message = "Đã xác nhận hoàn thành nhiệm vụ." });
    }

    private Guid? GetCurrentUserId()
    {
        var sub = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        return Guid.TryParse(sub, out var g) ? g : null;
    }
}

