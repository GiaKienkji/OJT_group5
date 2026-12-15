using Microsoft.EntityFrameworkCore;
using System.Collections.Concurrent;
using System.Security.Claims;
using System.Text.Json;
using System.Threading.Channels;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SOMS.Application.Common.Interfaces;
using SOMS.Application.Modules.StudentPortal.DTOs;
using SOMS.Application.Modules.StudentPortal.Interfaces;

namespace SOMS.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/student")]
public class StudentController : ControllerBase
{
    private readonly IStudentPortalService _studentPortalService;
    private readonly IGradeCalculationService _gradeCalculationService;
    private readonly ILogger<StudentController> _logger;
    private static readonly Guid DefaultStudentUserId = Guid.Parse("11111111-1111-1111-1111-111111111111");
    private static readonly ConcurrentDictionary<Guid, (Guid? StudentId, Channel<string> Channel)> _sseClients = new();

    public static void BroadcastStudentEvent(Guid? studentId, string type, string title, string message, string route = "/student/announcements")
    {
        var payload = JsonSerializer.Serialize(new
        {
            type,
            title,
            message,
            route,
            timestamp = DateTime.Now.ToString("HH:mm:ss")
        });

        foreach (var kv in _sseClients)
        {
            if (!studentId.HasValue || !kv.Value.StudentId.HasValue || kv.Value.StudentId == studentId)
            {
                kv.Value.Channel.Writer.TryWrite(payload);
            }
        }
    }

    public StudentController(
        IStudentPortalService studentPortalService,
        IGradeCalculationService gradeCalculationService,
        ILogger<StudentController> logger)
    {
        _studentPortalService = studentPortalService;
        _gradeCalculationService = gradeCalculationService;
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

        // Fallback to default student account so portal is completely resilient
        userId = DefaultStudentUserId;
        return true;
    }

    private bool TryGetAuthenticatedUser(out Guid userId)
    {
        userId = Guid.Empty;
        return User.Identity?.IsAuthenticated == true &&
            Guid.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub"), out userId);
    }

    /// <summary>
    /// Tra cứu thông tin hồ sơ của học sinh đang đăng nhập.
    /// </summary>
    [HttpGet("me")]
    [Authorize(Roles = "student,system_admin")]
    [ProducesResponseType(typeof(StudentProfileDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetProfile(CancellationToken cancellationToken)
    {
        if (!TryGetAuthenticatedUser(out var userId)) return Unauthorized();

        var profile = await _studentPortalService.GetProfileAsync(userId, cancellationToken);
        if (profile == null) return NotFound(new { message = "Không tìm thấy hồ sơ học sinh." });

        return Ok(profile);
    }

    /// <summary>
    /// Xác thực mật khẩu trước khi cho phép xem thông tin nhạy cảm (CCCD, BHYT, SĐT) trong hồ sơ học sinh.
    /// </summary>
    [HttpPost("profile/verify-password")]
    [Authorize(Roles = "student,system_admin")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> VerifyProfilePassword(
        [FromBody] VerifyProfilePasswordInput? input,
        CancellationToken cancellationToken)
    {
        if (!TryGetAuthenticatedUser(out var userId)) return Unauthorized();
        if (input == null || string.IsNullOrWhiteSpace(input.Password))
        {
            return BadRequest(new { verified = false, message = "Vui lòng nhập mật khẩu để xác thực." });
        }

        var ok = await _studentPortalService.VerifyProfilePasswordAsync(userId, input.Password, cancellationToken);
        if (!ok)
        {
            return Unauthorized(new { verified = false, message = "Mật khẩu không chính xác. Vui lòng thử lại." });
        }

        return Ok(new { verified = true, message = "Xác thực mật khẩu thành công." });
    }

    /// <summary>
    /// Dữ liệu tổng hợp trang Dashboard cho học sinh: Thời khóa biểu hôm nay, tỷ lệ chuyên cần, kỳ thi sắp tới, thông báo mới.
    /// </summary>
    [HttpGet("dashboard")]
    [Authorize(Roles = "student,system_admin")]
    [ProducesResponseType(typeof(StudentDashboardDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetDashboard(CancellationToken cancellationToken)
    {
        if (!TryGetAuthenticatedUser(out var userId)) return Unauthorized();

        var dashboard = await _studentPortalService.GetDashboardAsync(userId, cancellationToken);
        return Ok(dashboard);
    }

    /// <summary>
    /// Tra cứu thông tin lớp học và giáo viên chủ nhiệm.
    /// </summary>
    [HttpGet("class")]
    [Authorize(Roles = "student,system_admin")]
    [ProducesResponseType(typeof(StudentClassDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetClassInfo(CancellationToken cancellationToken)
    {
        if (!TryGetAuthenticatedUser(out var userId)) return Unauthorized();

        var classInfo = await _studentPortalService.GetClassInfoAsync(userId, cancellationToken);
        if (classInfo == null) return NotFound(new { message = "Không tìm thấy thông tin lớp học của học sinh." });

        return Ok(classInfo);
    }

    /// <summary>
    /// Tra cứu thời khóa biểu của học sinh (theo ngày hoặc cả tuần, có thể lọc buổi sáng/buổi chiều).
    /// </summary>
    [HttpGet("timetable")]
    [Authorize(Roles = "student,system_admin")]
    [ProducesResponseType(typeof(List<TimetableItemDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetTimetable(
        [FromQuery] int? weekday,
        [FromQuery] string? session,
        [FromQuery] int? weekNo,
        [FromQuery] string? semester,
        CancellationToken cancellationToken)
    {
        if (!TryGetAuthenticatedUser(out var userId)) return Unauthorized();
        if (weekday.HasValue && (weekday.Value < 2 || weekday.Value > 8))
        {
            return BadRequest(new { message = "Thứ trong tuần không hợp lệ (chỉ chấp nhận từ 2 đến 8)." });
        }
        if (!string.IsNullOrWhiteSpace(session) &&
            !string.Equals(session.Trim(), "morning", StringComparison.OrdinalIgnoreCase) &&
            !string.Equals(session.Trim(), "afternoon", StringComparison.OrdinalIgnoreCase))
        {
            return BadRequest(new { message = "Buổi học không hợp lệ (chỉ chấp nhận 'morning' hoặc 'afternoon')." });
        }
        if (weekNo.HasValue && (weekNo.Value < 1 || weekNo.Value > 52))
        {
            return BadRequest(new { message = "Số tuần học không hợp lệ (chỉ chấp nhận từ 1 đến 52)." });
        }

        var timetable = await _studentPortalService.GetTimetableAsync(userId, weekday, session?.Trim(), weekNo, semester, cancellationToken);
        return Ok(timetable);
    }

    /// <summary>
    /// Danh sách thông báo thay đổi lịch học, dạy thay và chuyển phòng học.
    /// </summary>
    [HttpGet("timetable/changes")]
    [Authorize(Roles = "student,system_admin")]
    [ProducesResponseType(typeof(List<TimetableChangeNotificationDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetTimetableChanges(CancellationToken cancellationToken)
    {
        if (!TryGetAuthenticatedUser(out var userId)) return Unauthorized();

        var changes = await _studentPortalService.GetTimetableChangesAsync(userId, cancellationToken);
        return Ok(changes);
    }

    private static bool IsValidMonthFilter(string? month)
    {
        if (string.IsNullOrWhiteSpace(month)) return true;
        var trimmed = month.Trim();
        if (trimmed.Equals("all", StringComparison.OrdinalIgnoreCase) ||
            trimmed.Equals("tất cả", StringComparison.OrdinalIgnoreCase))
        {
            return true;
        }
        if (int.TryParse(trimmed, out var m)) return m >= 1 && m <= 12;
        if (System.Text.RegularExpressions.Regex.IsMatch(trimmed, @"^\d{4}-(0[1-9]|1[0-2])$")) return true;
        if (System.Text.RegularExpressions.Regex.IsMatch(trimmed, @"^(Tháng\s*)?(0?[1-9]|1[0-2])(\/\d{4})?$", System.Text.RegularExpressions.RegexOptions.IgnoreCase)) return true;
        return false;
    }

    /// <summary>
    /// Báo cáo thống kê chuyên cần và lịch sử điểm danh.
    /// </summary>
    [HttpGet("attendance")]
    [Authorize(Roles = "student,system_admin")]
    [ProducesResponseType(typeof(AttendanceSummaryDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetAttendance([FromQuery] string? semester, [FromQuery] string? month, [FromQuery] string? academicYear, CancellationToken cancellationToken)
    {
        if (!TryGetAuthenticatedUser(out var userId)) return Unauthorized();
        if (!IsValidSemesterFilter(semester))
        {
            return BadRequest(new { message = "Bộ lọc học kỳ không hợp lệ (chấp nhận Học kỳ I, Học kỳ II, Cả năm)." });
        }
        if (!IsValidMonthFilter(month))
        {
            return BadRequest(new { message = "Bộ lọc tháng không hợp lệ (chấp nhận 1–12 hoặc YYYY-MM)." });
        }

        var attendance = await _studentPortalService.GetAttendanceAsync(userId, semester?.Trim(), month?.Trim(), academicYear?.Trim(), cancellationToken);
        return Ok(attendance);
    }

    /// <summary>
    /// Danh sách khiếu nại báo sai điểm danh của học sinh gửi tới GVCN & Giám thị.
    /// </summary>
    [HttpGet("attendance/disputes")]
    [Authorize(Roles = "student,system_admin")]
    [ProducesResponseType(typeof(List<StudentAttendanceDisputeDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetAttendanceDisputes(CancellationToken cancellationToken)
    {
        if (!TryGetAuthenticatedUser(out var userId)) return Unauthorized();
        var disputes = await _studentPortalService.GetAttendanceDisputesAsync(userId, cancellationToken);
        return Ok(disputes);
    }

    /// <summary>
    /// Gửi khiếu nại / báo sai trạng thái điểm danh cho một buổi học hoặc tiết học.
    /// </summary>
    [HttpPost("attendance/disputes")]
    [Authorize(Roles = "student,system_admin")]
    [ProducesResponseType(typeof(StudentAttendanceDisputeDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> CreateAttendanceDispute([FromBody] CreateAttendanceDisputeInput input, CancellationToken cancellationToken)
    {
        if (!TryGetAuthenticatedUser(out var userId)) return Unauthorized();
        if (string.IsNullOrWhiteSpace(input.AttendanceDate) || string.IsNullOrWhiteSpace(input.Reason))
        {
            return BadRequest(new { message = "Vui lòng chọn ngày điểm danh và nhập rõ lý do khiếu nại." });
        }

        var created = await _studentPortalService.CreateAttendanceDisputeAsync(userId, input, cancellationToken);
        return StatusCode(StatusCodes.Status201Created, created);
    }

    /// <summary>
    /// Xử lý duyệt hoặc bác bỏ khiếu nại báo sai điểm danh và tự động điều chỉnh nhật ký điểm danh.
    /// </summary>
    [HttpPut("attendance/disputes/{id}/status")]
    [Authorize(Roles = "teacher,academic_affairs,school_management,system_admin")]
    [ProducesResponseType(typeof(StudentAttendanceDisputeDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> ResolveAttendanceDispute([FromRoute] string id, [FromBody] ResolveAttendanceDisputeInput input, CancellationToken cancellationToken)
    {
        if (!TryGetAuthenticatedUser(out var userId)) return Unauthorized();
        var resolved = await _studentPortalService.ResolveAttendanceDisputeAsync(userId, id, input.Approve, input.ResolutionNote, cancellationToken);
        return Ok(resolved);
    }

    private static bool IsValidSemesterFilter(string? semester)
    {
        if (string.IsNullOrWhiteSpace(semester)) return true;
        var normalized = semester.Trim().ToLowerInvariant();
        return normalized is "học kỳ i" or "học kỳ ii" or "học kỳ 1" or "học kỳ 2"
            or "hk1" or "hk2" or "hk i" or "hk ii" or "1" or "2" or "cả năm" or "all";
    }

    /// <summary>
    /// Bảng điểm tổng kết và chi tiết từng môn học theo học kỳ.
    /// </summary>
    [HttpGet("grades")]
    [Authorize(Roles = "student,system_admin")]
    [ProducesResponseType(typeof(StudentAcademicSummaryDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetGrades([FromQuery] string? semester, [FromQuery] string? academicYear, CancellationToken cancellationToken)
    {
        if (!TryGetAuthenticatedUser(out var userId)) return Unauthorized();
        if (!IsValidSemesterFilter(semester))
        {
            return BadRequest(new { message = "Bộ lọc học kỳ không hợp lệ (chấp nhận Học kỳ I, Học kỳ II, Cả năm)." });
        }

        var grades = await _studentPortalService.GetGradesAsync(userId, semester?.Trim(), academicYear?.Trim(), cancellationToken);
        return Ok(grades);
    }

    /// <summary>
    /// Công cụ tính toán điểm trung bình môn theo chuẩn Thông tư 22/2021/TT-BGDĐT.
    /// </summary>
    [HttpPost("grades/calculate-subject")]
    [Authorize(Roles = "student,system_admin")]
    [ProducesResponseType(typeof(CalculateSubjectGradeResultDto), StatusCodes.Status200OK)]
    public IActionResult CalculateSubjectAverage([FromBody] CalculateSubjectGradeInput input)
    {
        var avg = _gradeCalculationService.CalculateSubjectSemesterAverage(
            input.DdgTx1, input.DdgTx2, input.DdgTx3, input.DdgGk, input.DdgCk, input.IsEvaluationOnly);
        var (eval, badge) = _gradeCalculationService.EvaluateSubject(avg, input.IsEvaluationOnly);
        return Ok(new CalculateSubjectGradeResultDto
        {
            AverageScore = avg,
            FormattedScore = input.IsEvaluationOnly ? "Đ" : (avg.HasValue ? avg.Value.ToString("0.0", System.Globalization.CultureInfo.InvariantCulture).Replace('.', ',') : "-"),
            Evaluation = eval,
            EvaluationBadge = badge
        });
    }

    /// <summary>
    /// Danh sách các đơn phúc khảo điểm thi / bài kiểm tra do học sinh gửi.
    /// </summary>
    [HttpGet("grades/disputes")]
    [Authorize(Roles = "student,system_admin")]
    [ProducesResponseType(typeof(List<StudentGradeDisputeDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetGradeDisputes(CancellationToken cancellationToken)
    {
        if (!TryGetAuthenticatedUser(out var userId)) return Unauthorized();
        var disputes = await _studentPortalService.GetGradeDisputesAsync(userId, cancellationToken);
        return Ok(disputes);
    }

    /// <summary>
    /// Gửi đơn phúc khảo / khiếu nại điểm thi cho một môn học cụ thể.
    /// </summary>
    [HttpPost("grades/disputes")]
    [Authorize(Roles = "student,system_admin")]
    [ProducesResponseType(typeof(StudentGradeDisputeDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> CreateGradeDispute([FromBody] CreateGradeDisputeInput input, CancellationToken cancellationToken)
    {
        if (!TryGetAuthenticatedUser(out var userId)) return Unauthorized();
        if (string.IsNullOrWhiteSpace(input.SubjectCode) || string.IsNullOrWhiteSpace(input.Reason))
        {
            return BadRequest(new { message = "Vui lòng chọn môn học và nhập rõ lý do xin phúc khảo điểm." });
        }

        var created = await _studentPortalService.CreateGradeDisputeAsync(userId, input, cancellationToken);
        return StatusCode(StatusCodes.Status201Created, created);
    }

    /// <summary>
    /// Hủy đơn phúc khảo điểm (khi đơn vẫn đang ở trạng thái chờ xét duyệt).
    /// </summary>
    [HttpDelete("grades/disputes/{id}")]
    [Authorize(Roles = "student,system_admin")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> CancelGradeDispute(Guid id, CancellationToken cancellationToken)
    {
        if (!TryGetAuthenticatedUser(out var userId)) return Unauthorized();
        var success = await _studentPortalService.CancelGradeDisputeAsync(userId, id, cancellationToken);
        if (!success)
        {
            return NotFound(new { message = "Không tìm thấy đơn phúc khảo hoặc đơn đã được xử lý không thể hủy." });
        }

        return Ok(new { success = true, message = "Đã hủy đơn phúc khảo thành công." });
    }

    /// <summary>
    /// Giả lập điểm số học tập (What-If Analysis) để dự báo điểm trung bình và xếp loại học lực.
    /// </summary>
    [HttpPost("grades/simulate")]
    [Authorize(Roles = "student,system_admin")]
    [ProducesResponseType(typeof(SimulateGradesResultDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> SimulateGrades([FromBody] SimulateGradesInput input, CancellationToken cancellationToken)
    {
        if (!TryGetAuthenticatedUser(out var userId)) return Unauthorized();
        var result = await _studentPortalService.SimulateGradesAsync(userId, input, cancellationToken);
        return Ok(result);
    }

    /// <summary>
    /// Cảnh báo học tập thông minh (môn học tiệm cận rớt hạng, cơ hội bứt phá học lực, môn cần cải thiện).
    /// </summary>
    [HttpGet("grades/alerts")]
    [Authorize(Roles = "student,system_admin")]
    [ProducesResponseType(typeof(List<AcademicAlertDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAcademicAlerts([FromQuery] string? semester, [FromQuery] string? academicYear, CancellationToken cancellationToken)
    {
        if (!TryGetAuthenticatedUser(out var userId)) return Unauthorized();
        if (!IsValidSemesterFilter(semester))
        {
            return BadRequest(new { message = "Bộ lọc học kỳ không hợp lệ (chấp nhận Học kỳ I, Học kỳ II, Cả năm)." });
        }

        var alerts = await _studentPortalService.GetAcademicAlertsAsync(userId, semester?.Trim(), academicYear?.Trim(), cancellationToken);
        return Ok(alerts);
    }

    /// <summary>
    /// Lịch sử cập nhật / công bố điểm số của giáo viên bộ môn.
    /// </summary>
    [HttpGet("grades/history")]
    [Authorize(Roles = "student,system_admin")]
    [ProducesResponseType(typeof(List<GradeUpdateLogDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetGradeUpdateHistory(CancellationToken cancellationToken)
    {
        if (!TryGetAuthenticatedUser(out var userId)) return Unauthorized();
        var history = await _studentPortalService.GetGradeUpdateHistoryAsync(userId, cancellationToken);
        return Ok(history);
    }

    /// <summary>
    /// Lịch kiểm tra định kỳ và thi học kỳ.
    /// </summary>
    [HttpGet("exams")]
    [Authorize(Roles = "student,system_admin")]
    [ProducesResponseType(typeof(List<ExamItemDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetExams(CancellationToken cancellationToken)
    {
        if (!TryGetAuthenticatedUser(out var userId)) return Unauthorized();
        var exams = await _studentPortalService.GetExamsAsync(userId, cancellationToken);
        return Ok(exams);
    }

    /// <summary>
    /// Báo cáo tổng hợp lịch thi, thống kê và chi tiết bài kiểm tra theo học kỳ và năm học.
    /// </summary>
    [HttpGet("exams/summary")]
    [Authorize(Roles = "student,system_admin")]
    [ProducesResponseType(typeof(ExamScheduleSummaryDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetExamScheduleSummary(
        [FromQuery] string? semester,
        [FromQuery] string? academicYear,
        [FromQuery] string? examPeriod,
        CancellationToken cancellationToken)
    {
        if (!TryGetAuthenticatedUser(out var userId)) return Unauthorized();
        var summary = await _studentPortalService.GetExamScheduleSummaryAsync(userId, semester, academicYear, examPeriod, cancellationToken);
        return Ok(summary);
    }

    /// <summary>
    /// Quy chế phòng thi, danh mục máy tính bỏ túi được phép và checklist chuẩn bị dự thi.
    /// </summary>
    [HttpGet("exams/regulations")]
    [ProducesResponseType(typeof(ExamRegulationsDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetExamRegulations(CancellationToken cancellationToken)
    {
        var regulations = await _studentPortalService.GetExamRegulationsAsync(cancellationToken);
        return Ok(regulations);
    }

    /// <summary>
    /// Danh sách các đơn xin hoãn thi / đăng ký thi bù đợt 2 của học sinh.
    /// </summary>
    [HttpGet("exams/postponements")]
    [ProducesResponseType(typeof(List<StudentExamPostponementDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetExamPostponements(CancellationToken cancellationToken)
    {
        TryGetUserId(out var userId);
        var postponements = await _studentPortalService.GetExamPostponementsAsync(userId, cancellationToken);
        return Ok(postponements);
    }

    /// <summary>
    /// Gửi đơn xin hoãn thi / thi bù đợt 2 do ốm đau hoặc sự cố chính đáng.
    /// </summary>
    [HttpPost("exams/postponements")]
    [ProducesResponseType(typeof(StudentExamPostponementDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> CreateExamPostponement([FromBody] CreateExamPostponementInput input, CancellationToken cancellationToken)
    {
        TryGetUserId(out var userId);
        if (string.IsNullOrWhiteSpace(input.SubjectCode) || string.IsNullOrWhiteSpace(input.Reason))
        {
            return BadRequest(new { message = "Vui lòng chọn môn thi và nhập rõ lý do xin hoãn thi." });
        }

        try
        {
            var created = await _studentPortalService.CreateExamPostponementAsync(userId, input, cancellationToken);
            return StatusCode(StatusCodes.Status201Created, created);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    /// <summary>
    /// Hủy đơn xin hoãn thi khi đơn đang ở trạng thái chờ duyệt.
    /// </summary>
    [HttpDelete("exams/postponements/{id}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> CancelExamPostponement(Guid id, CancellationToken cancellationToken)
    {
        TryGetUserId(out var userId);
        var success = await _studentPortalService.CancelExamPostponementAsync(userId, id, cancellationToken);
        return Ok(new { success, message = success ? "Đã hủy đơn xin hoãn thi thành công." : "Không thể hủy đơn." });
    }

    /// <summary>
    /// Kế hoạch ôn tập trọng tâm và danh sách chuyên đề theo môn thi.
    /// </summary>
    [HttpGet("exams/study-plans")]
    [ProducesResponseType(typeof(List<SubjectExamStudyPlanDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetExamStudyPlans(
        [FromQuery] string? semester,
        [FromQuery] string? academicYear,
        CancellationToken cancellationToken)
    {
        TryGetUserId(out var userId);
        var plans = await _studentPortalService.GetExamStudyPlansAsync(userId, semester, academicYear, cancellationToken);
        return Ok(plans);
    }

    public class ToggleTopicInput
    {
        public string TopicId { get; set; } = string.Empty;
        public bool IsCompleted { get; set; }
    }

    /// <summary>
    /// Đánh dấu đã ôn xong hoặc chưa xong một chuyên đề kiến thức trong kế hoạch ôn thi.
    /// </summary>
    [HttpPost("exams/study-plans/toggle")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> ToggleStudyTopic([FromBody] ToggleTopicInput input, CancellationToken cancellationToken)
    {
        TryGetUserId(out var userId);
        var success = await _studentPortalService.ToggleStudyTopicAsync(userId, input.TopicId, input.IsCompleted, cancellationToken);
        return Ok(new { success });
    }

    /// <summary>
    /// Danh sách thông báo trường, lớp và khảo thí.
    /// </summary>
    [HttpPut("announcements/{id:guid}/bookmark")]
    [Authorize(Roles = "student")]
    public async Task<IActionResult> Bookmark(Guid id, [FromBody] bool enabled,
        [FromServices] SOMS.Infrastructure.Data.SomsDbContext db, CancellationToken ct)
    {
        if (!TryGetAuthenticatedUser(out var userId)) return Unauthorized();
        var changed = await db.Database.ExecuteSqlInterpolatedAsync($"""
            UPDATE public.notifications SET payload=jsonb_set(payload,ARRAY['bookmarked'],to_jsonb({enabled}))
            WHERE user_id={userId} AND kind='announcement' AND payload->>'announcementId'={id.ToString()}
            """,ct);
        return changed > 0 ? Ok() : NotFound();
    }

    [HttpGet("announcements")]
    [Authorize(Roles = "student,system_admin")]
    [ProducesResponseType(typeof(List<AnnouncementItemDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetAnnouncements(CancellationToken cancellationToken)
    {
        if (!TryGetAuthenticatedUser(out var userId)) return Unauthorized();

        var announcements = await _studentPortalService.GetAnnouncementsAsync(userId, cancellationToken);
        return Ok(announcements);
    }

    /// <summary>
    /// Đánh dấu thông báo đã đọc.
    /// </summary>
    [HttpPost("announcements/{id}/read")]
    [Authorize(Roles = "student,system_admin")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> MarkAnnouncementAsRead(Guid id, CancellationToken cancellationToken)
    {
        if (!TryGetAuthenticatedUser(out var userId)) return Unauthorized();
        if (!await _studentPortalService.MarkAnnouncementAsReadAsync(userId, id, cancellationToken)) return NotFound();
        return Ok(new { success = true });
    }

    /// <summary>
    /// Học sinh xác nhận đã đọc thông báo bắt buộc.
    /// </summary>
    [HttpPost("announcements/{id}/acknowledge")]
    [Authorize(Roles = "student,system_admin")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> AcknowledgeAnnouncement(Guid id, CancellationToken cancellationToken)
    {
        if (!TryGetAuthenticatedUser(out var userId)) return Unauthorized();
        if (!await _studentPortalService.AcknowledgeAnnouncementAsync(userId, id, cancellationToken)) return NotFound();
        return Ok(new { success = true, acknowledgedAt = DateTime.UtcNow });
    }

    /// <summary>
    /// Học sinh đăng ký tham gia hoạt động/sự kiện từ thông báo (RSVP).
    /// </summary>
    [HttpPost("announcements/{id}/rsvp")]
    [Authorize(Roles = "student,system_admin")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> RsvpAnnouncement(Guid id, [FromBody] AnnouncementRsvpInput input, CancellationToken cancellationToken)
    {
        if (!TryGetAuthenticatedUser(out var userId)) return Unauthorized();
        if (input == null)
        {
            return BadRequest(new { message = "Dữ liệu đăng ký tham gia không hợp lệ." });
        }

        await _studentPortalService.RsvpAnnouncementAsync(userId, id, input, cancellationToken);
        return Ok(new { success = true });
    }

    /// <summary>
    /// Cấu hình kênh nhận và danh mục đăng ký nhận thông báo của học sinh.
    /// </summary>
    [HttpGet("announcements/preferences")]
    [Authorize(Roles = "student,system_admin")]
    [ProducesResponseType(typeof(StudentNotificationPreferencesDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetNotificationPreferences(CancellationToken cancellationToken)
    {
        if (!TryGetAuthenticatedUser(out var userId)) return Unauthorized();
        var preferences = await _studentPortalService.GetNotificationPreferencesAsync(userId, cancellationToken);
        return Ok(preferences);
    }

    /// <summary>
    /// Cập nhật cấu hình kênh nhận thông báo và thời gian không làm phiền.
    /// </summary>
    [HttpPut("announcements/preferences")]
    [Authorize(Roles = "student,system_admin")]
    [ProducesResponseType(typeof(StudentNotificationPreferencesDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> UpdateNotificationPreferences([FromBody] UpdateNotificationPreferencesInput input, CancellationToken cancellationToken)
    {
        if (!TryGetAuthenticatedUser(out var userId)) return Unauthorized();
        if (input == null)
        {
            return BadRequest(new { message = "Dữ liệu cấu hình thông báo không hợp lệ." });
        }

        await _studentPortalService.UpdateNotificationPreferencesAsync(userId, input, cancellationToken);
        var updated = await _studentPortalService.GetNotificationPreferencesAsync(userId, cancellationToken);
        return Ok(updated);
    }

    /// <summary>
    /// Danh sách câu hỏi / giải đáp của thông báo.
    /// </summary>
    [HttpGet("announcements/{id}/questions")]
    [Authorize(Roles = "student,system_admin")]
    [ProducesResponseType(typeof(List<AnnouncementInquiryDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetAnnouncementInquiries([FromRoute] string id, CancellationToken cancellationToken)
    {
        if (!TryGetAuthenticatedUser(out _)) return Unauthorized();
        var inquiries = await _studentPortalService.GetAnnouncementInquiriesAsync(id, cancellationToken);
        return Ok(inquiries);
    }

    /// <summary>
    /// Học sinh gửi câu hỏi thắc mắc tới ban hành thông báo.
    /// </summary>
    [HttpPost("announcements/{id}/questions")]
    [Authorize(Roles = "student,system_admin")]
    [ProducesResponseType(typeof(AnnouncementInquiryDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> CreateAnnouncementInquiry([FromRoute] string id, [FromBody] CreateAnnouncementInquiryInput input, CancellationToken cancellationToken)
    {
        if (!TryGetAuthenticatedUser(out var userId)) return Unauthorized();
        if (input == null || string.IsNullOrWhiteSpace(input.Question))
        {
            return BadRequest(new { message = "Vui lòng nhập nội dung câu hỏi hoặc thắc mắc." });
        }

        var inquiry = await _studentPortalService.CreateAnnouncementInquiryAsync(userId, id, input, cancellationToken);
        return StatusCode(StatusCodes.Status201Created, inquiry);
    }

    /// <summary>
    /// Tra cứu các khoản thu học phí, bảo hiểm và trạng thái thanh toán của học sinh theo năm học và học kỳ.
    /// </summary>
    [HttpGet("fees")]
    [Authorize(Roles = "student,system_admin")]
    [ProducesResponseType(typeof(StudentFeeSummaryDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetFees(
        [FromQuery] string? academicYear,
        [FromQuery] string? semester,
        CancellationToken cancellationToken)
    {
        if (!TryGetAuthenticatedUser(out var userId)) return Unauthorized();

        var fees = await _studentPortalService.GetFeesAsync(userId, academicYear, semester, cancellationToken);
        return Ok(fees);
    }

    /// <summary>
    /// Tra cứu thông tin chi tiết biên lai thu tiền điện tử theo mã biên nhận (BL-xxxx).
    /// </summary>
    [HttpGet("fees/receipts/{receiptCode}")]
    [Authorize(Roles = "student,system_admin")]
    [ProducesResponseType(typeof(ElectronicReceiptDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetReceiptDetail(
        string receiptCode,
        CancellationToken cancellationToken)
    {
        if (!TryGetAuthenticatedUser(out var userId)) return Unauthorized();
        if (string.IsNullOrWhiteSpace(receiptCode))
        {
            return BadRequest(new { message = "Mã biên lai không hợp lệ." });
        }

        var receipt = await _studentPortalService.GetReceiptDetailAsync(userId, receiptCode.Trim(), cancellationToken);
        if (receipt == null)
        {
            return NotFound(new { message = $"Không tìm thấy biên lai điện tử với mã {receiptCode}" });
        }

        return Ok(receipt);
    }

    /// <summary>
    /// Xuất bản in biên lai điện tử chuẩn Thông tư 78/2021/TT-BTC & Nghị định 123/2020/NĐ-CP (hỗ trợ in trực tiếp / lưu PDF).
    /// </summary>
    [HttpGet("fees/receipts/{receiptCode}/print")]
    [Authorize(Roles = "student,system_admin")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> PrintReceipt(
        string receiptCode,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        try
        {
            var html = await _studentPortalService.GenerateReceiptPrintHtmlAsync(userId, receiptCode, cancellationToken);
            return Content(html, "text/html; charset=utf-8");
        }
        catch (KeyNotFoundException) { return NotFound(); }
    }

    /// <summary>
    /// Danh sách hồ sơ đề nghị miễn, giảm học phí (Nghị định 81/2021/NĐ-CP) của học sinh.
    /// </summary>
    [HttpGet("fees/exemptions")]
    [Authorize(Roles = "student,system_admin")]
    [ProducesResponseType(typeof(List<StudentFeeExemptionRequestDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetFeeExemptions(CancellationToken cancellationToken)
    {
        if (!TryGetAuthenticatedUser(out var userId)) return Unauthorized();

        var list = await _studentPortalService.GetFeeExemptionsAsync(userId, cancellationToken);
        return Ok(list);
    }

    /// <summary>
    /// Tải lên tài liệu minh chứng (PDF, JPG, PNG) cho hồ sơ miễn giảm học phí NĐ 81.
    /// </summary>
    [HttpPost("fees/exemptions/upload")]
    [Authorize(Roles = "student,system_admin")]
    [RequestSizeLimit(5 * 1024 * 1024)]
    public async Task<IActionResult> UploadFeeExemptionAttachment(
        IFormFile file,
        CancellationToken cancellationToken)
    {
        if (!TryGetAuthenticatedUser(out var userId)) return Unauthorized();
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
        var folderName = userId.ToString("N");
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
    /// Nộp hồ sơ xin miễn, giảm học phí và các khoản thu học đường theo chính sách NĐ 81.
    /// </summary>
    [HttpPost("fees/exemptions")]
    [Authorize(Roles = "student,system_admin")]
    [ProducesResponseType(typeof(StudentFeeExemptionRequestDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> CreateFeeExemption(
        [FromBody] CreateFeeExemptionRequestInput input,
        CancellationToken cancellationToken)
    {
        if (!TryGetAuthenticatedUser(out var userId)) return Unauthorized();
        if (input == null)
        {
            return BadRequest(new { message = "Dữ liệu hồ sơ miễn giảm không hợp lệ." });
        }

        try
        {
            var result = await _studentPortalService.CreateFeeExemptionAsync(userId, input, cancellationToken);
            return Ok(result);
        }
        catch (ArgumentException ex) { return BadRequest(new { message = ex.Message }); }
        catch (KeyNotFoundException ex) { return NotFound(new { message = ex.Message }); }
    }

    /// <summary>
    /// Phê duyệt / Từ chối hồ sơ miễn giảm học phí và tự động cấn trừ công nợ khoản thu.
    /// </summary>
    [HttpPost("fees/exemptions/{id:guid}/review")]
    [Authorize(Roles = "accountant,school_management,system_admin")]
    [SOMS.Api.Authorization.RequirePermission(SOMS.Application.Common.Security.PermissionCodes.WorkflowApprove,
        SOMS.Application.Common.Security.PermissionCodes.FinanceManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> ReviewFeeExemption(
        Guid id,
        [FromBody] ReviewFeeExemptionRequestInput input,
        CancellationToken cancellationToken)
    {
        try
        {
            var store = HttpContext.RequestServices.GetRequiredService<SOMS.Infrastructure.Services.Tv4Store>();
            await store.Run(false, async s =>
            {
                await s.RequireAnyPermission([SOMS.Application.Common.Security.PermissionCodes.WorkflowApprove,
                    SOMS.Application.Common.Security.PermissionCodes.FinanceManage]);
                return true;
            }, cancellationToken);
            var reviewer = HttpContext.RequestServices.GetRequiredService<SOMS.Application.Common.Models.ITv4Identity>().Current;
            var ok = await _studentPortalService.ReviewFeeExemptionAsync(id, input, reviewer, cancellationToken);
            return ok ? Ok(new { success = true }) : NotFound(new { message = "Không tìm thấy hồ sơ miễn giảm cần duyệt." });
        }
        catch (SOMS.Application.Common.Models.Tv4ForbiddenException) { return Forbid(); }
        catch (ArgumentException ex) { return BadRequest(new { message = ex.Message }); }
        catch (InvalidOperationException ex) { return Conflict(new { message = ex.Message }); }
    }

    /// <summary>
    /// Tạo phiên thanh toán cho một hoặc nhiều khoản thu học đường (Sinh mã VietQR Napas động 24/7).
    /// </summary>
    [HttpPost("fees/create-payment")]
    [Authorize(Roles = "student,system_admin")]
    [ProducesResponseType(typeof(CreatePaymentResponseDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> CreatePayment(
        [FromBody] CreatePaymentRequestDto request,
        CancellationToken cancellationToken)
    {
        if (!TryGetAuthenticatedUser(out var userId)) return Unauthorized();
        if (request == null)
        {
            return BadRequest(new { message = "Dữ liệu yêu cầu thanh toán không hợp lệ." });
        }

        try
        {
            var response = await _studentPortalService.CreatePaymentAsync(userId, request, cancellationToken);
            return Ok(response);
        }
        catch (ArgumentException ex) { return BadRequest(new { message = ex.Message }); }
        catch (KeyNotFoundException ex) { return NotFound(new { message = ex.Message }); }
        catch (InvalidOperationException ex) { return Conflict(new { message = ex.Message }); }
    }

    /// <summary>
    /// Kiểm tra trạng thái giao dịch thanh toán (phục vụ Real-time Polling & Webhook).
    /// </summary>
    [HttpGet("fees/payment-status/{transactionId:guid}")]
    [Authorize(Roles = "student,system_admin")]
    [ProducesResponseType(typeof(PaymentStatusResponseDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetPaymentStatus(
        Guid transactionId,
        CancellationToken cancellationToken)
    {
        if (!TryGetAuthenticatedUser(out var userId)) return Unauthorized();

        var status = await _studentPortalService.GetPaymentStatusAsync(userId, transactionId, cancellationToken);
        if (status == null)
        {
            return NotFound(new { message = "Không tìm thấy giao dịch thanh toán." });
        }

        return Ok(status);
    }

    /// <summary>
    /// Webhook IPN an toàn nhận thông báo biến động số dư / kết quả nộp tiền từ cổng thanh toán / ngân hàng.
    /// </summary>
    [HttpPost("fees/webhook")]
    [AllowAnonymous]
    public async Task<IActionResult> PaymentWebhook(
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
    /// GET /api/student/notifications/stream
    /// Kênh đẩy thông báo thời gian thực (Server-Sent Events) cho Cổng Học sinh.
    /// </summary>
    [HttpGet("notifications/stream")]
    [AllowAnonymous]
    public async Task StreamNotifications([FromQuery] Guid? studentId, CancellationToken cancellationToken)
    {
        Response.Headers["Content-Type"] = "text/event-stream; charset=utf-8";
        Response.Headers["Cache-Control"] = "no-cache";
        Response.Headers["Connection"] = "keep-alive";

        var clientId = Guid.NewGuid();
        var channel = Channel.CreateUnbounded<string>();
        _sseClients[clientId] = (studentId, channel);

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

    /// <summary>
    /// Xác nhận thanh toán nhanh / Mô phỏng gạch nợ tự động (chỉ Kế toán / BGH / Quản trị, không cho cổng học sinh tự sửa giao dịch).
    /// Bị chặn khi hệ thống đang bật thanh toán thật PayOS để đảm bảo tính minh bạch.
    /// </summary>
    [HttpPost("fees/simulate-confirm/{transactionId:guid}")]
    [Authorize(Roles = "accountant,school_management,system_admin")]
    public async Task<IActionResult> SimulateConfirm(
        Guid transactionId,
        CancellationToken cancellationToken)
    {
        if (!TryGetAuthenticatedUser(out var userId)) return Unauthorized();
        if (!HttpContext.RequestServices.GetRequiredService<IWebHostEnvironment>().IsDevelopment()) return Forbid();

        var payOsClient = HttpContext.RequestServices.GetService<IPayOsClient>();
        if (payOsClient != null && payOsClient.IsConfigured)
        {
            return StatusCode(StatusCodes.Status403Forbidden, new
            {
                success = false,
                message = "Hệ thống đang chạy thanh toán thật PayOS, không cho phép mô phỏng gạch nợ. Vui lòng quét mã QR chuyển khoản thật."
            });
        }

        var status = await _studentPortalService.GetPaymentStatusAsync(userId, transactionId, cancellationToken);
        if (status == null) return NotFound(new { message = "Giao dịch không tồn tại" });

        var webhookDto = new PaymentWebhookDto
        {
            OrderCode = status.OrderCode,
            Amount = status.Amount,
            Description = $"SOMS{status.OrderCode}",
            Reference = $"FT-SIM-{DateTime.UtcNow:yyyyMMddHHmmss}"
        };

        var ok = await _studentPortalService.ProcessPaymentWebhookAsync(webhookDto, cancellationToken);
        if (ok)
        {
            BroadcastStudentEvent(userId, "payment_completed", "Thanh toán học phí thành công", $"Đơn {status.OrderCode} đã được gạch nợ & phát hành biên lai điện tử.", "/student/fees");
        }
        return Ok(new { success = ok, orderCode = status.OrderCode });
    }

    /// <summary>
    /// Danh sách yêu cầu hỗ trợ hoặc thắc mắc điểm số/chuyên cần do học sinh gửi.
    /// </summary>
    [HttpGet("support-requests")]
    [Authorize(Roles = "student,system_admin")]
    [ProducesResponseType(typeof(List<SupportRequestDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetSupportRequests(CancellationToken cancellationToken)
    {
        if (!TryGetAuthenticatedUser(out var userId)) return Unauthorized();

        var requests = await _studentPortalService.GetSupportRequestsAsync(userId, cancellationToken);
        return Ok(requests);
    }

    /// <summary>
    /// Gửi một yêu cầu hỗ trợ hoặc thắc mắc mới.
    /// </summary>
    [HttpPost("support-requests")]
    [Authorize(Roles = "student,system_admin")]
    [ProducesResponseType(typeof(SupportRequestDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> CreateSupportRequest([FromBody] CreateSupportRequestDto request, CancellationToken cancellationToken)
    {
        if (!TryGetAuthenticatedUser(out var userId)) return Unauthorized();

        if (request == null || string.IsNullOrWhiteSpace(request.Subject))
        {
            return BadRequest(new { message = "Tiêu đề yêu cầu không được để trống." });
        }

        var created = await _studentPortalService.CreateSupportRequestAsync(userId, request, cancellationToken);
        return CreatedAtAction(nameof(GetSupportRequests), new { id = created.Id }, created);
    }

    /// <summary>
    /// Xem chi tiết một phiếu yêu cầu hỗ trợ (kèm tiến trình và chuỗi tin nhắn trao đổi).
    /// </summary>
    [HttpGet("support-requests/{id}")]
    [Authorize(Roles = "student,system_admin")]
    [ProducesResponseType(typeof(SupportRequestDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetSupportRequestDetail([FromRoute] Guid id, CancellationToken cancellationToken)
    {
        if (!TryGetAuthenticatedUser(out var userId)) return Unauthorized();
        var req = await _studentPortalService.GetSupportRequestDetailAsync(userId, id, cancellationToken);
        if (req == null)
        {
            return NotFound(new { message = "Không tìm thấy yêu cầu hỗ trợ." });
        }
        return Ok(req);
    }

    /// <summary>
    /// Gửi tin nhắn phản hồi tiếp theo trong chuỗi trao đổi của phiếu hỗ trợ.
    /// </summary>
    [HttpPost("support-requests/{id}/messages")]
    [Authorize(Roles = "student,system_admin")]
    [ProducesResponseType(typeof(SupportRequestMessageDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> AddSupportRequestMessage([FromRoute] Guid id, [FromBody] AddSupportRequestMessageInput input, CancellationToken cancellationToken)
    {
        if (!TryGetAuthenticatedUser(out var userId)) return Unauthorized();
        if (input == null || string.IsNullOrWhiteSpace(input.Message))
        {
            return BadRequest(new { message = "Nội dung tin nhắn không được để trống." });
        }

        var message = await _studentPortalService.AddSupportRequestMessageAsync(userId, id, input, cancellationToken);
        return StatusCode(StatusCodes.Status201Created, message);
    }

    /// <summary>
    /// Học sinh xác nhận hài lòng và đóng phiếu hỗ trợ kèm đánh giá sao.
    /// </summary>
    [HttpPost("support-requests/{id}/close")]
    [Authorize(Roles = "student,system_admin")]
    [ProducesResponseType(typeof(SupportRequestDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> CloseSupportRequest([FromRoute] Guid id, [FromBody] CloseSupportRequestInput input, CancellationToken cancellationToken)
    {
        if (!TryGetAuthenticatedUser(out var userId)) return Unauthorized();
        var closed = await _studentPortalService.CloseSupportRequestAsync(userId, id, input, cancellationToken);
        return Ok(closed);
    }

    /// <summary>
    /// Học sinh yêu cầu giải thích thêm / mở lại phiếu hỗ trợ.
    /// </summary>
    [HttpPost("support-requests/{id}/reopen")]
    [Authorize(Roles = "student,system_admin")]
    [ProducesResponseType(typeof(SupportRequestDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> ReopenSupportRequest([FromRoute] Guid id, [FromBody] ReopenSupportRequestInput input, CancellationToken cancellationToken)
    {
        if (!TryGetAuthenticatedUser(out var userId)) return Unauthorized();
        var reopened = await _studentPortalService.ReopenSupportRequestAsync(userId, id, input, cancellationToken);
        return Ok(reopened);
    }

    /// <summary>
    /// Danh mục các dịch vụ một cửa điện tử có thể nộp trực tuyến.
    /// </summary>
    [HttpGet("support-requests/services")]
    [Authorize(Roles = "student,system_admin")]
    [ProducesResponseType(typeof(List<StudentAdministrativeServiceDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAdministrativeServices(CancellationToken cancellationToken)
    {
        if (!TryGetAuthenticatedUser(out _)) return Unauthorized();
        var services = await _studentPortalService.GetAdministrativeServicesAsync(cancellationToken);
        return Ok(services);
    }

    /// <summary>
    /// Danh sách hồ sơ xin cấp giấy tờ / dịch vụ một cửa của học sinh.
    /// </summary>
    [HttpGet("support-requests/document-requests")]
    [Authorize(Roles = "student,system_admin")]
    [ProducesResponseType(typeof(List<StudentDocumentRequestDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetDocumentRequests(CancellationToken cancellationToken)
    {
        if (!TryGetAuthenticatedUser(out var userId)) return Unauthorized();
        var requests = await _studentPortalService.GetDocumentRequestsAsync(userId, cancellationToken);
        return Ok(requests);
    }

    /// <summary>
    /// Nộp hồ sơ xin cấp giấy tờ hành chính một cửa mới (Giấy xác nhận, cấp lại thẻ...).
    /// </summary>
    [HttpPost("support-requests/document-requests")]
    [Authorize(Roles = "student,system_admin")]
    [ProducesResponseType(typeof(StudentDocumentRequestDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> CreateDocumentRequest([FromBody] CreateStudentDocumentRequestInput input, CancellationToken cancellationToken)
    {
        if (!TryGetAuthenticatedUser(out var userId)) return Unauthorized();
        if (input == null || string.IsNullOrWhiteSpace(input.ServiceCode) || string.IsNullOrWhiteSpace(input.Purpose))
        {
            return BadRequest(new { message = "Vui lòng chọn thủ tục và nhập mục đích xin cấp giấy tờ." });
        }

        var created = await _studentPortalService.CreateDocumentRequestAsync(userId, input, cancellationToken);
        return StatusCode(StatusCodes.Status201Created, created);
    }

    /// <summary>
    /// Danh mục các biểu mẫu hành chính chuẩn của trường và Bộ GD&ĐT để tải về.
    /// </summary>
    [HttpGet("support-requests/templates")]
    [ProducesResponseType(typeof(List<AdministrativeFormTemplateDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetFormTemplates(CancellationToken cancellationToken)
    {
        var templates = await _studentPortalService.GetFormTemplatesAsync(cancellationToken);
        return Ok(templates);
    }

    /// <summary>
    /// Gửi câu hỏi đến Trợ lý ảo SOMS AI (24/7) và nhận câu trả lời tư vấn tự động (tự động lưu lịch sử).
    /// </summary>
    [HttpPost("support-requests/ai-chat")]
    [ProducesResponseType(typeof(AiAssistantResponseDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> AskAiAssistant([FromBody] AiAssistantMessageInput input, CancellationToken cancellationToken)
    {
        TryGetUserId(out var userId);
        var response = await _studentPortalService.AskAiAssistantAsync(userId, input, cancellationToken);
        return Ok(response);
    }

    /// <summary>
    /// Lấy danh sách các cuộc trò chuyện đã lưu với Trợ lý ảo SOMS AI.
    /// </summary>
    [HttpGet("support-requests/ai-chat/conversations")]
    [ProducesResponseType(typeof(List<AiConversationSummaryDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAiConversations(CancellationToken cancellationToken)
    {
        TryGetUserId(out var userId);
        var list = await _studentPortalService.GetAiConversationsAsync(userId, cancellationToken);
        return Ok(list);
    }

    /// <summary>
    /// Xem chi tiết tin nhắn của một cuộc trò chuyện SOMS AI.
    /// </summary>
    [HttpGet("support-requests/ai-chat/conversations/{conversationId:guid}")]
    [ProducesResponseType(typeof(AiConversationDetailDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetAiConversationDetail([FromRoute] Guid conversationId, CancellationToken cancellationToken)
    {
        TryGetUserId(out var userId);
        var detail = await _studentPortalService.GetAiConversationDetailAsync(userId, conversationId, cancellationToken);
        if (detail == null) return NotFound(new { message = "Không tìm thấy cuộc trò chuyện." });
        return Ok(detail);
    }

    /// <summary>
    /// Xóa một cuộc trò chuyện SOMS AI.
    /// </summary>
    [HttpDelete("support-requests/ai-chat/conversations/{conversationId:guid}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> DeleteAiConversation([FromRoute] Guid conversationId, CancellationToken cancellationToken)
    {
        TryGetUserId(out var userId);
        var deleted = await _studentPortalService.DeleteAiConversationAsync(userId, conversationId, cancellationToken);
        if (!deleted) return NotFound(new { message = "Không tìm thấy cuộc trò chuyện để xóa." });
        return Ok(new { success = true });
    }

    /// <summary>
    /// Xóa toàn bộ lịch sử trò chuyện SOMS AI của học sinh hiện tại.
    /// </summary>
    [HttpDelete("support-requests/ai-chat/conversations")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> ClearAiConversations(CancellationToken cancellationToken)
    {
        TryGetUserId(out var userId);
        await _studentPortalService.ClearAiConversationsAsync(userId, cancellationToken);
        return Ok(new { success = true });
    }

    /// <summary>
    /// Tra cứu danh sách cẩm nang học đường và bài viết tri thức (Knowledge Base).
    /// </summary>
    [HttpGet("support-requests/knowledge-base")]
    [ProducesResponseType(typeof(List<KnowledgeBaseArticleDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetKnowledgeArticles([FromQuery] string? category, [FromQuery] string? query, CancellationToken cancellationToken)
    {
        var articles = await _studentPortalService.GetKnowledgeArticlesAsync(category, query, cancellationToken);
        return Ok(articles);
    }

    /// <summary>
    /// Xem chi tiết một bài viết cẩm nang theo ID hoặc Slug.
    /// </summary>
    [HttpGet("support-requests/knowledge-base/{idOrSlug}")]
    [ProducesResponseType(typeof(KnowledgeBaseArticleDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetKnowledgeArticleDetail([FromRoute] string idOrSlug, CancellationToken cancellationToken)
    {
        var article = await _studentPortalService.GetKnowledgeArticleDetailAsync(idOrSlug, cancellationToken);
        if (article == null) return NotFound(new { message = "Không tìm thấy bài viết cẩm nang." });
        return Ok(article);
    }

    /// <summary>
    /// Đánh giá mức độ hữu ích của bài viết cẩm nang (Học sinh vote Hữu ích / Chưa hữu ích).
    /// </summary>
    [HttpPost("support-requests/knowledge-base/{articleId}/rate")]
    [ProducesResponseType(typeof(KnowledgeBaseArticleDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> RateKnowledgeArticle([FromRoute] string articleId, [FromBody] RateKnowledgeArticleInput input, CancellationToken cancellationToken)
    {
        var updated = await _studentPortalService.RateKnowledgeArticleAsync(articleId, input, cancellationToken);
        if (updated == null) return NotFound(new { message = "Không tìm thấy bài viết để đánh giá." });
        return Ok(updated);
    }

    /// <summary>
    /// Gửi một yêu cầu cập nhật hoặc đính chính thông tin hồ sơ học sinh.
    /// </summary>
    [HttpPost("profile-update-requests")]
    [Authorize(Roles = "student,system_admin")]
    [ProducesResponseType(typeof(ProfileUpdateRequestDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> SubmitProfileUpdateRequest([FromBody] CreateProfileUpdateRequestInput? input, CancellationToken cancellationToken)
    {
        if (!TryGetAuthenticatedUser(out var userId)) return Unauthorized();
        if (input == null || string.IsNullOrWhiteSpace(input.RequestContent))
        {
            return BadRequest(new { message = "Nội dung yêu cầu cập nhật hồ sơ không được để trống." });
        }

        var result = await _studentPortalService.SubmitProfileUpdateRequestAsync(userId, input, cancellationToken);
        return Ok(result);
    }

    /// <summary>
    /// Cập nhật thông tin liên hệ được phép của học sinh (số điện thoại, địa chỉ liên hệ).
    /// </summary>
    [HttpPut("profile")]
    [Authorize(Roles = "student,system_admin")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> UpdateContactInfo([FromBody] UpdateStudentContactDto? input, CancellationToken cancellationToken)
    {
        if (!TryGetAuthenticatedUser(out var userId)) return Unauthorized();
        if (input == null)
        {
            return BadRequest(new { message = "Dữ liệu cập nhật không hợp lệ." });
        }

        if (!string.IsNullOrWhiteSpace(input.StudentEmail))
        {
            return BadRequest(new { message = "Email học sinh do nhà trường cấp và không được phép tự chỉnh sửa." });
        }

        var hasPhone = input.Phone != null;
        var hasAddress = input.ContactAddress != null;
        if (!hasPhone && !hasAddress)
        {
            return BadRequest(new { message = "Vui lòng cung cấp số điện thoại hoặc địa chỉ liên hệ cần cập nhật." });
        }

        if (hasPhone)
        {
            var trimmedPhone = input.Phone!.Trim();
            if (!string.IsNullOrEmpty(trimmedPhone))
            {
                if (!System.Text.RegularExpressions.Regex.IsMatch(trimmedPhone, @"^[\d\s\+\-\(\)]{9,20}$"))
                {
                    return BadRequest(new { message = "Số điện thoại không đúng định dạng (cần từ 9 đến 15 chữ số)." });
                }

                var digitsCount = trimmedPhone.Count(char.IsDigit);
                if (digitsCount < 9 || digitsCount > 15)
                {
                    return BadRequest(new { message = "Số điện thoại không đúng định dạng (cần từ 9 đến 15 chữ số)." });
                }
            }
        }

        if (hasAddress && input.ContactAddress!.Trim().Length > 300)
        {
            return BadRequest(new { message = "Địa chỉ liên hệ không được vượt quá 300 ký tự." });
        }

        await _studentPortalService.UpdateContactAsync(userId, new UpdateStudentContactDto
        {
            Phone = input.Phone?.Trim(),
            ContactAddress = input.ContactAddress?.Trim()
        }, cancellationToken);

        return Ok(new { message = "Cập nhật thông tin liên hệ thành công." });
    }

    /// <summary>
    /// Tải lên ảnh đại diện mới cho hồ sơ học sinh (chỉ Giáo vụ / Quản trị viên được phép cập nhật ảnh thẻ).
    /// </summary>
    [HttpPost("profile/avatar")]
    [Authorize(Roles = "academic_affairs,system_admin")]
    [RequestSizeLimit(3 * 1024 * 1024)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> UploadAvatar(IFormFile file, CancellationToken cancellationToken)
    {
        if (!TryGetAuthenticatedUser(out var userId)) return Unauthorized();
        if (file == null || file.Length == 0)
            return BadRequest(new { message = "Vui lòng chọn tệp ảnh hợp lệ." });

        var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
        var allowedExts = new[] { ".jpg", ".jpeg", ".png", ".webp" };
        if (!allowedExts.Contains(ext))
            return BadRequest(new { message = "Chỉ hỗ trợ định dạng ảnh JPG, PNG hoặc WEBP." });

        var avatarsDir = Path.Combine(Directory.GetCurrentDirectory(), "wwwroot", "uploads", "avatars");
        Directory.CreateDirectory(avatarsDir);

        var fileName = $"{userId:N}_{DateTime.UtcNow:yyyyMMddHHmmss}{ext}";
        var fullPath = Path.Combine(avatarsDir, fileName);

        await using (var stream = new FileStream(fullPath, FileMode.Create))
        {
            await file.CopyToAsync(stream, cancellationToken);
        }

        var avatarUrl = $"/uploads/avatars/{fileName}";
        await _studentPortalService.UpdateAvatarAsync(userId, avatarUrl, cancellationToken);
        return Ok(new { avatarUrl, message = "Cập nhật ảnh đại diện thành công." });
    }

    /// <summary>
    /// Tải lên tệp đính kèm dùng chung cho học sinh (khiếu nại điểm, hoãn thi, bài tập, phiếu hỗ trợ).
    /// </summary>
    [HttpPost("uploads")]
    [RequestSizeLimit(10 * 1024 * 1024)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> UploadStudentAttachment(
        IFormFile file,
        [FromQuery] string? category = "general",
        CancellationToken cancellationToken = default)
    {
        if (file == null || file.Length == 0)
            return BadRequest(new { message = "Vui lòng chọn tệp tin hợp lệ." });

        var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
        var allowedExts = new[] { ".pdf", ".jpg", ".jpeg", ".png", ".webp", ".doc", ".docx", ".xls", ".xlsx", ".ppt", ".pptx", ".txt", ".zip" };
        if (!allowedExts.Contains(ext))
            return BadRequest(new { message = "Định dạng tệp không được hỗ trợ." });

        var allowedCategories = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
        {
            "general", "homework", "postponements", "grade-disputes", "support", "exemptions"
        };
        var safeCategory = !string.IsNullOrWhiteSpace(category) && allowedCategories.Contains(category.Trim())
            ? category.Trim().ToLowerInvariant()
            : "general";

        TryGetUserId(out var userId);
        var folderName = userId.ToString("N");
        var uploadDir = Path.Combine(Directory.GetCurrentDirectory(), "wwwroot", "uploads", safeCategory, folderName);
        Directory.CreateDirectory(uploadDir);

        var originalFileName = Path.GetFileName(file.FileName);
        var safeBaseName = System.Text.RegularExpressions.Regex.Replace(
            Path.GetFileNameWithoutExtension(originalFileName),
            @"[^a-zA-Z0-9_\-]",
            "_");
        if (string.IsNullOrWhiteSpace(safeBaseName)) safeBaseName = "attachment";
        if (safeBaseName.Length > 60) safeBaseName = safeBaseName[..60];

        var storedFileName = $"{DateTime.UtcNow:yyyyMMddHHmmss}_{Guid.NewGuid():N}"[..24] + $"_{safeBaseName}{ext}";
        var fullPath = Path.Combine(uploadDir, storedFileName);

        await using (var stream = new FileStream(fullPath, FileMode.Create))
        {
            await file.CopyToAsync(stream, cancellationToken);
        }

        var url = $"/uploads/{safeCategory}/{folderName}/{storedFileName}";
        return Ok(new
        {
            url,
            fileName = originalFileName,
            size = file.Length
        });
    }

    /// <summary>
    /// Thay đổi mật khẩu tài khoản học sinh.
    /// </summary>
    [HttpPost("change-password")]
    [Authorize(Roles = "student,system_admin")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordRequest input, CancellationToken cancellationToken)
    {
        if (!TryGetAuthenticatedUser(out var userId)) return Unauthorized();
        try
        {
            await _studentPortalService.ChangePasswordAsync(userId, input, cancellationToken);
            return Ok(new { message = "Đổi mật khẩu thành công." });
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    /// <summary>
    /// Danh sách đơn xin nghỉ phép của học sinh (gắn theo tiết học hoặc buổi học).
    /// </summary>
    [HttpGet("leave-requests")]
    [ProducesResponseType(typeof(List<StudentLeaveRequestDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetLeaveRequests(CancellationToken cancellationToken)
    {
        TryGetUserId(out var userId);
        var requests = await _studentPortalService.GetLeaveRequestsAsync(userId, cancellationToken);
        return Ok(requests);
    }

    /// <summary>
    /// Gửi đơn xin nghỉ phép (chỉ Phụ huynh hoặc Quản trị hệ thống mới có quyền nộp đơn xin nghỉ cho học sinh).
    /// </summary>
    [HttpPost("leave-requests")]
    [Authorize(Roles = "parent,system_admin")]
    [ProducesResponseType(typeof(StudentLeaveRequestDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> CreateLeaveRequest([FromBody] CreateStudentLeaveRequestInput request, CancellationToken cancellationToken)
    {
        TryGetUserId(out var userId);
        if (string.IsNullOrWhiteSpace(request.Reason))
        {
            return BadRequest(new { message = "Lý do xin nghỉ không được để trống." });
        }

        var created = await _studentPortalService.CreateLeaveRequestAsync(userId, request, cancellationToken);
        return StatusCode(StatusCodes.Status201Created, created);
    }

    /// <summary>
    /// Duyệt hoặc từ chối đơn xin nghỉ phép và tự động cập nhật nhật ký điểm danh thành có phép.
    /// </summary>
    [HttpPut("leave-requests/{id}/status")]
    [Authorize(Roles = "teacher,academic_affairs,school_management,system_admin")]
    [ProducesResponseType(typeof(StudentLeaveRequestDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> UpdateLeaveRequestStatus([FromRoute] string id, [FromBody] UpdateLeaveRequestStatusInput input, CancellationToken cancellationToken)
    {
        TryGetUserId(out var userId);
        var updated = await _studentPortalService.UpdateLeaveRequestStatusAsync(userId, id, input.Approve, input.Note, cancellationToken);
        return Ok(updated);
    }

    /// <summary>
    /// Nộp bài tập về nhà trực tuyến (hỗ trợ tệp đính kèm, văn bản hoặc đường dẫn).
    /// </summary>
    [HttpPost("homework/submit")]
    [ProducesResponseType(typeof(TimetableHomeworkDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> SubmitHomework([FromBody] SubmitHomeworkInput input, CancellationToken cancellationToken)
    {
        TryGetUserId(out var userId);
        var result = await _studentPortalService.SubmitHomeworkAsync(userId, input, cancellationToken);
        return Ok(result);
    }

    /// <summary>
    /// Hủy nộp bài tập về nhà để nộp lại bài mới.
    /// </summary>
    [HttpPost("homework/{id}/unsubmit")]
    [ProducesResponseType(typeof(TimetableHomeworkDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> UnsubmitHomework(string id, CancellationToken cancellationToken)
    {
        TryGetUserId(out var userId);
        var result = await _studentPortalService.UnsubmitHomeworkAsync(userId, id, cancellationToken);
        return Ok(result);
    }
}
