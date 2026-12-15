using System.Data;
using System.Security.Claims;
using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SOMS.Application.Modules.StudentPortal.DTOs;
using SOMS.Application.Modules.StudentPortal.Interfaces;
using SOMS.Infrastructure.Data;

namespace SOMS.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/staff/student-requests")]
public sealed class StudentWorkflowReviewController(
    SomsDbContext db,
    IStudentPortalService studentPortalService,
    ILogger<StudentWorkflowReviewController> logger) : ControllerBase
{
    private bool TryGetUserId(out Guid userId)
    {
        userId = Guid.Empty;
        var raw = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        return User.Identity?.IsAuthenticated == true && Guid.TryParse(raw, out userId);
    }

    private string GetReviewerDisplayName()
        => User.FindFirstValue("full_name")
           ?? User.FindFirstValue(ClaimTypes.Name)
           ?? User.FindFirstValue(ClaimTypes.Email)
           ?? "Cán bộ nhà trường";

    // =========================================================================
    // 1. TEACHER PORTAL: Grade Disputes (Phúc khảo điểm) & Attendance Disputes (Khiếu nại điểm danh)
    // =========================================================================

    [HttpGet("teacher")]
    [Authorize(Roles = "teacher,head_of_department,academic_affairs,school_management,system_admin")]
    public async Task<IActionResult> GetTeacherInbox(CancellationToken ct)
    {
        var gradeDisputes = new List<StaffGradeDisputeItem>();
        var attendanceDisputes = new List<StaffAttendanceDisputeItem>();

        var conn = db.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        // 1A. Grade disputes
        try
        {
            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                SELECT id, student_id, student_name, class_name, subject_code, subject_name,
                       academic_year, semester, grade_component, current_score, expected_score,
                       reason, attachment_file_name, status, status_text_vi, resolution_note,
                       new_score, created_at, resolved_at
                FROM public.student_grade_disputes
                ORDER BY
                    CASE WHEN status IN ('pending', 'reviewing') THEN 0 ELSE 1 END,
                    created_at DESC
                LIMIT 100;";
            await using var rdr = await cmd.ExecuteReaderAsync(ct);
            while (await rdr.ReadAsync(ct))
            {
                gradeDisputes.Add(new StaffGradeDisputeItem(
                    Id: rdr.GetGuid(0),
                    StudentId: rdr.GetGuid(1),
                    StudentName: rdr.IsDBNull(2) ? "Học sinh" : rdr.GetString(2),
                    ClassName: rdr.IsDBNull(3) ? "11A1" : rdr.GetString(3),
                    SubjectCode: rdr.IsDBNull(4) ? "" : rdr.GetString(4),
                    SubjectName: rdr.IsDBNull(5) ? "" : rdr.GetString(5),
                    AcademicYear: rdr.IsDBNull(6) ? "" : rdr.GetString(6),
                    Semester: rdr.IsDBNull(7) ? "" : rdr.GetString(7),
                    GradeComponent: rdr.IsDBNull(8) ? "" : rdr.GetString(8),
                    CurrentScore: rdr.IsDBNull(9) ? 0 : rdr.GetDouble(9),
                    ExpectedScore: rdr.IsDBNull(10) ? null : rdr.GetDouble(10),
                    Reason: rdr.IsDBNull(11) ? "" : rdr.GetString(11),
                    AttachmentFileName: rdr.IsDBNull(12) ? null : rdr.GetString(12),
                    Status: rdr.IsDBNull(13) ? "pending" : rdr.GetString(13),
                    StatusTextVi: rdr.IsDBNull(14) ? "Chờ xử lý" : rdr.GetString(14),
                    ResolutionNote: rdr.IsDBNull(15) ? null : rdr.GetString(15),
                    NewScore: rdr.IsDBNull(16) ? null : rdr.GetDouble(16),
                    CreatedAt: rdr.IsDBNull(17) ? DateTime.UtcNow : rdr.GetDateTime(17),
                    ResolvedAt: rdr.IsDBNull(18) ? null : rdr.GetDateTime(18)
                ));
            }
        }
        catch (Exception ex)
        {
            logger.LogDebug(ex, "Bảng public.student_grade_disputes chưa sẵn sàng.");
        }

        // 1B. Attendance disputes
        try
        {
            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                SELECT d.id, d.student_id, COALESCE(p.full_name, 'Nguyễn Minh Anh'),
                       d.attendance_date, d.period_range, d.subject_list, d.recorded_status,
                       d.dispute_type, d.reason, d.contact_phone, d.status, d.status_text_vi,
                       d.resolution_note, d.created_at, d.resolved_at
                FROM public.student_attendance_disputes d
                LEFT JOIN public.profiles p ON p.id = d.student_id
                ORDER BY
                    CASE WHEN d.status IN ('pending', 'reviewing') THEN 0 ELSE 1 END,
                    d.created_at DESC
                LIMIT 100;";
            await using var rdr = await cmd.ExecuteReaderAsync(ct);
            while (await rdr.ReadAsync(ct))
            {
                attendanceDisputes.Add(new StaffAttendanceDisputeItem(
                    Id: rdr.GetGuid(0),
                    StudentId: rdr.GetGuid(1),
                    StudentName: rdr.IsDBNull(2) ? "Học sinh" : rdr.GetString(2),
                    AttendanceDate: rdr.IsDBNull(3) ? "" : rdr.GetString(3),
                    PeriodRange: rdr.IsDBNull(4) ? "" : rdr.GetString(4),
                    SubjectList: rdr.IsDBNull(5) ? null : rdr.GetString(5),
                    RecordedStatus: rdr.IsDBNull(6) ? "" : rdr.GetString(6),
                    DisputeType: rdr.IsDBNull(7) ? "" : rdr.GetString(7),
                    Reason: rdr.IsDBNull(8) ? "" : rdr.GetString(8),
                    ContactPhone: rdr.IsDBNull(9) ? null : rdr.GetString(9),
                    Status: rdr.IsDBNull(10) ? "pending" : rdr.GetString(10),
                    StatusTextVi: rdr.IsDBNull(11) ? "Chờ xác minh" : rdr.GetString(11),
                    ResolutionNote: rdr.IsDBNull(12) ? null : rdr.GetString(12),
                    CreatedAt: rdr.IsDBNull(13) ? DateTime.UtcNow : rdr.GetDateTime(13),
                    ResolvedAt: rdr.IsDBNull(14) ? null : rdr.GetDateTime(14)
                ));
            }
        }
        catch (Exception ex)
        {
            logger.LogDebug(ex, "Bảng public.student_attendance_disputes chưa sẵn sàng.");
        }

        return Ok(new { gradeDisputes, attendanceDisputes });
    }

    [HttpPost("grade-disputes/{id:guid}/review")]
    [Authorize(Roles = "teacher,head_of_department,academic_affairs,school_management,system_admin")]
    public async Task<IActionResult> ReviewGradeDispute(
        Guid id,
        [FromBody] ReviewGradeDisputeInput input,
        CancellationToken ct)
    {
        var conn = db.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        var status = input.Approve ? "approved" : "rejected";
        var statusText = input.Approve
            ? (input.NewScore.HasValue ? $"Đã duyệt phúc khảo (Điểm mới: {input.NewScore.Value:0.##})" : "Đã duyệt phúc khảo")
            : "Giữ nguyên điểm (Từ chối)";
        var reviewer = GetReviewerDisplayName();
        var note = string.IsNullOrWhiteSpace(input.ResolutionNote)
            ? (input.Approve ? $"Đã chấm lại bài thi theo đề nghị ({reviewer})." : $"Đã đối chiếu bài thi gốc, giữ nguyên kết quả chấm ({reviewer}).")
            : input.ResolutionNote.Trim();

        Guid? studentId = null;
        string subjectName = "môn học";
        try
        {
            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                UPDATE public.student_grade_disputes
                SET status = @status,
                    status_text_vi = @statusText,
                    resolution_note = @note,
                    new_score = @newScore,
                    resolved_at = now()
                WHERE id = @id
                RETURNING student_id, subject_name;";
            var pStatus = cmd.CreateParameter(); pStatus.ParameterName = "status"; pStatus.Value = status; cmd.Parameters.Add(pStatus);
            var pText = cmd.CreateParameter(); pText.ParameterName = "statusText"; pText.Value = statusText; cmd.Parameters.Add(pText);
            var pNote = cmd.CreateParameter(); pNote.ParameterName = "note"; pNote.Value = note; cmd.Parameters.Add(pNote);
            var pNewScore = cmd.CreateParameter(); pNewScore.ParameterName = "newScore"; pNewScore.Value = input.Approve && input.NewScore.HasValue ? input.NewScore.Value : DBNull.Value; cmd.Parameters.Add(pNewScore);
            var pId = cmd.CreateParameter(); pId.ParameterName = "id"; pId.Value = id; cmd.Parameters.Add(pId);

            await using var rdr = await cmd.ExecuteReaderAsync(ct);
            if (!await rdr.ReadAsync(ct))
                return NotFound(new { error = "Không tìm thấy đơn phúc khảo điểm." });

            studentId = rdr.GetGuid(0);
            if (!rdr.IsDBNull(1)) subjectName = rdr.GetString(1);
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Lỗi duyệt đơn phúc khảo điểm {Id}", id);
            return StatusCode(500, new { error = "Không thể cập nhật kết quả phúc khảo điểm." });
        }

        if (studentId.HasValue)
        {
            StudentController.BroadcastStudentEvent(
                studentId,
                "grade_dispute_reviewed",
                input.Approve ? $"Phúc khảo {subjectName} đã được duyệt" : $"Kết quả phúc khảo {subjectName}",
                note,
                "/student/grades");
        }

        return Ok(new { id, status, statusTextVi = statusText, newScore = input.NewScore, resolutionNote = note });
    }

    [HttpPost("attendance-disputes/{id:guid}/review")]
    [Authorize(Roles = "teacher,head_of_department,academic_affairs,school_management,system_admin")]
    public async Task<IActionResult> ReviewAttendanceDispute(
        Guid id,
        [FromBody] ReviewAttendanceDisputeInput input,
        CancellationToken ct)
    {
        TryGetUserId(out var reviewerId);
        var updated = await studentPortalService.ResolveAttendanceDisputeAsync(
            reviewerId,
            id.ToString(),
            input.Approve,
            input.ResolutionNote,
            ct);

        if (Guid.TryParse(updated.StudentId, out var studentGuid))
        {
            StudentController.BroadcastStudentEvent(
                studentGuid,
                "attendance_dispute_reviewed",
                input.Approve ? "Khiếu nại điểm danh đã được chấp thuận" : "Khiếu nại điểm danh không được chấp thuận",
                updated.ResolutionNote ?? updated.StatusTextVi,
                "/student/attendance");
        }

        return Ok(updated);
    }

    // =========================================================================
    // 2. ACADEMIC AFFAIRS PORTAL: Exam Postponements, One-Stop Documents, Profile Updates
    // =========================================================================

    [HttpGet("academic")]
    [Authorize(Roles = "academic_affairs,school_management,system_admin")]
    public async Task<IActionResult> GetAcademicInbox(CancellationToken ct)
    {
        var examPostponements = new List<StaffExamPostponementItem>();
        var documentRequests = new List<StudentDocumentRequestDto>();
        var profileUpdates = new List<StaffProfileUpdateItem>();

        var conn = db.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        // 2A. Exam postponements (Đơn xin hoãn thi / thi bù)
        try
        {
            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                SELECT id, student_id, student_name, class_name, exam_title, subject_code, subject_name,
                       original_exam_date, reason_category, reason, parent_phone, attachment_file_name,
                       status, status_text_vi, makeup_exam_date, makeup_room_name, reviewer_note,
                       created_at, reviewed_at
                FROM public.student_exam_postponements
                ORDER BY
                    CASE WHEN status IN ('pending', 'reviewing') THEN 0 ELSE 1 END,
                    created_at DESC
                LIMIT 100;";
            await using var rdr = await cmd.ExecuteReaderAsync(ct);
            while (await rdr.ReadAsync(ct))
            {
                examPostponements.Add(new StaffExamPostponementItem(
                    Id: rdr.GetGuid(0),
                    StudentId: rdr.GetGuid(1),
                    StudentName: rdr.IsDBNull(2) ? "Học sinh" : rdr.GetString(2),
                    ClassName: rdr.IsDBNull(3) ? "11A1" : rdr.GetString(3),
                    ExamTitle: rdr.IsDBNull(4) ? "" : rdr.GetString(4),
                    SubjectCode: rdr.IsDBNull(5) ? "" : rdr.GetString(5),
                    SubjectName: rdr.IsDBNull(6) ? "" : rdr.GetString(6),
                    OriginalExamDate: rdr.IsDBNull(7) ? "" : rdr.GetString(7),
                    ReasonCategory: rdr.IsDBNull(8) ? "" : rdr.GetString(8),
                    Reason: rdr.IsDBNull(9) ? "" : rdr.GetString(9),
                    ParentPhone: rdr.IsDBNull(10) ? null : rdr.GetString(10),
                    AttachmentFileName: rdr.IsDBNull(11) ? null : rdr.GetString(11),
                    Status: rdr.IsDBNull(12) ? "pending" : rdr.GetString(12),
                    StatusTextVi: rdr.IsDBNull(13) ? "Chờ Giáo vụ duyệt" : rdr.GetString(13),
                    MakeupExamDate: rdr.IsDBNull(14) ? null : rdr.GetString(14),
                    MakeupRoomName: rdr.IsDBNull(15) ? null : rdr.GetString(15),
                    ReviewerNote: rdr.IsDBNull(16) ? null : rdr.GetString(16),
                    CreatedAt: rdr.IsDBNull(17) ? DateTime.UtcNow : rdr.GetDateTime(17),
                    ReviewedAt: rdr.IsDBNull(18) ? null : rdr.GetDateTime(18)
                ));
            }
        }
        catch (Exception ex)
        {
            logger.LogDebug(ex, "Bảng public.student_exam_postponements chưa sẵn sàng.");
        }

        // 2B. One-stop document requests (Thủ tục hành chính / cấp giấy tờ)
        try
        {
            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                SELECT payload_json
                FROM public.student_document_requests
                ORDER BY created_at DESC
                LIMIT 100;";
            await using var rdr = await cmd.ExecuteReaderAsync(ct);
            while (await rdr.ReadAsync(ct))
            {
                var json = rdr.IsDBNull(0) ? null : rdr.GetString(0);
                if (string.IsNullOrWhiteSpace(json)) continue;
                var dto = JsonSerializer.Deserialize<StudentDocumentRequestDto>(json);
                if (dto != null) documentRequests.Add(dto);
            }
        }
        catch (Exception ex)
        {
            logger.LogDebug(ex, "Bảng public.student_document_requests chưa sẵn sàng.");
        }

        // 2C. Profile update & avatar change requests (Đề xuất đính chính hồ sơ / đổi ảnh thẻ)
        try
        {
            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                SELECT id, user_id, COALESCE(student_code, ''), COALESCE(student_name, 'Học sinh'),
                       COALESCE(class_name, '11A1'), request_content, COALESCE(reason, ''),
                       status, status_text_vi, reviewed_by, COALESCE(note, ''), created_at, reviewed_at
                FROM public.student_profile_update_requests
                ORDER BY
                    CASE WHEN status = 'pending' THEN 0 ELSE 1 END,
                    created_at DESC
                LIMIT 100;";
            await using var rdr = await cmd.ExecuteReaderAsync(ct);
            while (await rdr.ReadAsync(ct))
            {
                profileUpdates.Add(new StaffProfileUpdateItem(
                    Id: rdr.GetGuid(0),
                    StudentId: rdr.GetGuid(1),
                    StudentCode: rdr.GetString(2),
                    StudentName: rdr.GetString(3),
                    ClassName: rdr.GetString(4),
                    RequestContent: rdr.GetString(5),
                    Reason: rdr.GetString(6),
                    Status: rdr.GetString(7),
                    StatusTextVi: rdr.GetString(8),
                    ReviewedBy: rdr.GetString(9),
                    Note: rdr.GetString(10),
                    CreatedAt: rdr.GetDateTime(11),
                    ReviewedAt: rdr.IsDBNull(12) ? null : rdr.GetDateTime(12)
                ));
            }
        }
        catch (Exception ex)
        {
            logger.LogDebug(ex, "Bảng public.student_profile_update_requests chưa sẵn sàng.");
        }

        return Ok(new { examPostponements, documentRequests, profileUpdates });
    }

    [HttpPost("exam-postponements/{id:guid}/review")]
    [Authorize(Roles = "academic_affairs,school_management,system_admin")]
    public async Task<IActionResult> ReviewExamPostponement(
        Guid id,
        [FromBody] ReviewExamPostponementInput input,
        CancellationToken ct)
    {
        if (input.Approve && (string.IsNullOrWhiteSpace(input.MakeupExamDate) || string.IsNullOrWhiteSpace(input.MakeupRoomName)))
        {
            return BadRequest(new { error = "Vui lòng nhập đầy đủ Ngày giờ thi bù và Phòng thi bù trước khi phê duyệt." });
        }

        var conn = db.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        var status = input.Approve ? "approved" : "rejected";
        var statusText = input.Approve ? "Đã duyệt hoãn thi & Xếp lịch thi bù" : "Từ chối đơn xin hoãn thi";
        var reviewer = GetReviewerDisplayName();
        var note = string.IsNullOrWhiteSpace(input.ReviewerNote)
            ? (input.Approve ? $"Phòng Giáo vụ đã phê duyệt đơn xin hoãn thi ({reviewer})." : $"Chưa đủ căn cứ phê duyệt hoãn thi ({reviewer}).")
            : input.ReviewerNote.Trim();

        Guid? studentId = null;
        string subjectName = "môn thi";
        string subjectCode = "";
        string studentName = "";
        string className = "11A1";
        string originalExamDate = "";
        string examTitle = "";
        try
        {
            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                UPDATE public.student_exam_postponements
                SET status = @status,
                    status_text_vi = @statusText,
                    makeup_exam_date = @makeupDate,
                    makeup_room_name = @makeupRoom,
                    reviewer_note = @note,
                    reviewed_at = now()
                WHERE id = @id
                RETURNING student_id, subject_name, subject_code, student_name, class_name, original_exam_date, exam_title;";
            var pStatus = cmd.CreateParameter(); pStatus.ParameterName = "status"; pStatus.Value = status; cmd.Parameters.Add(pStatus);
            var pText = cmd.CreateParameter(); pText.ParameterName = "statusText"; pText.Value = statusText; cmd.Parameters.Add(pText);
            var pDate = cmd.CreateParameter(); pDate.ParameterName = "makeupDate"; pDate.Value = input.Approve && !string.IsNullOrWhiteSpace(input.MakeupExamDate) ? input.MakeupExamDate.Trim() : DBNull.Value; cmd.Parameters.Add(pDate);
            var pRoom = cmd.CreateParameter(); pRoom.ParameterName = "makeupRoom"; pRoom.Value = input.Approve && !string.IsNullOrWhiteSpace(input.MakeupRoomName) ? input.MakeupRoomName.Trim() : DBNull.Value; cmd.Parameters.Add(pRoom);
            var pNote = cmd.CreateParameter(); pNote.ParameterName = "note"; pNote.Value = note; cmd.Parameters.Add(pNote);
            var pId = cmd.CreateParameter(); pId.ParameterName = "id"; pId.Value = id; cmd.Parameters.Add(pId);

            await using var rdr = await cmd.ExecuteReaderAsync(ct);
            if (!await rdr.ReadAsync(ct))
                return NotFound(new { error = "Không tìm thấy đơn xin hoãn thi." });

            studentId = rdr.GetGuid(0);
            if (!rdr.IsDBNull(1)) subjectName = rdr.GetString(1);
            if (!rdr.IsDBNull(2)) subjectCode = rdr.GetString(2);
            if (!rdr.IsDBNull(3)) studentName = rdr.GetString(3);
            if (!rdr.IsDBNull(4)) className = rdr.GetString(4);
            if (!rdr.IsDBNull(5)) originalExamDate = rdr.GetString(5);
            if (!rdr.IsDBNull(6)) examTitle = rdr.GetString(6);
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Lỗi duyệt đơn xin hoãn thi {Id}", id);
            return StatusCode(500, new { error = "Không thể cập nhật đơn xin hoãn thi." });
        }

        // Sync approved postponement to exam_attendance_records as absent_excused
        if (input.Approve && studentId.HasValue)
        {
            try
            {
                await ExamAttendanceController.EnsureTableAsync(db, ct);
                var examKey = !string.IsNullOrWhiteSpace(subjectCode)
                    ? $"{subjectCode.ToUpperInvariant()}|{className}"
                    : $"{subjectName}|{className}";
                var makeupInfo = string.IsNullOrWhiteSpace(input.MakeupExamDate)
                    ? "Đã duyệt hoãn thi"
                    : $"Đã duyệt hoãn thi – Thi bù: {input.MakeupExamDate.Trim()}" +
                      (string.IsNullOrWhiteSpace(input.MakeupRoomName) ? "" : $" (Phòng {input.MakeupRoomName.Trim()})");

                await using var syncCmd = conn.CreateCommand();
                syncCmd.CommandText = @"
                    INSERT INTO public.exam_attendance_records
                        (id, exam_key, exam_title, subject_code, subject_name, class_name, exam_date,
                         student_user_id, student_code, student_name, attendance_status, note, recorded_by_name, recorded_at)
                    VALUES
                        (@id, @ek, @etitle, @scode, @sname, @cls, @edate,
                         @uid, '', @stName, 'absent_excused', @note, @recBy, now())
                    ON CONFLICT (exam_key, student_user_id) DO UPDATE SET
                        attendance_status = 'absent_excused',
                        note = EXCLUDED.note,
                        recorded_by_name = EXCLUDED.recorded_by_name,
                        recorded_at = now();";
                void AddP(string n, object? v) { var p = syncCmd.CreateParameter(); p.ParameterName = n; p.Value = v ?? DBNull.Value; syncCmd.Parameters.Add(p); }
                AddP("id", Guid.NewGuid());
                AddP("ek", examKey);
                AddP("etitle", string.IsNullOrWhiteSpace(examTitle) ? $"Kiểm tra {subjectName}" : examTitle);
                AddP("scode", subjectCode);
                AddP("sname", subjectName);
                AddP("cls", className);
                AddP("edate", originalExamDate);
                AddP("uid", studentId.Value);
                AddP("stName", studentName);
                AddP("note", makeupInfo);
                AddP("recBy", reviewer);
                await syncCmd.ExecuteNonQueryAsync(ct);
            }
            catch (Exception ex)
            {
                logger.LogDebug(ex, "Không đồng bộ được điểm danh hoãn thi cho đơn {Id}", id);
            }
        }

        if (studentId.HasValue)
        {
            StudentController.BroadcastStudentEvent(
                studentId,
                "exam_postponement_reviewed",
                input.Approve ? $"Đơn hoãn thi {subjectName} đã được duyệt" : $"Đơn hoãn thi {subjectName} bị từ chối",
                note,
                "/student/exams");
        }

        return Ok(new { id, status, statusTextVi = statusText, makeupExamDate = input.MakeupExamDate, makeupRoomName = input.MakeupRoomName, reviewerNote = note });
    }

    [HttpPost("document-requests/{id}/review")]
    [Authorize(Roles = "academic_affairs,school_management,system_admin")]
    public async Task<IActionResult> ReviewDocumentRequest(
        string id,
        [FromBody] ReviewSimpleRequestInput input,
        CancellationToken ct)
    {
        var conn = db.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        string? payloadJson = null;
        Guid? studentId = null;

        await using (var getCmd = conn.CreateCommand())
        {
            getCmd.CommandText = "SELECT student_id, payload_json FROM public.student_document_requests WHERE id = @id LIMIT 1;";
            var pId = getCmd.CreateParameter(); pId.ParameterName = "id"; pId.Value = id; getCmd.Parameters.Add(pId);
            await using var rdr = await getCmd.ExecuteReaderAsync(ct);
            if (await rdr.ReadAsync(ct))
            {
                studentId = rdr.GetGuid(0);
                payloadJson = rdr.GetString(1);
            }
        }

        if (string.IsNullOrWhiteSpace(payloadJson))
            return NotFound(new { error = "Không tìm thấy hồ sơ hành chính một cửa." });

        var dto = JsonSerializer.Deserialize<StudentDocumentRequestDto>(payloadJson);
        if (dto == null)
            return NotFound(new { error = "Dữ liệu hồ sơ không hợp lệ." });

        dto.Status = input.Approve ? "completed" : "rejected";
        dto.StatusTextVi = input.Approve ? "Đã cấp bản điện tử / Hoàn tất" : "Từ chối xử lý";
        dto.CompletedAt = DateTime.Now;
        if (!string.IsNullOrWhiteSpace(input.Note))
        {
            dto.DocumentPdfContent = input.Approve
                ? $"{dto.DocumentPdfContent} — Ghi chú Giáo vụ: {input.Note.Trim()}"
                : $"Lý do từ chối: {input.Note.Trim()}";
        }

        await using (var updCmd = conn.CreateCommand())
        {
            updCmd.CommandText = "UPDATE public.student_document_requests SET payload_json = @payload WHERE id = @id;";
            var pPayload = updCmd.CreateParameter(); pPayload.ParameterName = "payload"; pPayload.Value = JsonSerializer.Serialize(dto); updCmd.Parameters.Add(pPayload);
            var pId = updCmd.CreateParameter(); pId.ParameterName = "id"; pId.Value = id; updCmd.Parameters.Add(pId);
            await updCmd.ExecuteNonQueryAsync(ct);
        }

        if (studentId.HasValue)
        {
            StudentController.BroadcastStudentEvent(
                studentId,
                "document_request_reviewed",
                input.Approve ? $"Hồ sơ {dto.RequestCode} đã hoàn tất" : $"Hồ sơ {dto.RequestCode} bị từ chối",
                $"{dto.ServiceTitle} — {dto.StatusTextVi}",
                "/student/support");
        }

        return Ok(dto);
    }

    [HttpPost("profile-updates/{id:guid}/review")]
    [Authorize(Roles = "academic_affairs,school_management,system_admin")]
    public async Task<IActionResult> ReviewProfileUpdate(
        Guid id,
        [FromBody] ReviewSimpleRequestInput input,
        CancellationToken ct)
    {
        var conn = db.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        var status = input.Approve ? "approved" : "rejected";
        var statusText = input.Approve ? "Đã duyệt & Cập nhật hồ sơ" : "Từ chối yêu cầu";
        var reviewer = GetReviewerDisplayName();
        var note = string.IsNullOrWhiteSpace(input.Note)
            ? (input.Approve ? $"Phòng Giáo vụ đã tiếp nhận và cập nhật hồ sơ ({reviewer})." : $"Thông tin chưa khớp hồ sơ gốc, đề nghị liên hệ trực tiếp Phòng Giáo vụ ({reviewer}).")
            : input.Note.Trim();

        Guid? studentId = null;
        string reqContent = "đính chính hồ sơ";
        await using (var cmd = conn.CreateCommand())
        {
            cmd.CommandText = @"
                UPDATE public.student_profile_update_requests
                SET status = @status,
                    status_text_vi = @statusText,
                    reviewed_by = @reviewer,
                    note = @note,
                    reviewed_at = now()
                WHERE id = @id
                RETURNING user_id, request_content;";
            var pStatus = cmd.CreateParameter(); pStatus.ParameterName = "status"; pStatus.Value = status; cmd.Parameters.Add(pStatus);
            var pText = cmd.CreateParameter(); pText.ParameterName = "statusText"; pText.Value = statusText; cmd.Parameters.Add(pText);
            var pRev = cmd.CreateParameter(); pRev.ParameterName = "reviewer"; pRev.Value = reviewer; cmd.Parameters.Add(pRev);
            var pNote = cmd.CreateParameter(); pNote.ParameterName = "note"; pNote.Value = note; cmd.Parameters.Add(pNote);
            var pId = cmd.CreateParameter(); pId.ParameterName = "id"; pId.Value = id; cmd.Parameters.Add(pId);

            await using var rdr = await cmd.ExecuteReaderAsync(ct);
            if (!await rdr.ReadAsync(ct))
                return NotFound(new { error = "Không tìm thấy đề xuất đính chính hồ sơ." });

            studentId = rdr.GetGuid(0);
            if (!rdr.IsDBNull(1)) reqContent = rdr.GetString(1);
        }

        if (studentId.HasValue)
        {
            StudentController.BroadcastStudentEvent(
                studentId,
                "profile_update_reviewed",
                input.Approve ? "Đề xuất cập nhật hồ sơ đã được duyệt" : "Đề xuất cập nhật hồ sơ bị từ chối",
                $"{reqContent}: {note}",
                "/student/profile");
        }

        return Ok(new { id, status, statusTextVi = statusText, reviewedBy = reviewer, note });
    }
}

public sealed record StaffGradeDisputeItem(
    Guid Id,
    Guid StudentId,
    string StudentName,
    string ClassName,
    string SubjectCode,
    string SubjectName,
    string AcademicYear,
    string Semester,
    string GradeComponent,
    double CurrentScore,
    double? ExpectedScore,
    string Reason,
    string? AttachmentFileName,
    string Status,
    string StatusTextVi,
    string? ResolutionNote,
    double? NewScore,
    DateTime CreatedAt,
    DateTime? ResolvedAt
);

public sealed record StaffAttendanceDisputeItem(
    Guid Id,
    Guid StudentId,
    string StudentName,
    string AttendanceDate,
    string PeriodRange,
    string? SubjectList,
    string RecordedStatus,
    string DisputeType,
    string Reason,
    string? ContactPhone,
    string Status,
    string StatusTextVi,
    string? ResolutionNote,
    DateTime CreatedAt,
    DateTime? ResolvedAt
);

public sealed record StaffExamPostponementItem(
    Guid Id,
    Guid StudentId,
    string StudentName,
    string ClassName,
    string ExamTitle,
    string SubjectCode,
    string SubjectName,
    string OriginalExamDate,
    string ReasonCategory,
    string Reason,
    string? ParentPhone,
    string? AttachmentFileName,
    string Status,
    string StatusTextVi,
    string? MakeupExamDate,
    string? MakeupRoomName,
    string? ReviewerNote,
    DateTime CreatedAt,
    DateTime? ReviewedAt
);

public sealed record StaffProfileUpdateItem(
    Guid Id,
    Guid StudentId,
    string StudentCode,
    string StudentName,
    string ClassName,
    string RequestContent,
    string Reason,
    string Status,
    string StatusTextVi,
    string ReviewedBy,
    string Note,
    DateTime CreatedAt,
    DateTime? ReviewedAt
);

public sealed record ReviewGradeDisputeInput(bool Approve, double? NewScore, string? ResolutionNote);
public sealed record ReviewAttendanceDisputeInput(bool Approve, string? ResolutionNote);
public sealed record ReviewExamPostponementInput(bool Approve, string? MakeupExamDate, string? MakeupRoomName, string? ReviewerNote);
public sealed record ReviewSimpleRequestInput(bool Approve, string? Note);
