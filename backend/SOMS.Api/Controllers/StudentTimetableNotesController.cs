using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SOMS.Application.Common.Security;
using SOMS.Application.Modules.StudentPortal.DTOs;
using SOMS.Application.Modules.StudentPortal.Interfaces;

namespace SOMS.Api.Controllers;

[ApiController]
[Route("api/student/timetable-notes")]
[AllowAnonymous]
public class StudentTimetableNotesController : ControllerBase
{
    private readonly IStudentTimetableNoteService _noteService;
    private readonly ILogger<StudentTimetableNotesController> _logger;
    private static readonly Guid DefaultStudentUserId = Guid.Parse("11111111-1111-1111-1111-111111111111");

    public StudentTimetableNotesController(
        IStudentTimetableNoteService noteService,
        ILogger<StudentTimetableNotesController> logger)
    {
        _noteService = noteService;
        _logger = logger;
    }

    private bool TryGetStudentUserId(out Guid userId, out IActionResult? failureResult)
    {
        failureResult = null;

        var claimValue = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                         ?? User.FindFirst("sub")?.Value;

        if (Guid.TryParse(claimValue, out userId))
        {
            // Verify student role if roles exist in identity
            var roles = User.FindAll(ClaimTypes.Role).Select(c => c.Value.ToLowerInvariant()).ToList();
            if (roles.Count > 0 && !roles.Contains(RoleCodes.Student) && !roles.Contains("student"))
            {
                failureResult = StatusCode(StatusCodes.Status403Forbidden, new
                {
                    message = "Chỉ tài khoản học sinh (STUDENT) mới có quyền truy cập chức năng ghi chú cá nhân."
                });
                return false;
            }
            return true;
        }

        // Fallback to default student account in local development
        userId = DefaultStudentUserId;
        return true;
    }

    /// <summary>
    /// Lấy danh sách ghi chú cá nhân của học sinh đang đăng nhập (hỗ trợ lọc theo môn học, ngày, thứ, trạng thái).
    /// </summary>
    [HttpGet]
    [ProducesResponseType(typeof(List<StudentTimetableNoteDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetNotes(
        [FromQuery] string? subject,
        [FromQuery] DateTime? date,
        [FromQuery] int? weekday,
        [FromQuery] string? status,
        CancellationToken ct)
    {
        if (!TryGetStudentUserId(out var userId, out var failure)) return failure!;

        var notes = await _noteService.GetNotesAsync(userId, subject, date, weekday, status, ct);
        return Ok(notes);
    }

    /// <summary>
    /// Lấy danh sách ghi chú gắn với một tiết học cụ thể trong thời khóa biểu.
    /// </summary>
    [HttpGet("by-period")]
    [ProducesResponseType(typeof(List<StudentTimetableNoteDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetNotesByPeriod(
        [FromQuery] int weekday,
        [FromQuery] int periodNo,
        [FromQuery] string? session,
        [FromQuery] DateTime? date,
        CancellationToken ct)
    {
        if (!TryGetStudentUserId(out var userId, out var failure)) return failure!;

        if (weekday < 2 || weekday > 8)
        {
            return BadRequest(new { message = "Thứ trong tuần không hợp lệ (2 - 8)." });
        }

        if (periodNo < 1 || periodNo > 10)
        {
            return BadRequest(new { message = "Số tiết không hợp lệ (1 - 10)." });
        }

        var notes = await _noteService.GetNotesByPeriodAsync(userId, weekday, periodNo, session, date, ct);
        return Ok(notes);
    }

    /// <summary>
    /// Tra cứu chi tiết một ghi chú cá nhân theo Id.
    /// </summary>
    [HttpGet("{id}")]
    [ProducesResponseType(typeof(StudentTimetableNoteDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetNoteById(Guid id, CancellationToken ct)
    {
        if (!TryGetStudentUserId(out var userId, out var failure)) return failure!;

        var note = await _noteService.GetNoteByIdAsync(userId, id, ct);
        if (note == null)
        {
            return NotFound(new { message = "Không tìm thấy ghi chú hoặc bạn không có quyền truy cập ghi chú này." });
        }

        return Ok(note);
    }

    /// <summary>
    /// Tạo ghi chú mới cho tiết học hoặc môn học.
    /// </summary>
    [HttpPost]
    [ProducesResponseType(typeof(StudentTimetableNoteDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> CreateNote(
        [FromBody] CreateStudentTimetableNoteRequest request,
        CancellationToken ct)
    {
        if (!TryGetStudentUserId(out var userId, out var failure)) return failure!;

        if (string.IsNullOrWhiteSpace(request.NoteTitle))
        {
            return BadRequest(new { message = "Tiêu đề ghi chú không được để trống." });
        }

        if (request.NoteTitle.Length > 255)
        {
            return BadRequest(new { message = "Tiêu đề ghi chú không được vượt quá 255 ký tự." });
        }

        if (request.Content?.Length > 5000)
        {
            return BadRequest(new { message = "Nội dung ghi chú không được vượt quá 5000 ký tự." });
        }

        var created = await _noteService.CreateNoteAsync(userId, request, ct);
        return CreatedAtAction(nameof(GetNoteById), new { id = created.Id }, created);
    }

    /// <summary>
    /// Chỉnh sửa tiêu đề, nội dung, thời gian nhắc nhở hoặc trạng thái của ghi chú.
    /// </summary>
    [HttpPut("{id}")]
    [ProducesResponseType(typeof(StudentTimetableNoteDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> UpdateNote(
        Guid id,
        [FromBody] UpdateStudentTimetableNoteRequest request,
        CancellationToken ct)
    {
        if (!TryGetStudentUserId(out var userId, out var failure)) return failure!;

        if (request.NoteTitle != null && string.IsNullOrWhiteSpace(request.NoteTitle))
        {
            return BadRequest(new { message = "Tiêu đề ghi chú không được để trống." });
        }

        if (request.NoteTitle?.Length > 255)
        {
            return BadRequest(new { message = "Tiêu đề ghi chú không được vượt quá 255 ký tự." });
        }

        if (request.Content?.Length > 5000)
        {
            return BadRequest(new { message = "Nội dung ghi chú không được vượt quá 5000 ký tự." });
        }

        var updated = await _noteService.UpdateNoteAsync(userId, id, request, ct);
        if (updated == null)
        {
            return NotFound(new { message = "Không tìm thấy ghi chú hoặc bạn không có quyền chỉnh sửa ghi chú này." });
        }

        return Ok(updated);
    }

    /// <summary>
    /// Cập nhật nhanh trạng thái hoàn thành của ghi chú (pending, in_progress, completed).
    /// </summary>
    [HttpPatch("{id}/status")]
    [ProducesResponseType(typeof(StudentTimetableNoteDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> UpdateNoteStatus(
        Guid id,
        [FromBody] UpdateNoteStatusRequest request,
        CancellationToken ct)
    {
        if (!TryGetStudentUserId(out var userId, out var failure)) return failure!;

        if (string.IsNullOrWhiteSpace(request.Status))
        {
            return BadRequest(new { message = "Trạng thái ghi chú không được để trống." });
        }

        var normalized = request.Status.Trim().ToLower();
        if (normalized != "pending" && normalized != "in_progress" && normalized != "completed")
        {
            return BadRequest(new { message = "Trạng thái không hợp lệ. Chỉ chấp nhận: pending, in_progress, completed." });
        }

        var updated = await _noteService.UpdateNoteStatusAsync(userId, id, normalized, ct);
        if (updated == null)
        {
            return NotFound(new { message = "Không tìm thấy ghi chú hoặc bạn không có quyền chỉnh sửa ghi chú này." });
        }

        return Ok(updated);
    }

    /// <summary>
    /// Xóa vĩnh viễn một ghi chú cá nhân và toàn bộ checklist liên quan.
    /// </summary>
    [HttpDelete("{id}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> DeleteNote(Guid id, CancellationToken ct)
    {
        if (!TryGetStudentUserId(out var userId, out var failure)) return failure!;

        var deleted = await _noteService.DeleteNoteAsync(userId, id, ct);
        if (!deleted)
        {
            return NotFound(new { message = "Không tìm thấy ghi chú hoặc bạn không có quyền xóa ghi chú này." });
        }

        return Ok(new { success = true, message = "Đã xóa ghi chú thành công." });
    }

    /// <summary>
    /// Thêm một mục công việc mới vào Checklist của ghi chú.
    /// </summary>
    [HttpPost("{id}/items")]
    [ProducesResponseType(typeof(StudentTimetableNoteItemDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> AddChecklistItem(
        Guid id,
        [FromBody] CreateNoteItemRequest request,
        CancellationToken ct)
    {
        if (!TryGetStudentUserId(out var userId, out var failure)) return failure!;

        if (string.IsNullOrWhiteSpace(request.Content))
        {
            return BadRequest(new { message = "Nội dung công việc không được để trống." });
        }

        if (request.Content.Length > 500)
        {
            return BadRequest(new { message = "Nội dung công việc không được vượt quá 500 ký tự." });
        }

        var createdItem = await _noteService.AddChecklistItemAsync(userId, id, request, ct);
        if (createdItem == null)
        {
            return NotFound(new { message = "Không tìm thấy ghi chú tương ứng." });
        }

        return StatusCode(StatusCodes.Status201Created, createdItem);
    }

    /// <summary>
    /// Cập nhật trạng thái hoàn thành hoặc sửa nội dung của một mục công việc trong Checklist.
    /// </summary>
    [HttpPut("{id}/items/{itemId}")]
    [ProducesResponseType(typeof(StudentTimetableNoteItemDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> UpdateChecklistItem(
        Guid id,
        Guid itemId,
        [FromBody] UpdateNoteItemRequest request,
        CancellationToken ct)
    {
        if (!TryGetStudentUserId(out var userId, out var failure)) return failure!;

        if (request.Content != null && string.IsNullOrWhiteSpace(request.Content))
        {
            return BadRequest(new { message = "Nội dung công việc không được để trống." });
        }

        if (request.Content?.Length > 500)
        {
            return BadRequest(new { message = "Nội dung công việc không được vượt quá 500 ký tự." });
        }

        var updatedItem = await _noteService.UpdateChecklistItemAsync(userId, id, itemId, request, ct);
        if (updatedItem == null)
        {
            return NotFound(new { message = "Không tìm thấy ghi chú hoặc mục công việc tương ứng." });
        }

        return Ok(updatedItem);
    }

    /// <summary>
    /// Xóa một mục công việc khỏi Checklist của ghi chú.
    /// </summary>
    [HttpDelete("{id}/items/{itemId}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> DeleteChecklistItem(
        Guid id,
        Guid itemId,
        CancellationToken ct)
    {
        if (!TryGetStudentUserId(out var userId, out var failure)) return failure!;

        var deleted = await _noteService.DeleteChecklistItemAsync(userId, id, itemId, ct);
        if (!deleted)
        {
            return NotFound(new { message = "Không tìm thấy ghi chú hoặc mục công việc tương ứng." });
        }

        return Ok(new { success = true, message = "Đã xóa mục công việc khỏi checklist." });
    }
}
