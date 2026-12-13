using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SOMS.Application.Modules.Notifications.DTOs;
using SOMS.Application.Modules.Notifications.Interfaces;

namespace SOMS.Api.Controllers;

/// <summary>
/// Dịch vụ gửi thông báo dùng chung cho các phân hệ SOMS (SOMS-65 / BF07).
/// </summary>
[ApiController]
[Route("api/notifications")]
[Authorize]
public class NotificationsController : ControllerBase
{
    private static readonly HashSet<string> AllowedChannels = new(StringComparer.OrdinalIgnoreCase)
    {
        "in_app", "email", "sms"
    };

    private static readonly HashSet<string> AllowedPriorities = new(StringComparer.OrdinalIgnoreCase)
    {
        "low", "normal", "high", "urgent"
    };

    private static readonly HashSet<string> AllowedTargetRoles = new(StringComparer.OrdinalIgnoreCase)
    {
        "all", "student", "parent", "teacher", "department_head", "academic_affairs", "accountant", "school_management", "facility_manager"
    };

    private readonly ISharedNotificationService _notificationService;

    public NotificationsController(ISharedNotificationService notificationService)
    {
        _notificationService = notificationService;
    }

    /// <summary>
    /// POST /api/notifications/dispatch
    /// Gửi thông báo dùng chung tới người dùng hoặc nhóm vai trò hợp lệ, hỗ trợ mẫu thông báo, đa kênh và chống gửi trùng.
    /// </summary>
    [HttpPost("dispatch")]
    [Authorize(Roles = "system_admin,school_management,academic_affairs,accountant,department_head,teacher")]
    [ProducesResponseType(typeof(DispatchNotificationResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> Dispatch(
        [FromBody] DispatchNotificationRequest request,
        CancellationToken cancellationToken)
    {
        if (!TryGetAuthenticatedUser(out var senderUserId))
        {
            return Unauthorized();
        }

        if (request == null)
        {
            return BadRequest(new { message = "Dữ liệu yêu cầu gửi thông báo không hợp lệ." });
        }

        var hasUserRecipients = request.RecipientUserIds?.Any(id => id != Guid.Empty) == true;
        var hasRoleRecipients = request.RecipientRoles?.Any(r => !string.IsNullOrWhiteSpace(r)) == true;
        if (!hasUserRecipients && !hasRoleRecipients)
        {
            return BadRequest(new { message = "Vui lòng chỉ định ít nhất một người nhận hoặc nhóm người nhận hợp lệ." });
        }

        if (!string.IsNullOrWhiteSpace(request.Priority) && !AllowedPriorities.Contains(request.Priority.Trim()))
        {
            return BadRequest(new { message = "Mức độ ưu tiên không hợp lệ (chấp nhận low, normal, high, urgent)." });
        }

        if (request.Channels != null && request.Channels.Any(c => string.IsNullOrWhiteSpace(c) || !AllowedChannels.Contains(c.Trim())))
        {
            return BadRequest(new { message = "Kênh gửi không hợp lệ (chấp nhận in_app, email, sms)." });
        }

        if (hasRoleRecipients)
        {
            var normalizedRoles = request.RecipientRoles!
                .Where(r => !string.IsNullOrWhiteSpace(r))
                .Select(r => r.Trim().ToLowerInvariant())
                .Distinct()
                .ToList();

            if (normalizedRoles.Any(r => !AllowedTargetRoles.Contains(r)))
            {
                return BadRequest(new { message = "Nhóm vai trò người nhận không hợp lệ." });
            }

            var canBroadcastSchoolWide = User.IsInRole("system_admin")
                || User.IsInRole("school_management")
                || User.IsInRole("academic_affairs");

            var canBroadcastGroup = canBroadcastSchoolWide
                || User.IsInRole("accountant")
                || User.IsInRole("department_head");

            if (normalizedRoles.Contains("all") && !canBroadcastSchoolWide)
            {
                return StatusCode(StatusCodes.Status403Forbidden, new
                {
                    message = "Bạn không có quyền gửi thông báo toàn trường."
                });
            }

            if (!canBroadcastGroup)
            {
                return StatusCode(StatusCodes.Status403Forbidden, new
                {
                    message = "Vai trò hiện tại không có quyền gửi thông báo theo nhóm toàn hệ thống. Vui lòng chọn danh sách người nhận cụ thể."
                });
            }
        }

        if (!string.IsNullOrWhiteSpace(request.TemplateCode))
        {
            var validTemplate = _notificationService.GetTemplates()
                .Any(t => string.Equals(t.Code, request.TemplateCode.Trim(), StringComparison.OrdinalIgnoreCase));
            if (!validTemplate)
            {
                return BadRequest(new { message = $"Không tìm thấy mẫu thông báo '{request.TemplateCode}'." });
            }
        }
        else if (string.IsNullOrWhiteSpace(request.Title) || string.IsNullOrWhiteSpace(request.Content))
        {
            return BadRequest(new { message = "Vui lòng nhập đầy đủ tiêu đề và nội dung hoặc chọn mẫu thông báo hợp lệ." });
        }

        if ((request.Title?.Trim().Length ?? 0) > 300 || (request.Content?.Trim().Length ?? 0) > 10000)
        {
            return BadRequest(new { message = "Tiêu đề hoặc nội dung thông báo vượt quá độ dài cho phép." });
        }

        var senderRole = User.FindFirstValue(ClaimTypes.Role) ?? "unknown";
        var result = await _notificationService.DispatchAsync(senderUserId, senderRole, request, cancellationToken);
        return Ok(result);
    }

    /// <summary>
    /// GET /api/notifications/templates
    /// Danh sách mẫu thông báo dùng chung.
    /// </summary>
    [HttpGet("templates")]
    [Authorize(Roles = "system_admin,school_management,academic_affairs,accountant,department_head,teacher")]
    [ProducesResponseType(typeof(IReadOnlyList<NotificationTemplateDto>), StatusCodes.Status200OK)]
    public IActionResult GetTemplates()
    {
        if (!TryGetAuthenticatedUser(out _)) return Unauthorized();
        return Ok(_notificationService.GetTemplates());
    }

    /// <summary>
    /// GET /api/notifications/channels
    /// Danh sách trạng thái kênh gửi đã cấu hình (tuyệt đối không lộ thông tin bí mật).
    /// </summary>
    [HttpGet("channels")]
    [Authorize(Roles = "system_admin,school_management,academic_affairs,accountant,department_head,teacher")]
    [ProducesResponseType(typeof(IReadOnlyList<NotificationChannelConfigDto>), StatusCodes.Status200OK)]
    public IActionResult GetChannels()
    {
        if (!TryGetAuthenticatedUser(out _)) return Unauthorized();
        return Ok(_notificationService.GetChannelConfigs());
    }

    /// <summary>
    /// GET /api/notifications/logs
    /// Lịch sử kết quả gửi thông báo (người gửi chỉ xem phạm vi của mình, BGH/Giáo vụ/Admin xem toàn trường).
    /// </summary>
    [HttpGet("logs")]
    [Authorize(Roles = "system_admin,school_management,academic_affairs,accountant,department_head,teacher")]
    [ProducesResponseType(typeof(IReadOnlyList<NotificationLogItemDto>), StatusCodes.Status200OK)]
    public IActionResult GetLogs(
        [FromQuery] string? sourceModule,
        [FromQuery] string? status,
        [FromQuery] int limit = 50)
    {
        if (!TryGetAuthenticatedUser(out var currentUserId)) return Unauthorized();

        var canViewAll = User.IsInRole("system_admin")
            || User.IsInRole("school_management")
            || User.IsInRole("academic_affairs");

        var logs = _notificationService.GetLogs(
            senderUserId: canViewAll ? null : currentUserId,
            sourceModule: sourceModule,
            status: status,
            limit: limit);

        return Ok(logs);
    }

    private bool TryGetAuthenticatedUser(out Guid userId)
    {
        userId = Guid.Empty;
        if (User.Identity?.IsAuthenticated != true) return false;
        var raw = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        return Guid.TryParse(raw, out userId) && userId != Guid.Empty;
    }
}
