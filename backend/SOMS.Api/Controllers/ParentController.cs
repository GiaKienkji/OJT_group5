using System.Collections.Concurrent;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text.Json;
using System.Threading.Channels;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SOMS.Infrastructure.Data;
using SOMS.Application.Modules.ParentPortal.DTOs;
using SOMS.Application.Modules.ParentPortal.Interfaces;
using SOMS.Application.Modules.StudentPortal.DTOs;
using SOMS.Application.Modules.StudentPortal.Interfaces;

namespace SOMS.Api.Controllers;

[ApiController]
[Route("api/parent")]
[Authorize]
public partial class ParentController : ControllerBase
{
    private readonly IParentPortalService _parentPortalService;
    private readonly IStudentPortalService _studentPortalService;
    private readonly ILogger<ParentController> _logger;
    private static readonly ConcurrentDictionary<Guid, (Guid? UserId, Channel<string> Channel)> _sseClients = new();

    public static void BroadcastParentEvent(Guid? targetUserId, string type, string title, string message, string route = "/parent/announcements")
    {
        var payload = JsonSerializer.Serialize(new { type, title, message, route, timestamp = DateTime.Now.ToString("HH:mm:ss") });
        foreach (var kv in _sseClients)
        {
            var clientUserId = kv.Value.UserId;
            if (targetUserId == null || clientUserId == null || clientUserId == targetUserId)
            {
                kv.Value.Channel.Writer.TryWrite(payload);
            }
        }
    }

    public ParentController(
        IParentPortalService parentPortalService,
        IStudentPortalService studentPortalService,
        ILogger<ParentController> logger)
    {
        _parentPortalService = parentPortalService;
        _studentPortalService = studentPortalService;
        _logger = logger;
    }

    private bool TryGetUserId(out Guid userId)
    {
        var claimValue = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                         ?? User.FindFirst("sub")?.Value;
        if (Guid.TryParse(claimValue, out userId))
        {
            return true;
        }

        userId = Guid.Empty;
        return false;
    }

    private bool IsStaffRole()
    {
        var staffRoles = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
        {
            "teacher", "academic_affairs", "school_management", "system_admin", "accountant"
        };
        return User.FindAll(ClaimTypes.Role).Any(c => staffRoles.Contains(c.Value));
    }

    private static Guid? TryExtractUserIdFromAccessToken(string? accessToken)
    {
        if (string.IsNullOrWhiteSpace(accessToken)) return null;
        try
        {
            var handler = new JwtSecurityTokenHandler();
            if (!handler.CanReadToken(accessToken)) return null;
            var jwt = handler.ReadJwtToken(accessToken);
            var sub = jwt.Claims.FirstOrDefault(c => c.Type == ClaimTypes.NameIdentifier || c.Type == "nameid" || c.Type == "sub")?.Value;
            return Guid.TryParse(sub, out var uid) ? uid : null;
        }
        catch
        {
            return null;
        }
    }

    /// <summary>
    /// GET /api/parent/dashboard
    /// Lấy toàn bộ dữ liệu tổng quan cho giao diện Dashboard của phụ huynh.
    /// </summary>
    [HttpGet("dashboard")]
    [Authorize(Roles = "parent,system_admin")]
    [ProducesResponseType(typeof(ParentDashboardSummaryDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetDashboardSummary([FromQuery] Guid? studentId, CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        if (studentId.HasValue && !await IsChildLinkedToParentAsync(userId, studentId.Value, cancellationToken))
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "Bạn không có quyền truy cập dữ liệu của học sinh này." });
        }

        var summary = await _parentPortalService.GetDashboardSummaryAsync(userId, studentId, cancellationToken);
        return Ok(summary);
    }

    /// <summary>
    /// GET /api/parent/me
    /// Lấy thông tin hồ sơ của phụ huynh đang đăng nhập.
    /// </summary>
    [HttpGet("me")]
    [Authorize(Roles = "parent,system_admin")]
    [ProducesResponseType(typeof(ParentProfileDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetProfile(CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        var profile = await _parentPortalService.GetProfileAsync(userId, cancellationToken);
        if (profile == null) return NotFound(new { message = "Không tìm thấy hồ sơ phụ huynh." });
        return Ok(profile);
    }

    /// <summary>
    /// GET /api/parent/children
    /// Danh sách học sinh (con em) được liên kết với phụ huynh.
    /// </summary>
    [HttpGet("children")]
    [Authorize(Roles = "parent,system_admin")]
    [ProducesResponseType(typeof(List<LinkedChildDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetChildren(CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        var children = await _parentPortalService.GetLinkedChildrenAsync(userId, cancellationToken);
        return Ok(children);
    }

    /// <summary>
    /// GET /api/parent/children/{studentId}
    /// Thông tin hồ sơ chi tiết của con em (read-only).
    /// </summary>
    [HttpGet("children/{studentId:guid}")]
    [Authorize(Roles = "parent,system_admin")]
    [ProducesResponseType(typeof(ChildProfileDetailDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetChildDetail(Guid studentId, CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        if (!await IsChildLinkedToParentAsync(userId, studentId, cancellationToken))
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "Bạn không có quyền truy cập hồ sơ học sinh này." });

        var detail = await _parentPortalService.GetChildDetailAsync(userId, studentId, cancellationToken);
        if (detail == null) return NotFound(new { message = "Không tìm thấy hồ sơ học sinh." });
        return Ok(detail);
    }

    /// <summary>
    /// GET /api/parent/children/{studentId}/timetable
    /// Thời khóa biểu của học sinh theo ngày hoặc tuần.
    /// </summary>
    [HttpGet("children/{studentId:guid}/timetable")]
    [Authorize(Roles = "parent,system_admin")]
    [ProducesResponseType(typeof(List<ChildTimetableItemDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetChildTimetable(Guid studentId, [FromQuery] int? weekday, CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        if (weekday.HasValue && (weekday.Value < 2 || weekday.Value > 8))
        {
            return BadRequest(new { message = "Thứ trong tuần không hợp lệ (chỉ chấp nhận từ 2 đến 8)." });
        }
        if (!await IsChildLinkedToParentAsync(userId, studentId, cancellationToken))
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "Bạn không có quyền xem thời khóa biểu của học sinh này." });

        var timetable = await _parentPortalService.GetChildTimetableAsync(userId, studentId, weekday, cancellationToken);
        return Ok(timetable);
    }

    private static bool IsValidSemesterFilter(string? semester)
    {
        if (string.IsNullOrWhiteSpace(semester)) return true;
        var normalized = semester.Trim().ToLowerInvariant();
        return normalized is "học kỳ i" or "học kỳ ii" or "học kỳ 1" or "học kỳ 2"
            or "hk1" or "hk2" or "hk i" or "hk ii" or "1" or "2" or "cả năm" or "all";
    }

    /// <summary>
    /// GET /api/parent/children/{studentId}/grades
    /// Kết quả học tập và bảng điểm thành phần của con em.
    /// </summary>
    [HttpGet("children/{studentId:guid}/grades")]
    [Authorize(Roles = "parent,system_admin")]
    [ProducesResponseType(typeof(ChildGradesSummaryDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetChildGrades(Guid studentId, [FromQuery] string? semester, [FromQuery] string? academicYear, CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        if (!IsValidSemesterFilter(semester))
        {
            return BadRequest(new { message = "Bộ lọc học kỳ không hợp lệ (chấp nhận Học kỳ I, Học kỳ II, Cả năm)." });
        }
        if (!await IsChildLinkedToParentAsync(userId, studentId, cancellationToken))
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "Bạn không có quyền xem bảng điểm của học sinh này." });

        var grades = await _parentPortalService.GetChildGradesAsync(userId, studentId, semester?.Trim(), academicYear?.Trim(), cancellationToken);
        return Ok(grades);
    }

    private static readonly ConcurrentDictionary<string, DateTimeOffset> _sentAbsenceAlertKeys = new(StringComparer.OrdinalIgnoreCase);

    public sealed class AbsenceAlertEventInput
    {
        public Guid TargetParentUserId { get; set; }
        public Guid StudentId { get; set; }
        public string SessionDate { get; set; } = string.Empty;
        public string Status { get; set; } = "absent_unexcused";
        public string? Note { get; set; }
    }

    /// <summary>
    /// GET /api/parent/children/{studentId}/attendance
    /// Thống kê chuyên cần và lịch sử điểm danh của con em.
    /// </summary>
    [HttpGet("children/{studentId:guid}/attendance")]
    [Authorize(Roles = "parent,system_admin")]
    [ProducesResponseType(typeof(ChildAttendanceSummaryDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetChildAttendance(Guid studentId, [FromQuery] string? semester, CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        if (!IsValidSemesterFilter(semester))
        {
            return BadRequest(new { message = "Bộ lọc học kỳ không hợp lệ (chấp nhận Học kỳ I, Học kỳ II, Cả năm)." });
        }
        if (!await IsChildLinkedToParentAsync(userId, studentId, cancellationToken))
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "Bạn không có quyền xem điểm danh của học sinh này." });

        var attendance = await _parentPortalService.GetChildAttendanceAsync(userId, studentId, semester?.Trim(), cancellationToken);
        return Ok(attendance);
    }

    /// <summary>
    /// POST /api/parent/attendance/absence-alert
    /// Tiếp nhận sự kiện vắng học để gửi cảnh báo đến đúng phụ huynh liên kết hợp lệ và chống gửi trùng.
    /// </summary>
    [HttpPost("attendance/absence-alert")]
    [Authorize(Roles = "teacher,academic_affairs,school_management,system_admin")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> DispatchAbsenceAlert([FromBody] AbsenceAlertEventInput? input, CancellationToken cancellationToken)
    {
        if (input == null || input.TargetParentUserId == Guid.Empty || input.StudentId == Guid.Empty || string.IsNullOrWhiteSpace(input.SessionDate))
        {
            return BadRequest(new { message = "Thiếu thông tin phụ huynh, học sinh hoặc ngày vắng học." });
        }

        var normalizedStatus = input.Status?.Trim().ToLowerInvariant() ?? string.Empty;
        if (normalizedStatus is not ("absent_unexcused" or "absent_excused" or "late"))
        {
            return BadRequest(new { message = "Trạng thái cảnh báo không hợp lệ (chấp nhận absent_unexcused, absent_excused, late)." });
        }

        if (!await IsChildLinkedToParentAsync(input.TargetParentUserId, input.StudentId, cancellationToken))
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "Phụ huynh không thuộc liên kết hợp lệ với học sinh này." });
        }

        var dedupKey = $"{input.TargetParentUserId:N}:{input.StudentId:N}:{input.SessionDate.Trim()}:{normalizedStatus}";
        if (!_sentAbsenceAlertKeys.TryAdd(dedupKey, DateTimeOffset.UtcNow))
        {
            return Ok(new { sent = false, deduplicated = true, message = "Cảnh báo cho buổi học này đã được gửi trước đó." });
        }

        var title = normalizedStatus == "late" ? "Cảnh báo đi học muộn" : "Cảnh báo vắng học";
        var body = string.IsNullOrWhiteSpace(input.Note)
            ? $"Học sinh được ghi nhận trạng thái {normalizedStatus} ngày {input.SessionDate.Trim()}."
            : $"Ngày {input.SessionDate.Trim()}: {input.Note.Trim()}";

        BroadcastParentEvent(input.TargetParentUserId, "attendance_alert", title, body, "/parent/attendance");
        return Ok(new { sent = true, deduplicated = false, targetParentUserId = input.TargetParentUserId });
    }

    /// <summary>
    /// GET /api/parent/children/{studentId}/exams
    /// Lịch thi và kiểm tra định kỳ của con em.
    /// </summary>
    [HttpGet("children/{studentId:guid}/exams")]
    [Authorize(Roles = "parent,system_admin")]
    [ProducesResponseType(typeof(List<ChildExamItemDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetChildExams(Guid studentId, CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        if (!await IsChildLinkedToParentAsync(userId, studentId, cancellationToken))
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "Bạn không có quyền xem lịch thi của học sinh này." });

        var exams = await _parentPortalService.GetChildExamsAsync(userId, studentId, cancellationToken);
        return Ok(exams);
    }

    /// <summary>
    /// GET /api/parent/children/{studentId}/fees
    /// Thông tin học phí, công nợ và biên lai của con em.
    /// </summary>
    [HttpGet("children/{studentId:guid}/fees")]
    [Authorize(Roles = "parent,system_admin")]
    [ProducesResponseType(typeof(ChildFeeSummaryDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetChildFees(
        Guid studentId,
        [FromQuery] string? academicYear,
        [FromQuery] string? semester,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        if (!await CanViewChildFinanceAsync(userId, studentId, cancellationToken))
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "Bạn không có quyền xem học phí của học sinh này." });

        var fees = await _parentPortalService.GetChildFeesAsync(userId, studentId, academicYear, semester, cancellationToken);
        return Ok(fees);
    }

    /// <summary>
    /// GET /api/parent/children/{studentId}/fees/receipts/{receiptCode}/print
    /// Xuất bản in biên lai điện tử chuẩn Thông tư 78/2021/TT-BTC cho phụ huynh.
    /// </summary>
    [HttpGet("children/{studentId:guid}/fees/receipts/{receiptCode}/print")]
    [Authorize(Roles = "parent,system_admin")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> PrintChildReceipt(
        Guid studentId,
        string receiptCode,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        if (!await CanViewChildFinanceAsync(userId, studentId, cancellationToken)) return Forbid();
        try
        {
            var html = await _parentPortalService.GenerateChildReceiptPrintHtmlAsync(userId, studentId, receiptCode, cancellationToken);
            return Content(html, "text/html; charset=utf-8");
        }
        catch (KeyNotFoundException) { return NotFound(); }
    }

    private async Task<bool> CanViewChildFinanceAsync(Guid userId, Guid studentId, CancellationToken ct) =>
        (await _parentPortalService.GetLinkedChildrenAsync(userId, ct)).Any(c => c.StudentId == studentId && c.CanViewFinance);

    private async Task<bool> IsChildLinkedToParentAsync(Guid parentUserId, Guid studentId, CancellationToken ct)
    {
        var children = await _parentPortalService.GetLinkedChildrenAsync(parentUserId, ct);
        return children.Any(c => c.StudentId == studentId);
    }

    /// <summary>
    /// POST /api/parent/children/{studentId}/fees/create-payment
    /// Tạo phiên thanh toán VietQR Napas 24/7 động cho 1 hoặc nhiều khoản thu của con.
    /// </summary>
    [HttpPost("children/{studentId:guid}/fees/create-payment")]
    [Authorize(Roles = "parent,system_admin")]
    [ProducesResponseType(typeof(CreatePaymentResponseDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> CreateChildPayment(
        Guid studentId,
        [FromBody] CreatePaymentRequestDto request,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        if (request == null) return BadRequest(new { message = "Dữ liệu yêu cầu thanh toán không hợp lệ." });
        if (!await CanViewChildFinanceAsync(userId, studentId, cancellationToken))
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "Bạn không có quyền tạo thanh toán cho học sinh này." });
        }

        try
        {
            var response = await _studentPortalService.CreatePaymentAsync(studentId, request, cancellationToken, payerId: userId);
            return Ok(response);
        }
        catch (ArgumentException ex) { return BadRequest(new { message = ex.Message }); }
        catch (KeyNotFoundException ex) { return NotFound(new { message = ex.Message }); }
        catch (InvalidOperationException ex) { return Conflict(new { message = ex.Message }); }
    }

    /// <summary>
    /// GET /api/parent/children/{studentId}/fees/payment-status/{transactionId}
    /// Kiểm tra trạng thái giao dịch thanh toán (Real-time polling).
    /// </summary>
    [HttpGet("children/{studentId:guid}/fees/payment-status/{transactionId:guid}")]
    [Authorize(Roles = "parent,system_admin")]
    [ProducesResponseType(typeof(PaymentStatusResponseDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetChildPaymentStatus(
        Guid studentId,
        Guid transactionId,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        if (!await CanViewChildFinanceAsync(userId, studentId, cancellationToken))
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "Bạn không có quyền xem giao dịch của học sinh này." });
        }

        var status = await _studentPortalService.GetPaymentStatusAsync(studentId, transactionId, cancellationToken);
        if (status == null)
        {
            return NotFound(new { message = "Không tìm thấy giao dịch thanh toán." });
        }
        return Ok(status);
    }

    /// <summary>
    /// POST /api/parent/children/{studentId}/fees/simulate-confirm/{transactionId}
    /// Mô phỏng đối soát & gạch nợ tự động (chỉ Kế toán / BGH / Quản trị, không cho cổng phụ huynh tự sửa giao dịch).
    /// </summary>
    [HttpPost("children/{studentId:guid}/fees/simulate-confirm/{transactionId:guid}")]
    [Authorize(Roles = "accountant,school_management,system_admin")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> SimulateConfirmChildPayment(
        Guid studentId,
        Guid transactionId,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        if (!HttpContext.RequestServices.GetRequiredService<IWebHostEnvironment>().IsDevelopment()) return Forbid();

        var payOsClient = HttpContext.RequestServices.GetService<SOMS.Application.Common.Interfaces.IPayOsClient>();
        if (payOsClient != null && payOsClient.IsConfigured)
        {
            return StatusCode(StatusCodes.Status403Forbidden, new
            {
                success = false,
                message = "Hệ thống đang chạy thanh toán thật PayOS, không cho phép mô phỏng gạch nợ."
            });
        }

        var status = await _studentPortalService.GetPaymentStatusAsync(studentId, transactionId, cancellationToken);
        if (status == null)
        {
            return NotFound(new { message = "Giao dịch không tồn tại." });
        }

        var webhookDto = new PaymentWebhookDto
        {
            OrderCode = status.OrderCode,
            Amount = status.Amount,
            Description = $"SOMS{status.OrderCode}",
            Reference = $"FT-PAR-{DateTime.UtcNow:yyyyMMddHHmmss}"
        };

        var ok = await _studentPortalService.ProcessPaymentWebhookAsync(webhookDto, cancellationToken);
        if (ok)
        {
            BroadcastParentEvent(userId, "payment_completed", "Thanh toán học phí thành công", $"Giao dịch đơn {status.OrderCode} đã được đối soát & xuất biên lai.", "/parent/fees");
            StudentController.BroadcastStudentEvent(studentId, "payment_completed", "Phụ huynh đã thanh toán học phí", $"Giao dịch đơn {status.OrderCode} đã được gạch nợ & phát hành biên lai.", "/student/fees");
        }
        return Ok(new { success = ok, orderCode = status.OrderCode });
    }

    /// <summary>
    /// GET /api/parent/children/{studentId}/fees/exemptions
    /// Danh sách hồ sơ đề nghị miễn giảm / gia hạn học phí của con em (liên thông Phòng Kế toán).
    /// </summary>
    [HttpGet("children/{studentId:guid}/fees/exemptions")]
    [Authorize(Roles = "parent,system_admin")]
    [ProducesResponseType(typeof(List<StudentFeeExemptionRequestDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetChildFeeExemptions(
        Guid studentId,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        if (!await CanViewChildFinanceAsync(userId, studentId, cancellationToken))
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "Bạn không có quyền xem hồ sơ miễn giảm của học sinh này." });

        var list = await _studentPortalService.GetFeeExemptionsAsync(studentId, cancellationToken);
        return Ok(list);
    }

    /// <summary>
    /// POST /api/parent/children/{studentId}/fees/exemptions/upload
    /// Tải lên tệp minh chứng (PDF, JPG, PNG, tối đa 5MB) cho hồ sơ miễn giảm / gia hạn.
    /// </summary>
    [HttpPost("children/{studentId:guid}/fees/exemptions/upload")]
    [Authorize(Roles = "parent,system_admin")]
    [RequestSizeLimit(5 * 1024 * 1024)]
    public async Task<IActionResult> UploadChildFeeExemptionAttachment(
        Guid studentId,
        IFormFile file,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        if (!await CanViewChildFinanceAsync(userId, studentId, cancellationToken))
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "Bạn không có quyền tải minh chứng cho học sinh này." });

        if (file == null || file.Length == 0)
        {
            return BadRequest(new { message = "Vui lòng chọn tệp minh chứng hợp lệ." });
        }

        const long maxFileSize = 5 * 1024 * 1024;
        if (file.Length > maxFileSize)
        {
            return BadRequest(new { message = "Kích thước tệp vượt quá giới hạn 5 MB." });
        }

        var ext = Path.GetExtension(file.FileName)?.ToLowerInvariant() ?? string.Empty;
        var allowedExts = new HashSet<string> { ".pdf", ".jpg", ".jpeg", ".png" };
        if (!allowedExts.Contains(ext))
        {
            return BadRequest(new { message = "Chỉ hỗ trợ định dạng tệp PDF, JPG hoặc PNG." });
        }

        var env = HttpContext.RequestServices.GetRequiredService<IWebHostEnvironment>();
        var folderName = studentId.ToString("N");
        var uploadDir = Path.Combine(env.ContentRootPath, "wwwroot", "uploads", "exemptions", folderName);
        Directory.CreateDirectory(uploadDir);

        var originalFileName = Path.GetFileName(file.FileName);
        var safeBaseName = System.Text.RegularExpressions.Regex.Replace(
            Path.GetFileNameWithoutExtension(originalFileName),
            @"[^a-zA-Z0-9_\-]",
            "_");
        if (string.IsNullOrWhiteSpace(safeBaseName)) safeBaseName = "minh_chung";
        var storedFileName = $"{Guid.NewGuid():N}_{safeBaseName}{ext}";
        var fullPath = Path.Combine(uploadDir, storedFileName);

        await using (var stream = new FileStream(fullPath, FileMode.Create))
        {
            await file.CopyToAsync(stream, cancellationToken);
        }

        var attachmentUrl = $"/uploads/exemptions/{folderName}/{storedFileName}";
        return Ok(new
        {
            attachmentUrl,
            attachmentFileName = originalFileName,
            size = file.Length
        });
    }

    /// <summary>
    /// POST /api/parent/children/{studentId}/fees/exemptions
    /// Gửi hồ sơ đề nghị miễn giảm học phí / gia hạn đóng phí tới Phòng Kế toán.
    /// </summary>
    [HttpPost("children/{studentId:guid}/fees/exemptions")]
    [Authorize(Roles = "parent,system_admin")]
    [ProducesResponseType(typeof(StudentFeeExemptionRequestDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> CreateChildFeeExemption(
        Guid studentId,
        [FromBody] CreateFeeExemptionRequestInput input,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        if (input == null) return BadRequest(new { message = "Dữ liệu hồ sơ miễn giảm không hợp lệ." });
        if (!await CanViewChildFinanceAsync(userId, studentId, cancellationToken))
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "Bạn không có quyền gửi hồ sơ miễn giảm cho học sinh này." });

        try
        {
            var result = await _studentPortalService.CreateFeeExemptionAsync(studentId, input, cancellationToken);
            return Ok(result);
        }
        catch (ArgumentException ex) { return BadRequest(new { message = ex.Message }); }
        catch (KeyNotFoundException ex) { return NotFound(new { message = ex.Message }); }
    }

    /// <summary>
    /// GET /api/parent/fees/family-overview
    /// Tổng hợp công nợ học phí của tất cả các con trong gia đình.
    /// </summary>
    [HttpGet("fees/family-overview")]
    [Authorize(Roles = "parent,system_admin")]
    [ProducesResponseType(typeof(FamilyFeeOverviewDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetFamilyFeeOverview(
        [FromQuery] string? academicYear,
        [FromQuery] string? semester,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        var overview = await _parentPortalService.GetFamilyFeeOverviewAsync(userId, academicYear, semester, cancellationToken);
        return Ok(overview);
    }

    /// <summary>
    /// GET /api/parent/children/{studentId}/fees/transactions
    /// Lịch sử giao dịch thanh toán chi tiết (bao gồm chờ đối soát, hết hạn, thành công).
    /// </summary>
    [HttpGet("children/{studentId:guid}/fees/transactions")]
    [Authorize(Roles = "parent,system_admin")]
    [ProducesResponseType(typeof(List<ParentPaymentTransactionDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetChildPaymentTransactions(
        Guid studentId,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        if (!await CanViewChildFinanceAsync(userId, studentId, cancellationToken))
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "Bạn không có quyền xem giao dịch của học sinh này." });

        var list = await _parentPortalService.GetChildPaymentTransactionsAsync(userId, studentId, cancellationToken);
        return Ok(list);
    }

    /// <summary>
    /// GET /api/parent/children/{studentId}/fees/notifications
    /// Danh sách nhắc hạn đóng phí & thông báo duyệt miễn giảm tự động cho phụ huynh.
    /// </summary>
    [HttpGet("children/{studentId:guid}/fees/notifications")]
    [Authorize(Roles = "parent,system_admin")]
    [ProducesResponseType(typeof(List<ParentFeeNotificationDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetChildFeeNotifications(
        Guid studentId,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        if (!await CanViewChildFinanceAsync(userId, studentId, cancellationToken))
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "Bạn không có quyền xem thông báo học phí của học sinh này." });

        var list = await _parentPortalService.GetChildFeeNotificationsAsync(userId, studentId, cancellationToken);
        return Ok(list);
    }

    /// <summary>
    /// GET /api/parent/children/{studentId}/fees/export
    /// Xuất bảng kê khoản thu ra file CSV (mở trực tiếp bằng Excel).
    /// </summary>
    [HttpGet("children/{studentId:guid}/fees/export")]
    [Authorize(Roles = "parent,system_admin")]
    public async Task<IActionResult> ExportChildFeesCsv(
        Guid studentId,
        [FromQuery] string? academicYear,
        [FromQuery] string? semester,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        if (!await CanViewChildFinanceAsync(userId, studentId, cancellationToken))
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "Bạn không có quyền xuất bảng kê của học sinh này." });

        var (content, fileName) = await _parentPortalService.ExportChildFeesCsvAsync(userId, studentId, academicYear, semester, cancellationToken);
        return File(content, "text/csv; charset=utf-8", fileName);
    }

    /// <summary>
    /// POST /api/parent/fees/webhook
    /// Webhook IPN an toàn (HMAC-SHA256) nhận biến động số dư từ cổng thanh toán / ngân hàng.
    /// </summary>
    [HttpPost("fees/webhook")]
    [AllowAnonymous]
    public async Task<IActionResult> ParentPaymentWebhook(
        [FromBody] PaymentWebhookDto webhook,
        CancellationToken cancellationToken)
    {
        if (!BankPaymentWebhook.IsAuthentic(HttpContext, webhook))
            return Unauthorized(new { success = false, message = "Không xác thực được thông báo thanh toán." });

        var success = await _studentPortalService.ProcessPaymentWebhookAsync(webhook, cancellationToken);
        if (!success)
        {
            return BadRequest(new { success = false, message = "Không thể xử lý webhook hoặc không tìm thấy giao dịch." });
        }

        return Ok(new { success = true, message = "Gạch nợ học phí và phát hành biên lai thành công." });
    }

    /// <summary>
    /// GET /api/parent/announcements
    /// Danh sách thông báo nhà trường gửi tới phụ huynh (hỗ trợ lọc theo học sinh, năm học, từ khóa).
    /// </summary>
    [HttpGet("announcements")]
    [Authorize(Roles = "parent,system_admin")]
    [ProducesResponseType(typeof(List<ParentAnnouncementDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetAnnouncements(
        [FromQuery] Guid? studentId,
        [FromQuery] string? academicYear,
        [FromQuery] string? search,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        var announcements = await _parentPortalService.GetAnnouncementsAsync(userId, studentId, academicYear, search, cancellationToken);
        return Ok(announcements);
    }

    /// <summary>
    /// PUT /api/parent/announcements/{id}/read
    /// Đánh dấu đã đọc / chưa đọc thông báo (lưu bền vững DB).
    /// </summary>
    [HttpPut("announcements/{id:guid}/read")]
    [Authorize(Roles = "parent,system_admin")]
    [ProducesResponseType(typeof(ParentAnnouncementDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> ToggleAnnouncementRead(
        Guid id,
        [FromQuery] bool? isRead,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        var updated = await _parentPortalService.ToggleAnnouncementReadAsync(userId, id, isRead, cancellationToken);
        if (updated == null) return NotFound(new { message = "Không tìm thấy thông báo." });
        return Ok(updated);
    }

    /// <summary>
    /// PUT /api/parent/announcements/{id}/star
    /// Gắn sao / bỏ gắn sao thông báo quan trọng (lưu bền vững DB).
    /// </summary>
    [HttpPut("announcements/{id:guid}/star")]
    [Authorize(Roles = "parent,system_admin")]
    [ProducesResponseType(typeof(ParentAnnouncementDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> ToggleAnnouncementStar(
        Guid id,
        [FromQuery] bool? isStarred,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        var updated = await _parentPortalService.ToggleAnnouncementStarAsync(userId, id, isStarred, cancellationToken);
        if (updated == null) return NotFound(new { message = "Không tìm thấy thông báo." });
        return Ok(updated);
    }

    /// <summary>
    /// PUT /api/parent/announcements/{id}/acknowledge
    /// Phụ huynh xác nhận đã nắm thông tin cho thông báo quan trọng (lưu bền vững DB).
    /// </summary>
    [HttpPut("announcements/{id:guid}/acknowledge")]
    [Authorize(Roles = "parent,system_admin")]
    [ProducesResponseType(typeof(ParentAnnouncementDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> AcknowledgeAnnouncement(
        Guid id,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        var updated = await _parentPortalService.AcknowledgeAnnouncementAsync(userId, id, cancellationToken);
        if (updated == null) return NotFound(new { message = "Không tìm thấy thông báo." });
        return Ok(updated);
    }

    /// <summary>
    /// PUT /api/parent/announcements/read-all
    /// Đánh dấu tất cả thông báo là đã đọc (lưu bền vững DB).
    /// </summary>
    [HttpPut("announcements/read-all")]
    [Authorize(Roles = "parent,system_admin")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> MarkAllAnnouncementsRead(CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        var count = await _parentPortalService.MarkAllAnnouncementsReadAsync(userId, cancellationToken);
        return Ok(new { success = true, updatedCount = count });
    }

    /// <summary>
    /// GET /api/parent/announcements/attachments/{fileName}
    /// Tải xuống tệp đính kèm thông báo (đọc từ wwwroot/attachments hoặc xuất tệp tài liệu chuẩn UTF-8).
    /// </summary>
    [HttpGet("announcements/attachments/{fileName}")]
    [AllowAnonymous]
    public async Task<IActionResult> DownloadAnnouncementAttachment(string fileName, CancellationToken cancellationToken)
    {
        var safeName = Path.GetFileName(fileName ?? string.Empty);
        if (string.IsNullOrWhiteSpace(safeName))
        {
            return BadRequest(new { message = "Tên tệp đính kèm không hợp lệ." });
        }

        var env = HttpContext.RequestServices.GetRequiredService<IWebHostEnvironment>();
        var physicalPath = Path.Combine(env.ContentRootPath, "wwwroot", "attachments", safeName);
        if (System.IO.File.Exists(physicalPath))
        {
            var bytes = await System.IO.File.ReadAllBytesAsync(physicalPath, cancellationToken);
            return File(bytes, "application/octet-stream", safeName);
        }

        var ext = Path.GetExtension(safeName).ToLowerInvariant();
        var utf8Bom = new System.Text.UTF8Encoding(encoderShouldEmitUTF8Identifier: true);
        if (ext == ".xlsx" || ext == ".csv")
        {
            var csvContent = "Môn học,Thời gian,Phòng thi,Ghi chú\n"
                           + "Ngữ văn,\"Thứ Hai, 18/11/2026 (Tiết 2)\",P.A203,Mang đầy đủ dụng cụ học tập\n"
                           + "Toán,\"Thứ Tư, 20/11/2026 (Tiết 2)\",P.A203,Được mang máy tính bỏ túi hợp lệ\n"
                           + "Tiếng Anh,\"Thứ Sáu, 22/11/2026 (Tiết 3)\",P.A203,Có mặt trước giờ thi 15 phút\n";
            var csvName = ext == ".xlsx" ? Path.ChangeExtension(safeName, ".csv") : safeName;
            return File(utf8Bom.GetBytes(csvContent), "text/csv; charset=utf-8", csvName);
        }

        var textContent = $"HỆ THỐNG QUẢN LÝ TRƯỜNG HỌC SOMS\r\n"
                        + $"Tài liệu đính kèm: {safeName}\r\n"
                        + $"Ngày xuất: {DateTime.Now:dd/MM/yyyy HH:mm}\r\n"
                        + $"--------------------------------------------------\r\n"
                        + $"Nội dung: Tài liệu đính kèm thông báo nhà trường.\r\n"
                        + $"Quý phụ huynh vui lòng xem chi tiết trên Cổng thông tin SOMS.\r\n";
        var docName = ext == ".pdf" ? Path.ChangeExtension(safeName, ".txt") : safeName;
        return File(utf8Bom.GetBytes(textContent), "text/plain; charset=utf-8", docName);
    }

    /// <summary>
    /// POST /api/parent/announcements
    /// Cổng Nhà trường / GVCN đăng thông báo mới gửi tới phụ huynh.
    /// Chỉ Ban Giám hiệu / Giáo vụ / Quản trị mới được gửi thông báo toàn trường.
    /// </summary>
    [HttpPost("announcements")]
    [Authorize(Roles = "teacher,academic_affairs,school_management,system_admin")]
    [ProducesResponseType(typeof(ParentAnnouncementDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> CreateAnnouncement(
        [FromBody] CreateParentAnnouncementInput input,
        CancellationToken cancellationToken)
    {
        if (input == null || string.IsNullOrWhiteSpace(input.Title) || string.IsNullOrWhiteSpace(input.Content))
        {
            return BadRequest(new { message = "Vui lòng nhập đầy đủ tiêu đề và nội dung thông báo." });
        }

        if (input.Title.Trim().Length > 300 || input.Content.Trim().Length > 10000)
        {
            return BadRequest(new { message = "Tiêu đề hoặc nội dung thông báo vượt quá độ dài cho phép." });
        }

        var canSendSchoolWide = User.IsInRole("school_management")
            || User.IsInRole("academic_affairs")
            || User.IsInRole("system_admin");

        if (!canSendSchoolWide && !input.StudentId.HasValue)
        {
            return StatusCode(StatusCodes.Status403Forbidden, new
            {
                message = "Bạn không có quyền gửi thông báo toàn trường. Vui lòng chọn đúng phạm vi học sinh/lớp phụ trách."
            });
        }

        var created = await _parentPortalService.CreateAnnouncementAsync(input, cancellationToken);
        BroadcastParentEvent(null, "new_announcement", created.Title, $"{created.Sender}: {created.Summary}", "/parent/announcements");
        return Ok(created);
    }

    /// <summary>
    /// POST /api/parent/announcements/upload
    /// Tải lên tệp đính kèm cho thông báo (PDF, XLSX, DOCX, JPG, PNG, tối đa 10MB).
    /// </summary>
    [HttpPost("announcements/upload")]
    [Authorize(Roles = "teacher,academic_affairs,school_management,system_admin")]
    [RequestSizeLimit(10 * 1024 * 1024)]
    public async Task<IActionResult> UploadAnnouncementAttachment(
        IFormFile file,
        CancellationToken cancellationToken)
    {
        if (file == null || file.Length == 0)
        {
            return BadRequest(new { message = "Vui lòng chọn tệp đính kèm hợp lệ." });
        }

        var ext = Path.GetExtension(file.FileName)?.ToLowerInvariant() ?? string.Empty;
        var allowed = new HashSet<string> { ".pdf", ".xlsx", ".xls", ".csv", ".docx", ".doc", ".jpg", ".jpeg", ".png" };
        if (!allowed.Contains(ext))
        {
            return BadRequest(new { message = "Định dạng tệp không được hỗ trợ." });
        }

        var env = HttpContext.RequestServices.GetRequiredService<IWebHostEnvironment>();
        var uploadDir = Path.Combine(env.ContentRootPath, "wwwroot", "attachments");
        Directory.CreateDirectory(uploadDir);

        var originalName = Path.GetFileName(file.FileName);
        var safeBase = System.Text.RegularExpressions.Regex.Replace(
            Path.GetFileNameWithoutExtension(originalName),
            @"[^a-zA-Z0-9_\-]",
            "_");
        if (string.IsNullOrWhiteSpace(safeBase)) safeBase = "tai_lieu";
        var storedName = $"{DateTime.UtcNow:yyyyMMddHHmmss}_{safeBase}{ext}";
        var fullPath = Path.Combine(uploadDir, storedName);

        await using (var stream = new FileStream(fullPath, FileMode.Create))
        {
            await file.CopyToAsync(stream, cancellationToken);
        }

        var sizeText = file.Length >= 1024 * 1024
            ? $"{(file.Length / (1024.0 * 1024.0)):0.0} MB"
            : $"{Math.Max(1, file.Length / 1024)} KB";

        return Ok(new SOMS.Application.Modules.ParentPortal.DTOs.AnnouncementAttachmentDto
        {
            Name = storedName,
            Size = sizeText,
            Type = ext.TrimStart('.'),
            Url = $"/api/parent/announcements/attachments/{Uri.EscapeDataString(storedName)}"
        });
    }

    /// <summary>
    /// DELETE /api/parent/announcements/{id}
    /// Xóa thông báo khỏi hệ thống.
    /// </summary>
    [HttpDelete("announcements/{id:guid}")]
    [Authorize(Roles = "teacher,academic_affairs,school_management,system_admin")]
    public async Task<IActionResult> DeleteAnnouncement(Guid id, CancellationToken cancellationToken)
    {
        var ok = await _parentPortalService.DeleteAnnouncementAsync(id, cancellationToken);
        if (!ok) return NotFound(new { message = "Không tìm thấy thông báo." });
        return Ok(new { success = true });
    }

    /// <summary>
    /// GET /api/parent/announcements/stats
    /// Thống kê tỷ lệ phụ huynh đã đọc & đã xác nhận thông báo.
    /// </summary>
    [HttpGet("announcements/stats")]
    [Authorize(Roles = "teacher,academic_affairs,school_management,system_admin")]
    [ProducesResponseType(typeof(List<AnnouncementReadStatsDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAnnouncementStats(CancellationToken cancellationToken)
    {
        var stats = await _parentPortalService.GetAnnouncementStatsAsync(cancellationToken);
        return Ok(stats);
    }

    /// <summary>
    /// GET /api/parent/announcements/preferences
    /// Lấy cấu hình nhận thông báo đa kênh của phụ huynh.
    /// </summary>
    [HttpGet("announcements/preferences")]
    [Authorize(Roles = "parent,system_admin")]
    [ProducesResponseType(typeof(ParentNotificationPreferencesDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetNotificationPreferences(CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        var prefs = await _parentPortalService.GetNotificationPreferencesAsync(userId, cancellationToken);
        return Ok(prefs);
    }

    /// <summary>
    /// PUT /api/parent/announcements/preferences
    /// Cập nhật cấu hình nhận thông báo đa kênh (Web Real-time, Email, Zalo/SMS).
    /// </summary>
    [HttpPut("announcements/preferences")]
    [Authorize(Roles = "parent,system_admin")]
    [ProducesResponseType(typeof(ParentNotificationPreferencesDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> UpdateNotificationPreferences(
        [FromBody] ParentNotificationPreferencesDto prefs,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        if (prefs == null)
        {
            return BadRequest(new { message = "Dữ liệu cấu hình nhận thông báo không hợp lệ." });
        }

        var updated = await _parentPortalService.UpdateNotificationPreferencesAsync(userId, prefs, cancellationToken);
        return Ok(updated);
    }

    /// <summary>
    /// GET /api/parent/notifications/stream
    /// Kênh đẩy thông báo thời gian thực (Server-Sent Events) cho Cổng Phụ huynh.
    /// </summary>
    [HttpGet("notifications/stream")]
    [AllowAnonymous]
    public async Task StreamNotifications([FromQuery(Name = "access_token")] string? accessToken, CancellationToken cancellationToken)
    {
        Response.Headers["Content-Type"] = "text/event-stream; charset=utf-8";
        Response.Headers["Cache-Control"] = "no-cache";
        Response.Headers["Connection"] = "keep-alive";

        Guid? streamUserId = TryGetUserId(out var claimUid) ? claimUid : TryExtractUserIdFromAccessToken(accessToken);

        var clientId = Guid.NewGuid();
        var channel = Channel.CreateUnbounded<string>();
        _sseClients[clientId] = (streamUserId, channel);

        try
        {
            await Response.WriteAsync(": connected\n\n", cancellationToken);
            await Response.Body.FlushAsync(cancellationToken);

            while (!cancellationToken.IsCancellationRequested)
            {
                using var heartbeatCts = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
                heartbeatCts.CancelAfter(TimeSpan.FromSeconds(25));
                try
                {
                    var msg = await channel.Reader.ReadAsync(heartbeatCts.Token);
                    await Response.WriteAsync($"data: {msg}\n\n", cancellationToken);
                    await Response.Body.FlushAsync(cancellationToken);
                }
                catch (OperationCanceledException) when (!cancellationToken.IsCancellationRequested)
                {
                    await Response.WriteAsync(": keepalive\n\n", cancellationToken);
                    await Response.Body.FlushAsync(cancellationToken);
                }
            }
        }
        catch (OperationCanceledException)
        {
            // Client disconnected normally
        }
        finally
        {
            _sseClients.TryRemove(clientId, out _);
        }
    }

    private static bool TryParseLeaveDate(string? value, out DateOnly date)
    {
        date = default;
        if (string.IsNullOrWhiteSpace(value)) return false;
        var trimmed = value.Trim();
        var formats = new[] { "yyyy-MM-dd", "dd/MM/yyyy", "d/M/yyyy" };
        return DateOnly.TryParseExact(trimmed, formats, System.Globalization.CultureInfo.InvariantCulture, System.Globalization.DateTimeStyles.None, out date)
               || DateOnly.TryParse(trimmed, out date);
    }

    /// <summary>
    /// POST /api/parent/leave-requests/upload
    /// Tải lên tệp minh chứng (PDF, JPG, PNG, WEBP, tối đa 5MB) cho đơn xin nghỉ học.
    /// </summary>
    [HttpPost("leave-requests/upload")]
    [Authorize(Roles = "parent,system_admin")]
    [RequestSizeLimit(5 * 1024 * 1024 + 16 * 1024)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> UploadLeaveAttachment(IFormFile? file, CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        if (file == null || file.Length == 0)
            return BadRequest(new { message = "Vui lòng chọn tệp minh chứng hợp lệ." });

        const long maxFileSize = 5 * 1024 * 1024;
        if (file.Length > maxFileSize)
            return BadRequest(new { message = "Kích thước tệp vượt quá giới hạn tối đa 5MB." });

        var ext = Path.GetExtension(file.FileName)?.ToLowerInvariant() ?? string.Empty;
        var allowed = new HashSet<string> { ".pdf", ".jpg", ".jpeg", ".png", ".webp" };
        if (!allowed.Contains(ext))
            return BadRequest(new { message = "Chỉ hỗ trợ định dạng PDF, JPG, PNG hoặc WEBP." });

        var env = HttpContext.RequestServices.GetRequiredService<IWebHostEnvironment>();
        var uploadDir = LeaveUploadDirectory(env, userId);
        Directory.CreateDirectory(uploadDir);

        var originalName = Path.GetFileName(file.FileName);
        var safeBase = System.Text.RegularExpressions.Regex.Replace(
            Path.GetFileNameWithoutExtension(originalName),
            @"[^a-zA-Z0-9_\-]",
            "_");
        if (string.IsNullOrWhiteSpace(safeBase)) safeBase = "minh_chung";
        if (safeBase.Length > 80) safeBase = safeBase[..80];
        var storedName = $"{DateTime.UtcNow:yyyyMMddHHmmss}_{Guid.NewGuid():N}"[..24] + $"_{safeBase}{ext}";
        var fullPath = Path.Combine(uploadDir, storedName);

        await using (var stream = new FileStream(fullPath, FileMode.CreateNew))
        {
            await file.CopyToAsync(stream, cancellationToken);
        }

        return Ok(new
        {
            url = storedName,
            fileName = originalName,
            size = file.Length
        });
    }

    /// <summary>
    /// GET /api/parent/leave-requests
    /// Danh sách đơn xin nghỉ học của phụ huynh.
    /// </summary>
    [HttpGet("leave-requests")]
    [Authorize(Roles = "parent,system_admin")]
    [ProducesResponseType(typeof(List<ParentLeaveRequestDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetLeaveRequests([FromQuery] Guid? studentId, [FromServices] SomsDbContext db, CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        if (studentId.HasValue && !await IsChildLinkedToParentAsync(userId, studentId.Value, cancellationToken))
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "Bạn không có quyền xem đơn xin nghỉ học của học sinh này." });
        }

        var requests = await ReadWorkflowLeaves(db, userId, studentId, cancellationToken);
        if (studentId.HasValue)
            requests.AddRange(await _parentPortalService.GetLeaveRequestsAsync(userId, studentId, cancellationToken));
        else
            foreach (var child in await _parentPortalService.GetLinkedChildrenAsync(userId, cancellationToken))
                requests.AddRange(await _parentPortalService.GetLeaveRequestsAsync(userId, child.StudentId, cancellationToken));
        foreach (var leave in requests)
            leave.AttachmentUrl = ProtectLegacyLeaveUrl(leave.AttachmentUrl, userId, leave.Id.ToString());
        return Ok(requests);
    }

    /// <summary>
    /// POST /api/parent/leave-requests
    /// Gửi đơn xin phép nghỉ học cho con em tới GVCN.
    /// </summary>
    [HttpPost("leave-requests")]
    [Authorize(Roles = "parent,system_admin")]
    [ProducesResponseType(typeof(ParentLeaveRequestDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> CreateLeaveRequest([FromBody] CreateParentLeaveRequestDto? request,
        [FromServices] SomsDbContext db, [FromServices] IWebHostEnvironment env, CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        if (request == null || request.StudentId == Guid.Empty)
        {
            return BadRequest(new { message = "Vui lòng chọn học sinh cần xin nghỉ học." });
        }
        if (string.IsNullOrWhiteSpace(request.Reason) || request.Reason.Trim().Length > 2000)
        {
            return BadRequest(new { message = "Lý do xin nghỉ học phải có từ 1 đến 2.000 ký tự." });
        }
        if (!TryParseLeaveDate(request.StartDate, out var startDate) || !TryParseLeaveDate(request.EndDate, out var endDate))
        {
            return BadRequest(new { message = "Ngày bắt đầu và ngày kết thúc nghỉ học không hợp lệ." });
        }
        if (endDate < startDate)
        {
            return BadRequest(new { message = "Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu nghỉ học." });
        }
        if (endDate.DayNumber - startDate.DayNumber > 30)
        {
            return BadRequest(new { message = "Thời gian xin nghỉ một lần không được vượt quá 30 ngày." });
        }
        return await SubmitWorkflowLeave(db, env, userId, request, startDate, endDate, cancellationToken);
    }

    /// <summary>
    /// PUT /api/parent/leave-requests/{id}/confirm
    /// Phụ huynh ký xác nhận đơn xin nghỉ phép của con trực tuyến.
    /// </summary>
    [HttpPut("leave-requests/{id}/confirm")]
    [Authorize(Roles = "parent,system_admin")]
    [ProducesResponseType(typeof(ParentLeaveRequestDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> ConfirmLeaveRequest([FromRoute] string id, [FromServices] SomsDbContext db, CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        if (Guid.TryParse(id, out var requestId))
        {
            var wf = (await ReadWorkflowLeaves(db, userId, null, cancellationToken, requestId)).SingleOrDefault();
            if (wf is not null) return Ok(wf);
        }
        var confirmed = await _parentPortalService.ConfirmLeaveRequestByParentAsync(userId, id, cancellationToken);
        return Ok(confirmed);
    }

    /// <summary>
    /// POST /api/parent/leave-requests/{id}/cancel
    /// Hủy đơn xin nghỉ học khi trạng thái cho phép (chỉ khi đang chờ duyệt).
    /// </summary>
    [HttpPost("leave-requests/{id}/cancel")]
    [Authorize(Roles = "parent,system_admin")]
    [ProducesResponseType(typeof(ParentLeaveRequestDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> CancelLeaveRequest([FromRoute] string id, [FromServices] SomsDbContext db, CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        if (Guid.TryParse(id, out var requestId) && await CancelWorkflowLeave(db, userId, requestId, cancellationToken) is { } result)
            return result;
        var (success, error, request) = await _parentPortalService.CancelLeaveRequestAsync(userId, id, cancellationToken);
        if (!success)
        {
            return error switch
            {
                "FORBIDDEN" => StatusCode(StatusCodes.Status403Forbidden, new { message = "Bạn không có quyền hủy đơn xin nghỉ học này." }),
                "INVALID_STATUS" => Conflict(new { message = "Chỉ có thể hủy đơn xin nghỉ học khi đang ở trạng thái chờ duyệt." }),
                _ => NotFound(new { message = "Không tìm thấy đơn xin nghỉ học." })
            };
        }

        return Ok(request);
    }

    /// <summary>
    /// GET /api/parent/children/{studentId}/procedures
    /// Tổng hợp toàn bộ thủ tục & xác nhận của con (Nghỉ học, Về sớm, Hoãn thi, Phúc khảo, Giấy tờ, Miễn giảm).
    /// </summary>
    [HttpGet("children/{studentId:guid}/procedures")]
    [ProducesResponseType(typeof(List<ParentUnifiedProcedureDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetChildProcedures(Guid studentId, [FromServices] SomsDbContext db, CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        if (!await IsChildLinkedToParentAsync(userId, studentId, cancellationToken)) return Forbid();
        var list = await _parentPortalService.GetChildProceduresAsync(userId, studentId, cancellationToken);
        foreach (var procedure in list)
            procedure.AttachmentUrl = ProtectLegacyLeaveUrl(procedure.AttachmentUrl, userId, procedure.Id);
        var leaves = await ReadWorkflowLeaves(db, userId, studentId, cancellationToken);
        return Ok(leaves.Select(AsLeaveProcedure).Concat(list));
    }

    /// <summary>
    /// POST /api/parent/children/{studentId}/procedures/upload
    /// Tải lên tệp minh chứng cho thủ tục của phụ huynh (PDF, JPG, PNG, tối đa 5MB).
    /// </summary>
    [HttpPost("children/{studentId:guid}/procedures/upload")]
    [Authorize(Roles = "parent,system_admin")]
    [RequestSizeLimit(5 * 1024 * 1024)]
    public async Task<IActionResult> UploadChildProcedureAttachment(
        Guid studentId,
        IFormFile file,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        if (!await IsChildLinkedToParentAsync(userId, studentId, cancellationToken)) return Forbid();
        if (file == null || file.Length == 0)
        {
            return BadRequest(new { message = "Vui lòng chọn tệp minh chứng hợp lệ." });
        }

        const long maxFileSize = 5 * 1024 * 1024;
        if (file.Length > maxFileSize)
        {
            return BadRequest(new { message = "Kích thước tệp vượt quá giới hạn 5 MB." });
        }

        var ext = Path.GetExtension(file.FileName)?.ToLowerInvariant() ?? string.Empty;
        var allowedExts = new HashSet<string> { ".pdf", ".jpg", ".jpeg", ".png" };
        if (!allowedExts.Contains(ext))
        {
            return BadRequest(new { message = "Chỉ hỗ trợ định dạng tệp PDF, JPG hoặc PNG." });
        }

        var env = HttpContext.RequestServices.GetRequiredService<IWebHostEnvironment>();
        var folderName = studentId.ToString("N");
        var uploadDir = Path.Combine(env.ContentRootPath, "wwwroot", "uploads", "procedures", folderName);
        Directory.CreateDirectory(uploadDir);

        var originalFileName = Path.GetFileName(file.FileName);
        var safeBaseName = System.Text.RegularExpressions.Regex.Replace(
            Path.GetFileNameWithoutExtension(originalFileName),
            @"[^a-zA-Z0-9_\-]",
            "_");
        if (string.IsNullOrWhiteSpace(safeBaseName)) safeBaseName = "minh_chung";
        var storedFileName = $"{Guid.NewGuid():N}_{safeBaseName}{ext}";
        var fullPath = Path.Combine(uploadDir, storedFileName);

        await using (var stream = new FileStream(fullPath, FileMode.Create))
        {
            await file.CopyToAsync(stream, cancellationToken);
        }

        var attachmentUrl = $"/uploads/procedures/{folderName}/{storedFileName}";
        return Ok(new
        {
            attachmentUrl,
            attachmentFileName = originalFileName,
            size = file.Length
        });
    }

    /// <summary>
    /// POST /api/parent/children/{studentId}/procedures
    /// Phụ huynh tạo mới thủ tục trực tiếp (Xin nghỉ học, Xin về sớm / Đón muộn, Yêu cầu cấp giấy tờ).
    /// </summary>
    [HttpPost("children/{studentId:guid}/procedures")]
    [ProducesResponseType(typeof(ParentUnifiedProcedureDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> CreateChildProcedure(
        Guid studentId,
        [FromBody] CreateParentProcedureInput input,
        [FromServices] SomsDbContext db,
        [FromServices] IWebHostEnvironment env,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        if (!await IsChildLinkedToParentAsync(userId, studentId, cancellationToken)) return Forbid();
        if (input.Category == "leave")
        {
            var result = await CreateLeaveRequest(new CreateParentLeaveRequestDto
            {
                StudentId = studentId, StartDate = input.StartDate ?? "", EndDate = input.EndDate ?? input.StartDate ?? "",
                Reason = input.Reason, AttachmentUrl = input.AttachmentUrl,
            }, db, env, cancellationToken);
            return result is ObjectResult { StatusCode: 201, Value: ParentLeaveRequestDto leave }
                ? Ok(AsLeaveProcedure(leave)) : result;
        }
        var created = await _parentPortalService.CreateChildProcedureAsync(userId, studentId, input, cancellationToken);
        BroadcastParentEvent(userId, "procedure_updated", $"Đã gửi thủ tục: {created.CategoryLabel}", created.Title, "/parent/procedures");
        return Ok(created);
    }

    /// <summary>
    /// PUT /api/parent/children/{studentId}/procedures/{procedureKey}/confirm
    /// Phụ huynh ký xác nhận trực tuyến bất kỳ thủ tục nào của con (Nghỉ học, Hoãn thi, Phúc khảo...).
    /// </summary>
    [HttpPut("children/{studentId:guid}/procedures/{procedureKey}/confirm")]
    [Authorize(Roles = "parent,system_admin")]
    [ProducesResponseType(typeof(ParentUnifiedProcedureDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> ConfirmChildProcedure(
        Guid studentId,
        string procedureKey,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        if (!await IsChildLinkedToParentAsync(userId, studentId, cancellationToken)) return Forbid();
        var confirmed = await _parentPortalService.ConfirmChildProcedureAsync(userId, studentId, procedureKey, cancellationToken);
        BroadcastParentEvent(userId, "procedure_updated", "Đã ký xác nhận thủ tục", $"{confirmed.Title} đã được ký xác nhận.", "/parent/procedures");
        return Ok(confirmed);
    }

    /// <summary>
    /// GET /api/parent/children/{studentId}/procedures/{procedureKey}/print
    /// Xuất bản in phiếu xác nhận thủ tục điện tử.
    /// </summary>
    [HttpGet("children/{studentId:guid}/procedures/{procedureKey}/print")]
    [AllowAnonymous]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> PrintChildProcedure(
        Guid studentId,
        string procedureKey,
        CancellationToken cancellationToken)
    {
        TryGetUserId(out var userId);
        var html = await _parentPortalService.GenerateProcedureConfirmationPrintHtmlAsync(userId, studentId, procedureKey, cancellationToken);
        return Content(html, "text/html; charset=utf-8");
    }

    /// <summary>
    /// GET /api/parent/messages/conversations
    /// Danh sách giáo viên phụ trách & hội thoại theo từng con.
    /// </summary>
    [HttpGet("messages/conversations")]
    [Authorize(Roles = "parent,system_admin")]
    [ProducesResponseType(typeof(List<TeacherConversationDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetTeacherConversations([FromQuery] Guid? studentId, CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        if (studentId.HasValue && !await IsChildLinkedToParentAsync(userId, studentId.Value, cancellationToken))
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "Bạn không có quyền xem hội thoại của học sinh này." });
        }

        var list = await _parentPortalService.GetTeacherConversationsAsync(userId, studentId, cancellationToken);
        return Ok(list);
    }

    /// <summary>
    /// GET /api/parent/messages
    /// Danh sách tin nhắn trao đổi với giáo viên (lọc theo học sinh và giáo viên).
    /// </summary>
    [HttpGet("messages")]
    [Authorize(Roles = "parent,system_admin")]
    [ProducesResponseType(typeof(List<ParentTeacherMessageDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetTeacherMessages(
        [FromQuery] Guid? studentId,
        [FromQuery] string? teacherId,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        if (studentId.HasValue && !await IsChildLinkedToParentAsync(userId, studentId.Value, cancellationToken))
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "Bạn không có quyền xem tin nhắn của học sinh này." });
        }

        var messages = await _parentPortalService.GetTeacherMessagesAsync(userId, studentId, teacherId, cancellationToken);
        return Ok(messages);
    }

    /// <summary>
    /// PUT /api/parent/messages/read
    /// Đánh dấu đã đọc tất cả tin nhắn trong hội thoại với giáo viên.
    /// </summary>
    [HttpPut("messages/read")]
    [Authorize(Roles = "parent,system_admin")]
    public async Task<IActionResult> MarkTeacherMessagesRead(
        [FromQuery] Guid studentId,
        [FromQuery] string teacherId,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        if (studentId == Guid.Empty || string.IsNullOrWhiteSpace(teacherId))
        {
            return BadRequest(new { message = "Thiếu thông tin học sinh hoặc giáo viên." });
        }

        if (!await IsChildLinkedToParentAsync(userId, studentId, cancellationToken))
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "Bạn không có quyền cập nhật hội thoại của học sinh này." });
        }

        var updated = await _parentPortalService.MarkTeacherMessagesReadAsync(userId, studentId, teacherId, cancellationToken);
        return Ok(new { success = true, updated });
    }

    /// <summary>
    /// POST /api/parent/messages/upload
    /// Tải lên tệp đính kèm trong tin nhắn trao đổi với giáo viên (tối đa 5MB).
    /// </summary>
    [HttpPost("messages/upload")]
    [Authorize(Roles = "parent,teacher,academic_affairs,school_management,system_admin")]
    [RequestSizeLimit(5 * 1024 * 1024)]
    public async Task<IActionResult> UploadTeacherMessageAttachment(
        IFormFile file,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out _)) return Unauthorized();
        if (file == null || file.Length == 0)
            return BadRequest(new { message = "Vui lòng chọn tệp đính kèm hợp lệ." });

        var ext = Path.GetExtension(file.FileName)?.ToLowerInvariant() ?? string.Empty;
        var allowed = new HashSet<string> { ".pdf", ".jpg", ".jpeg", ".png", ".docx", ".doc", ".xlsx", ".xls", ".txt" };
        if (!allowed.Contains(ext))
            return BadRequest(new { message = "Định dạng tệp không được hỗ trợ." });

        var env = HttpContext.RequestServices.GetRequiredService<IWebHostEnvironment>();
        var uploadDir = Path.Combine(env.ContentRootPath, "wwwroot", "uploads", "messages");
        Directory.CreateDirectory(uploadDir);

        var originalName = Path.GetFileName(file.FileName);
        var safeBase = System.Text.RegularExpressions.Regex.Replace(
            Path.GetFileNameWithoutExtension(originalName),
            @"[^a-zA-Z0-9_\-]",
            "_");
        if (string.IsNullOrWhiteSpace(safeBase)) safeBase = "tep_dinh_kem";
        var storedName = $"{DateTime.UtcNow:yyyyMMddHHmmss}_{safeBase}{ext}";
        var fullPath = Path.Combine(uploadDir, storedName);

        await using (var stream = new FileStream(fullPath, FileMode.Create))
        {
            await file.CopyToAsync(stream, cancellationToken);
        }

        var sizeText = file.Length >= 1024 * 1024
            ? $"{(file.Length / (1024.0 * 1024.0)):0.0} MB"
            : $"{Math.Max(1, file.Length / 1024)} KB";

        return Ok(new
        {
            attachmentName = originalName,
            attachmentSize = sizeText,
            attachmentUrl = $"/api/parent/messages/attachments/{Uri.EscapeDataString(storedName)}"
        });
    }

    /// <summary>
    /// GET /api/parent/messages/attachments/{fileName}
    /// Tải xuống tệp đính kèm trong tin nhắn.
    /// </summary>
    [HttpGet("messages/attachments/{fileName}")]
    [Authorize(Roles = "parent,teacher,academic_affairs,school_management,system_admin")]
    public async Task<IActionResult> DownloadTeacherMessageAttachment(string fileName, CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out _)) return Unauthorized();
        var safeName = Path.GetFileName(fileName ?? string.Empty);
        if (string.IsNullOrWhiteSpace(safeName)) return BadRequest();

        var env = HttpContext.RequestServices.GetRequiredService<IWebHostEnvironment>();
        var msgPath = Path.Combine(env.ContentRootPath, "wwwroot", "uploads", "messages", safeName);
        if (System.IO.File.Exists(msgPath))
        {
            var bytes = await System.IO.File.ReadAllBytesAsync(msgPath, cancellationToken);
            return File(bytes, "application/octet-stream", safeName);
        }

        return await DownloadAnnouncementAttachment(safeName, cancellationToken);
    }

    /// <summary>
    /// GET /api/parent/appointments
    /// Danh sách lịch hẹn gặp giáo viên theo từng con.
    /// </summary>
    [HttpGet("appointments")]
    [Authorize(Roles = "parent,system_admin")]
    [ProducesResponseType(typeof(List<TeacherAppointmentDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetTeacherAppointments([FromQuery] Guid? studentId, CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        if (studentId.HasValue && !await IsChildLinkedToParentAsync(userId, studentId.Value, cancellationToken))
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "Bạn không có quyền xem lịch hẹn của học sinh này." });
        }

        var list = await _parentPortalService.GetTeacherAppointmentsAsync(userId, studentId, cancellationToken);
        return Ok(list);
    }

    /// <summary>
    /// POST /api/parent/appointments
    /// Đặt lịch hẹn gặp trực tiếp / trực tuyến với giáo viên.
    /// </summary>
    [HttpPost("appointments")]
    [Authorize(Roles = "parent,system_admin")]
    [ProducesResponseType(typeof(TeacherAppointmentDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> CreateTeacherAppointment(
        [FromBody] CreateTeacherAppointmentInput input,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        if (input == null || string.IsNullOrWhiteSpace(input.AppointmentDate) || string.IsNullOrWhiteSpace(input.TimeSlot))
        {
            return BadRequest(new { message = "Vui lòng chọn ngày và khung giờ hẹn hợp lệ." });
        }

        if (input.StudentId != Guid.Empty && !await IsChildLinkedToParentAsync(userId, input.StudentId, cancellationToken))
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "Bạn chỉ được đặt lịch hẹn cho học sinh liên kết hợp lệ." });
        }

        var created = await _parentPortalService.CreateTeacherAppointmentAsync(userId, input, cancellationToken);
        BroadcastParentEvent(userId, "appointment_created", $"Đã đặt lịch hẹn với {created.TeacherName}", $"{created.AppointmentDate} ({created.TimeSlot}) – {created.Format}", "/parent/messages");
        return Ok(created);
    }

    /// <summary>
    /// PUT /api/parent/appointments/{id}/confirm
    /// Giáo viên xác nhận lịch hẹn với phụ huynh (đẩy real-time qua SSE).
    /// </summary>
    [HttpPut("appointments/{id:guid}/confirm")]
    [Authorize(Roles = "teacher,academic_affairs,school_management,system_admin")]
    public async Task<IActionResult> ConfirmTeacherAppointment(Guid id, CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        var ok = await _parentPortalService.ConfirmTeacherAppointmentAsync(userId, id, cancellationToken);
        if (!ok) return NotFound(new { message = "Không tìm thấy lịch hẹn." });
        BroadcastParentEvent(null, "appointment_confirmed", "Giáo viên đã xác nhận lịch hẹn", "Lịch hẹn gặp giáo viên của bạn đã được xác nhận.", "/parent/messages");
        return Ok(new { success = true });
    }

    /// <summary>
    /// PUT /api/parent/appointments/{id}/cancel
    /// Hủy lịch hẹn đã đặt với giáo viên.
    /// </summary>
    [HttpPut("appointments/{id:guid}/cancel")]
    [Authorize(Roles = "parent,teacher,academic_affairs,school_management,system_admin")]
    public async Task<IActionResult> CancelTeacherAppointment(Guid id, CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        var ok = await _parentPortalService.CancelTeacherAppointmentAsync(userId, id, cancellationToken);
        if (!ok) return NotFound(new { message = "Không tìm thấy lịch hẹn." });
        return Ok(new { success = true });
    }

    /// <summary>
    /// POST /api/parent/messages
    /// Gửi tin nhắn tới giáo viên chủ nhiệm.
    /// </summary>
    [HttpPost("messages")]
    [Authorize(Roles = "parent,system_admin")]
    [ProducesResponseType(typeof(ParentTeacherMessageDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> SendTeacherMessage([FromBody] SendTeacherMessageDto request, CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        if (request == null || string.IsNullOrWhiteSpace(request.Message))
        {
            return BadRequest(new { message = "Nội dung tin nhắn không được để trống." });
        }

        if (request.StudentId != Guid.Empty && !await IsChildLinkedToParentAsync(userId, request.StudentId, cancellationToken))
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "Bạn chỉ được gửi tin nhắn liên quan đến học sinh liên kết hợp lệ." });
        }

        var result = await _parentPortalService.SendTeacherMessageAsync(userId, request, cancellationToken);
        BroadcastParentEvent(userId, "teacher_message_sent", $"Đã gửi tin nhắn tới {result.TeacherName}", result.Message, "/parent/messages");
        return Ok(result);
    }

    /// <summary>
    /// POST /api/parent/messages/teacher-reply
    /// Giáo viên phản hồi tin nhắn tới phụ huynh (đẩy real-time qua SSE).
    /// </summary>
    [HttpPost("messages/teacher-reply")]
    [Authorize(Roles = "teacher,academic_affairs,school_management,system_admin")]
    [ProducesResponseType(typeof(ParentTeacherMessageDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> ReceiveTeacherReply(
        [FromBody] SendTeacherMessageDto request,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        if (request == null || string.IsNullOrWhiteSpace(request.Message))
            return BadRequest(new { message = "Nội dung tin nhắn không được để trống." });

        var reply = await _parentPortalService.ReceiveTeacherReplyAsync(userId, request, cancellationToken);
        BroadcastParentEvent(null, "teacher_message", $"Tin nhắn mới từ {reply.TeacherName}", reply.Message, "/parent/messages");
        return Ok(reply);
    }

    /// <summary>
    /// GET /api/parent/support-requests
    /// Danh sách phản ánh & hỗ trợ của phụ huynh (lọc theo học sinh, từ khóa, loại yêu cầu).
    /// </summary>
    [HttpGet("support-requests")]
    [Authorize(Roles = "parent,system_admin")]
    [ProducesResponseType(typeof(List<ParentSupportRequestDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetSupportRequests(
        [FromQuery] Guid? studentId = null,
        [FromQuery] string? search = null,
        [FromQuery] string? requestType = null,
        CancellationToken cancellationToken = default)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        if (studentId.HasValue && !await IsChildLinkedToParentAsync(userId, studentId.Value, cancellationToken))
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "Bạn không có quyền xem yêu cầu hỗ trợ của học sinh này." });
        }

        var requests = await _parentPortalService.GetSupportRequestsAsync(userId, studentId, search, requestType, cancellationToken);
        return Ok(requests);
    }

    /// <summary>
    /// GET /api/parent/support-faqs
    /// Danh sách câu hỏi thường gặp (FAQ) từ cơ sở dữ liệu nhà trường.
    /// </summary>
    [HttpGet("support-faqs")]
    [Authorize(Roles = "parent,system_admin")]
    [ProducesResponseType(typeof(List<SupportFaqDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetSupportFaqs(CancellationToken cancellationToken = default)
    {
        if (!TryGetUserId(out _)) return Unauthorized();
        var faqs = await _parentPortalService.GetSupportFaqsAsync(cancellationToken);
        return Ok(faqs);
    }

    /// <summary>
    /// POST /api/parent/support-requests/upload
    /// Tải lên tệp đính kèm cho yêu cầu phản ánh / hỗ trợ (tối đa 10MB).
    /// </summary>
    [HttpPost("support-requests/upload")]
    [Authorize(Roles = "parent,teacher,academic_affairs,school_management,system_admin")]
    [RequestSizeLimit(10 * 1024 * 1024)]
    public async Task<IActionResult> UploadSupportRequestAttachment(
        IFormFile file,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out _)) return Unauthorized();
        if (file == null || file.Length == 0)
            return BadRequest(new { message = "Vui lòng chọn tệp đính kèm hợp lệ." });

        var ext = Path.GetExtension(file.FileName)?.ToLowerInvariant() ?? string.Empty;
        var allowed = new HashSet<string> { ".pdf", ".jpg", ".jpeg", ".png", ".docx", ".doc", ".xlsx", ".xls", ".txt" };
        if (!allowed.Contains(ext))
            return BadRequest(new { message = "Định dạng tệp không được hỗ trợ (chấp nhận PDF, JPG, PNG, DOC, DOCX, XLS, XLSX, TXT)." });

        var env = HttpContext.RequestServices.GetRequiredService<IWebHostEnvironment>();
        var uploadDir = Path.Combine(env.ContentRootPath, "wwwroot", "uploads", "support");
        Directory.CreateDirectory(uploadDir);

        var originalName = Path.GetFileName(file.FileName);
        var safeBase = System.Text.RegularExpressions.Regex.Replace(
            Path.GetFileNameWithoutExtension(originalName),
            @"[^a-zA-Z0-9_\-]",
            "_");
        if (string.IsNullOrWhiteSpace(safeBase)) safeBase = "minh_chung";
        var storedName = $"{DateTime.UtcNow:yyyyMMddHHmmss}_{Guid.NewGuid().ToString("N")[..6]}_{safeBase}{ext}";
        var fullPath = Path.Combine(uploadDir, storedName);

        await using (var stream = new FileStream(fullPath, FileMode.Create))
        {
            await file.CopyToAsync(stream, cancellationToken);
        }

        var sizeText = file.Length >= 1024 * 1024
            ? $"{(file.Length / (1024.0 * 1024.0)):0.0} MB"
            : $"{Math.Max(1, file.Length / 1024)} KB";

        return Ok(new
        {
            attachmentName = originalName,
            attachmentSize = sizeText,
            attachmentUrl = $"/api/parent/support-requests/attachments/{Uri.EscapeDataString(storedName)}"
        });
    }

    /// <summary>
    /// GET /api/parent/support-requests/attachments/{fileName}
    /// Tải xuống tệp đính kèm của yêu cầu hỗ trợ / phản ánh.
    /// </summary>
    [HttpGet("support-requests/attachments/{fileName}")]
    [Authorize(Roles = "parent,teacher,academic_affairs,school_management,system_admin")]
    public async Task<IActionResult> DownloadSupportRequestAttachment(string fileName, CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out _)) return Unauthorized();
        var safeName = Path.GetFileName(fileName ?? string.Empty);
        if (string.IsNullOrWhiteSpace(safeName)) return BadRequest();

        var env = HttpContext.RequestServices.GetRequiredService<IWebHostEnvironment>();
        var supportPath = Path.Combine(env.ContentRootPath, "wwwroot", "uploads", "support", safeName);
        if (!System.IO.File.Exists(supportPath))
            return NotFound(new { message = "Không tìm thấy tệp đính kèm." });

        var bytes = await System.IO.File.ReadAllBytesAsync(supportPath, cancellationToken);
        return File(bytes, "application/octet-stream", safeName);
    }

    /// <summary>
    /// POST /api/parent/support-requests
    /// Gửi yêu cầu phản ánh / hỗ trợ tới nhà trường.
    /// </summary>
    [HttpPost("support-requests")]
    [Authorize(Roles = "parent,system_admin")]
    [ProducesResponseType(typeof(ParentSupportRequestDto), StatusCodes.Status201Created)]
    public async Task<IActionResult> CreateSupportRequest([FromBody] CreateParentSupportRequestDto request, CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        if (request == null || string.IsNullOrWhiteSpace(request.Subject) || string.IsNullOrWhiteSpace(request.Description))
        {
            return BadRequest(new { message = "Tiêu đề và nội dung phản ánh không được để trống." });
        }

        if (request.StudentId.HasValue && !await IsChildLinkedToParentAsync(userId, request.StudentId.Value, cancellationToken))
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "Bạn chỉ được gửi yêu cầu hỗ trợ cho học sinh liên kết hợp lệ." });
        }

        var created = await _parentPortalService.CreateSupportRequestAsync(userId, request, cancellationToken);
        BroadcastParentEvent(userId, "support_request", $"Đã tiếp nhận yêu cầu {created.RequestCode}", created.Subject, "/parent/support");
        return Created($"/api/parent/support-requests/{created.Id}", created);
    }

    /// <summary>
    /// POST /api/parent/support-requests/{id}/replies
    /// Gửi phản hồi bổ sung trong luồng trao đổi yêu cầu hỗ trợ.
    /// </summary>
    [HttpPost("support-requests/{id:guid}/replies")]
    [Authorize(Roles = "parent,teacher,academic_affairs,school_management,system_admin")]
    [ProducesResponseType(typeof(ParentSupportRequestDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> AddSupportReply(Guid id, [FromBody] CreateSupportReplyDto request, CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        if (request == null || string.IsNullOrWhiteSpace(request.Content))
        {
            return BadRequest(new { message = "Nội dung phản hồi không được để trống." });
        }

        if (!IsStaffRole())
        {
            request.SenderRole = "parent";
        }

        var updated = await _parentPortalService.AddSupportReplyAsync(userId, id, request, cancellationToken);
        if (updated == null) return NotFound(new { message = "Không tìm thấy yêu cầu hỗ trợ." });
        var title = string.Equals(request.SenderRole, "school", StringComparison.OrdinalIgnoreCase)
            ? $"Nhà trường đã phản hồi {updated.RequestCode}"
            : $"Cập nhật trao đổi {updated.RequestCode}";
        BroadcastParentEvent(userId, "support_request", title, request.Content.Trim(), "/parent/support");
        return Ok(updated);
    }

    /// <summary>
    /// PATCH /api/parent/support-requests/{id}/close
    /// Đóng yêu cầu hỗ trợ.
    /// </summary>
    [HttpPatch("support-requests/{id:guid}/close")]
    [Authorize(Roles = "parent,teacher,academic_affairs,school_management,system_admin")]
    [ProducesResponseType(typeof(ParentSupportRequestDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> CloseSupportRequest(Guid id, CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        var updated = await _parentPortalService.CloseSupportRequestAsync(userId, id, cancellationToken);
        if (updated == null) return NotFound(new { message = "Không tìm thấy yêu cầu hỗ trợ." });
        BroadcastParentEvent(userId, "support_request", $"Yêu cầu {updated.RequestCode} đã đóng", updated.Subject, "/parent/support");
        return Ok(updated);
    }

    /// <summary>
    /// PATCH /api/parent/support-requests/{id}/reopen
    /// Mở lại yêu cầu hỗ trợ để tiếp tục trao đổi.
    /// </summary>
    [HttpPatch("support-requests/{id:guid}/reopen")]
    [Authorize(Roles = "parent,system_admin")]
    [ProducesResponseType(typeof(ParentSupportRequestDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> ReopenSupportRequest(Guid id, CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        var updated = await _parentPortalService.ReopenSupportRequestAsync(userId, id, cancellationToken);
        if (updated == null) return NotFound(new { message = "Không tìm thấy yêu cầu hỗ trợ." });
        BroadcastParentEvent(userId, "support_request", $"Đã mở lại yêu cầu {updated.RequestCode}", updated.Subject, "/parent/support");
        return Ok(updated);
    }

    /// <summary>
    /// POST /api/parent/support-requests/{id}/rate
    /// Đánh giá mức độ hài lòng cho yêu cầu hỗ trợ.
    /// </summary>
    [HttpPost("support-requests/{id:guid}/rate")]
    [Authorize(Roles = "parent,system_admin")]
    [ProducesResponseType(typeof(ParentSupportRequestDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> RateSupportRequest(Guid id, [FromBody] RateSupportRequestDto request, CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        if (request == null || request.Rating < 1 || request.Rating > 5)
        {
            return BadRequest(new { message = "Số sao đánh giá phải từ 1 đến 5." });
        }

        var updated = await _parentPortalService.RateSupportRequestAsync(userId, id, request, cancellationToken);
        if (updated == null) return NotFound(new { message = "Không tìm thấy yêu cầu hỗ trợ." });
        return Ok(updated);
    }
}
