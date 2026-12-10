using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SOMS.Application.Modules.ParentMeetings.DTOs;
using SOMS.Application.Modules.ParentMeetings.Interfaces;
using SOMS.Application.Modules.ParentPortal.Interfaces;

namespace SOMS.Api.Controllers;

/// <summary>
/// Quản lý thông báo họp phụ huynh và xác nhận tham gia (SOMS-67 / PAR-20, TEA-42–43).
/// </summary>
[ApiController]
[Route("api/parent-meetings")]
[Authorize]
public class ParentMeetingsController : ControllerBase
{
    private static readonly HashSet<string> AllowedModes = new(StringComparer.OrdinalIgnoreCase)
    {
        "in_person", "online", "hybrid"
    };

    private static readonly HashSet<string> AllowedConfirmationStatuses = new(StringComparer.OrdinalIgnoreCase)
    {
        "attending", "declined", "delegated"
    };

    private readonly IParentMeetingService _meetingService;
    private readonly IParentPortalService _parentPortalService;

    public ParentMeetingsController(
        IParentMeetingService meetingService,
        IParentPortalService parentPortalService)
    {
        _meetingService = meetingService;
        _parentPortalService = parentPortalService;
    }

    /// <summary>
    /// POST /api/parent-meetings
    /// GVCN hoặc BGH tạo thông báo họp phụ huynh theo lớp.
    /// </summary>
    [HttpPost]
    [Authorize(Roles = "teacher,academic_affairs,school_management,system_admin")]
    [ProducesResponseType(typeof(ParentMeetingDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public IActionResult CreateMeeting([FromBody] CreateParentMeetingRequest request)
    {
        if (!TryGetAuthenticatedUser(out var teacherUserId))
        {
            return Unauthorized();
        }

        if (request == null ||
            string.IsNullOrWhiteSpace(request.Title) ||
            string.IsNullOrWhiteSpace(request.ClassName) ||
            string.IsNullOrWhiteSpace(request.MeetingDate) ||
            string.IsNullOrWhiteSpace(request.StartTime))
        {
            return BadRequest(new { message = "Vui lòng nhập đầy đủ tiêu đề, lớp, ngày họp và giờ bắt đầu." });
        }

        if (!DateOnly.TryParse(request.MeetingDate.Trim(), out _))
        {
            return BadRequest(new { message = "Định dạng ngày họp không hợp lệ (sử dụng yyyy-MM-dd)." });
        }

        if (!string.IsNullOrWhiteSpace(request.MeetingMode) && !AllowedModes.Contains(request.MeetingMode.Trim()))
        {
            return BadRequest(new { message = "Hình thức họp không hợp lệ (chấp nhận in_person, online, hybrid)." });
        }

        var teacherName = User.FindFirstValue(ClaimTypes.Name) ?? "Giáo viên chủ nhiệm";
        var created = _meetingService.CreateMeeting(teacherUserId, teacherName, request);
        return Created($"/api/parent-meetings/{created.Id}", created);
    }

    /// <summary>
    /// GET /api/parent-meetings/my-class
    /// GVCN xem danh sách thông báo họp phụ huynh thuộc phạm vi mình tạo (BGH/Admin xem tất cả).
    /// </summary>
    [HttpGet("my-class")]
    [Authorize(Roles = "teacher,academic_affairs,school_management,system_admin")]
    [ProducesResponseType(typeof(IReadOnlyList<ParentMeetingDto>), StatusCodes.Status200OK)]
    public IActionResult GetTeacherMeetings()
    {
        if (!TryGetAuthenticatedUser(out var userId))
        {
            return Unauthorized();
        }

        var includeAll = User.IsInRole("system_admin")
            || User.IsInRole("school_management")
            || User.IsInRole("academic_affairs");

        return Ok(_meetingService.GetMeetingsForTeacher(userId, includeAll));
    }

    /// <summary>
    /// GET /api/parent-meetings/parent
    /// Phụ huynh xem danh sách thông báo họp phụ huynh đúng lớp/con em liên kết.
    /// </summary>
    [HttpGet("parent")]
    [Authorize(Roles = "parent,system_admin")]
    [ProducesResponseType(typeof(IReadOnlyList<ParentMeetingDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetParentMeetings(CancellationToken cancellationToken)
    {
        if (!TryGetAuthenticatedUser(out var parentUserId))
        {
            return Unauthorized();
        }

        var linkedChildren = await _parentPortalService.GetLinkedChildrenAsync(parentUserId, cancellationToken);
        var studentIds = linkedChildren.Select(c => c.StudentId).ToList();
        var classNames = linkedChildren
            .Select(c => c.ClassName)
            .Where(c => !string.IsNullOrWhiteSpace(c))
            .ToList();

        var meetings = _meetingService.GetMeetingsForParent(parentUserId, studentIds, classNames);
        return Ok(meetings);
    }

    /// <summary>
    /// POST /api/parent-meetings/{meetingId}/confirm
    /// Phụ huynh xác nhận tham gia họp phụ huynh (upsert theo cuộc họp + phụ huynh + học sinh, không tạo bản ghi trùng).
    /// </summary>
    [HttpPost("{meetingId:guid}/confirm")]
    [Authorize(Roles = "parent,system_admin")]
    [ProducesResponseType(typeof(ParentMeetingConfirmationDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> ConfirmAttendance(
        Guid meetingId,
        [FromBody] ConfirmParentMeetingRequest request,
        CancellationToken cancellationToken)
    {
        if (!TryGetAuthenticatedUser(out var parentUserId))
        {
            return Unauthorized();
        }

        if (request == null || request.StudentId == Guid.Empty)
        {
            return BadRequest(new { message = "Vui lòng chọn học sinh hợp lệ để xác nhận tham gia họp." });
        }

        if (string.IsNullOrWhiteSpace(request.Status) || !AllowedConfirmationStatuses.Contains(request.Status.Trim()))
        {
            return BadRequest(new { message = "Trạng thái xác nhận không hợp lệ (chấp nhận attending, declined, delegated)." });
        }

        var linkedChildren = await _parentPortalService.GetLinkedChildrenAsync(parentUserId, cancellationToken);
        var studentIds = linkedChildren.Select(c => c.StudentId).ToList();
        var classNames = linkedChildren
            .Select(c => c.ClassName)
            .Where(c => !string.IsNullOrWhiteSpace(c))
            .ToList();

        var confirmation = _meetingService.ConfirmAttendance(
            meetingId,
            parentUserId,
            request,
            studentIds,
            classNames,
            out var isOutOfScope);

        if (isOutOfScope)
        {
            return StatusCode(StatusCodes.Status403Forbidden, new
            {
                message = "Bạn không có quyền xác nhận cuộc họp này cho học sinh ngoài phạm vi liên kết."
            });
        }

        if (confirmation == null)
        {
            return NotFound(new { message = "Không tìm thấy thông báo họp phụ huynh." });
        }

        return Ok(confirmation);
    }

    /// <summary>
    /// GET /api/parent-meetings/{meetingId}/confirmations
    /// GVCN xem kết quả xác nhận tham gia của đúng cuộc họp thuộc phạm vi mình phụ trách.
    /// </summary>
    [HttpGet("{meetingId:guid}/confirmations")]
    [Authorize(Roles = "teacher,academic_affairs,school_management,system_admin")]
    [ProducesResponseType(typeof(ParentMeetingConfirmationSummaryDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public IActionResult GetMeetingConfirmations(Guid meetingId)
    {
        if (!TryGetAuthenticatedUser(out var currentUserId))
        {
            return Unauthorized();
        }

        var meeting = _meetingService.GetMeetingById(meetingId);
        if (meeting == null)
        {
            return NotFound(new { message = "Không tìm thấy thông báo họp phụ huynh." });
        }

        var canViewAll = User.IsInRole("system_admin")
            || User.IsInRole("school_management")
            || User.IsInRole("academic_affairs");

        if (!canViewAll && meeting.CreatedByTeacherUserId != currentUserId)
        {
            return StatusCode(StatusCodes.Status403Forbidden, new
            {
                message = "Bạn không có quyền xem kết quả xác nhận cuộc họp của lớp khác."
            });
        }

        var summary = _meetingService.GetConfirmationSummary(meetingId);
        return Ok(summary);
    }

    private bool TryGetAuthenticatedUser(out Guid userId)
    {
        userId = Guid.Empty;
        if (User.Identity?.IsAuthenticated != true) return false;
        var raw = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        return Guid.TryParse(raw, out userId) && userId != Guid.Empty;
    }
}
