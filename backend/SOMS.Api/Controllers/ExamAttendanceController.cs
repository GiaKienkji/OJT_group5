using System.Data;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SOMS.Infrastructure.Data;

namespace SOMS.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/exam-attendance")]
public sealed class ExamAttendanceController(
    SomsDbContext db,
    ILogger<ExamAttendanceController> logger) : ControllerBase
{
    private static volatile bool _tableReady;
    private static readonly SemaphoreSlim _initLock = new(1, 1);

    private bool TryGetUserId(out Guid userId)
    {
        userId = Guid.Empty;
        var raw = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        return User.Identity?.IsAuthenticated == true && Guid.TryParse(raw, out userId);
    }

    private string GetDisplayName(string fallback)
        => User.FindFirstValue("full_name")
           ?? User.FindFirstValue(ClaimTypes.Name)
           ?? fallback;

    private static void AddParam(IDbCommand cmd, string name, object? value)
    {
        var p = cmd.CreateParameter();
        p.ParameterName = name;
        p.Value = value ?? DBNull.Value;
        cmd.Parameters.Add(p);
    }

    internal static async Task EnsureTableAsync(SomsDbContext db, CancellationToken ct)
    {
        if (_tableReady) return;
        await _initLock.WaitAsync(ct);
        try
        {
            if (_tableReady) return;
            var conn = db.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);
            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                CREATE TABLE IF NOT EXISTS public.exam_attendance_records (
                    id UUID PRIMARY KEY,
                    exam_key TEXT NOT NULL,
                    exam_title TEXT NOT NULL,
                    subject_code TEXT NOT NULL DEFAULT '',
                    subject_name TEXT NOT NULL,
                    class_name TEXT NOT NULL DEFAULT '11A1',
                    exam_date TEXT NOT NULL DEFAULT '',
                    student_user_id UUID NOT NULL,
                    student_code TEXT NOT NULL DEFAULT '',
                    student_name TEXT NOT NULL DEFAULT '',
                    attendance_status TEXT NOT NULL DEFAULT 'present',
                    note TEXT NULL,
                    recorded_by_name TEXT NOT NULL DEFAULT '',
                    recorded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
                    UNIQUE (exam_key, student_user_id)
                );
                CREATE INDEX IF NOT EXISTS idx_exam_attendance_student
                    ON public.exam_attendance_records (student_user_id);";
            await cmd.ExecuteNonQueryAsync(ct);
            _tableReady = true;
        }
        finally
        {
            _initLock.Release();
        }
    }

    // =========================================================================
    // TEACHER / PROCTOR ENDPOINTS
    // =========================================================================

    [HttpGet("teacher/sessions")]
    [Authorize(Roles = "teacher,head_of_department,academic_affairs,school_management,system_admin")]
    public async Task<IActionResult> GetTeacherExamSessions(CancellationToken ct)
    {
        if (!TryGetUserId(out _)) return Unauthorized();
        await EnsureTableAsync(db, ct);

        var conn = db.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        var sessions = new List<ExamSessionSummaryDto>();
        var seenKeys = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        // 1. Load real exam_schedules from database
        try
        {
            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                SELECT e.id, s.code, s.name, c.code, e.starts_at, e.ends_at,
                       COALESCE(r.code, 'A203'), e.status
                FROM public.exam_schedules e
                JOIN public.subjects s ON s.id = e.subject_id
                JOIN public.classes c ON c.id = e.class_id
                LEFT JOIN public.rooms r ON r.id = e.room_id
                WHERE e.status <> 'cancelled'
                ORDER BY e.starts_at DESC
                LIMIT 30;";
            await using var rdr = await cmd.ExecuteReaderAsync(ct);
            while (await rdr.ReadAsync(ct))
            {
                var id = rdr.GetGuid(0).ToString();
                var subjCode = rdr.IsDBNull(1) ? "" : rdr.GetString(1);
                var subjName = rdr.IsDBNull(2) ? "Môn học" : rdr.GetString(2);
                var clsCode = rdr.IsDBNull(3) ? "11A1" : rdr.GetString(3);
                var startsAt = rdr.GetDateTime(4);
                var room = rdr.IsDBNull(6) ? "A203" : rdr.GetString(6);
                var dateStr = startsAt.ToString("dd/MM/yyyy");
                if (seenKeys.Add(id))
                {
                    sessions.Add(new ExamSessionSummaryDto
                    {
                        ExamKey = id,
                        ExamTitle = $"Kiểm tra {subjName} ({clsCode})",
                        SubjectCode = subjCode,
                        SubjectName = subjName,
                        ClassName = clsCode,
                        ExamDate = dateStr,
                        RoomName = room
                    });
                }
            }
        }
        catch (Exception ex)
        {
            logger.LogDebug(ex, "Không tải được public.exam_schedules, dùng danh sách mặc định.");
        }

        // 2. Include standard HK1 exam sessions if none exist in exam_schedules
        var fallbackSessions = new[]
        {
            new ExamSessionSummaryDto { ExamKey = "TOAN|11A1", ExamTitle = "Kiểm tra Cuối kỳ I – Toán", SubjectCode = "TOAN", SubjectName = "Toán", ClassName = "11A1", ExamDate = "16/12/2026", RoomName = "A203" },
            new ExamSessionSummaryDto { ExamKey = "VAN|11A1", ExamTitle = "Kiểm tra Cuối kỳ I – Ngữ văn", SubjectCode = "VAN", SubjectName = "Ngữ văn", ClassName = "11A1", ExamDate = "15/12/2026", RoomName = "A203" },
            new ExamSessionSummaryDto { ExamKey = "ANH|11A1", ExamTitle = "Kiểm tra Cuối kỳ I – Tiếng Anh", SubjectCode = "ANH", SubjectName = "Tiếng Anh", ClassName = "11A1", ExamDate = "17/12/2026", RoomName = "A203" },
            new ExamSessionSummaryDto { ExamKey = "LY|11A1", ExamTitle = "Kiểm tra Cuối kỳ I – Vật lý", SubjectCode = "LY", SubjectName = "Vật lý", ClassName = "11A1", ExamDate = "18/12/2026", RoomName = "B101" },
            new ExamSessionSummaryDto { ExamKey = "HOA|11A1", ExamTitle = "Kiểm tra Cuối kỳ I – Hóa học", SubjectCode = "HOA", SubjectName = "Hóa học", ClassName = "11A1", ExamDate = "19/12/2026", RoomName = "B101" },
            new ExamSessionSummaryDto { ExamKey = "TIN|11A1", ExamTitle = "Kiểm tra Cuối kỳ I – Tin học", SubjectCode = "TIN", SubjectName = "Tin học", ClassName = "11A1", ExamDate = "20/12/2026", RoomName = "B201" },
        };
        foreach (var fb in fallbackSessions)
        {
            if (seenKeys.Add(fb.ExamKey))
                sessions.Add(fb);
        }

        // 3. Attach attendance summary counts per exam_key
        var counts = new Dictionary<string, (int Present, int Excused, int Unexcused, int Suspended)>(StringComparer.OrdinalIgnoreCase);
        await using (var countCmd = conn.CreateCommand())
        {
            countCmd.CommandText = @"
                SELECT exam_key,
                       COUNT(*) FILTER (WHERE attendance_status = 'present'),
                       COUNT(*) FILTER (WHERE attendance_status = 'absent_excused'),
                       COUNT(*) FILTER (WHERE attendance_status = 'absent_unexcused'),
                       COUNT(*) FILTER (WHERE attendance_status = 'suspended')
                FROM public.exam_attendance_records
                GROUP BY exam_key;";
            await using var rdr = await countCmd.ExecuteReaderAsync(ct);
            while (await rdr.ReadAsync(ct))
            {
                counts[rdr.GetString(0)] = (
                    Convert.ToInt32(rdr.GetInt64(1)),
                    Convert.ToInt32(rdr.GetInt64(2)),
                    Convert.ToInt32(rdr.GetInt64(3)),
                    Convert.ToInt32(rdr.GetInt64(4))
                );
            }
        }

        foreach (var s in sessions)
        {
            if (counts.TryGetValue(s.ExamKey, out var c))
            {
                s.PresentCount = c.Present;
                s.AbsentExcusedCount = c.Excused;
                s.AbsentUnexcusedCount = c.Unexcused;
                s.SuspendedCount = c.Suspended;
            }
        }

        return Ok(sessions);
    }

    [HttpGet("teacher/roster")]
    [Authorize(Roles = "teacher,head_of_department,academic_affairs,school_management,system_admin")]
    public async Task<IActionResult> GetExamRoster(
        [FromQuery] string examKey,
        [FromQuery] string? className,
        [FromQuery] string? subjectName,
        CancellationToken ct)
    {
        if (!TryGetUserId(out _)) return Unauthorized();
        if (string.IsNullOrWhiteSpace(examKey))
            return BadRequest(new { error = "Thiếu mã ca kiểm tra (examKey)." });

        await EnsureTableAsync(db, ct);
        var conn = db.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        var roster = new List<ExamRosterStudentDto>();
        var cls = string.IsNullOrWhiteSpace(className) ? "11A1" : className.Trim();

        // 1. Load students in class (fallback to all active students if class filter yields none)
        await using (var cmd = conn.CreateCommand())
        {
            cmd.CommandText = @"
                SELECT s.user_id, COALESCE(s.student_code, ''), COALESCE(s.full_name, p.full_name, 'Học sinh'),
                       COALESCE(c.code, @cls)
                FROM public.students s
                JOIN public.profiles p ON p.id = s.user_id
                LEFT JOIN public.class_enrollments ce ON ce.student_id = s.id AND ce.status = 'active'
                LEFT JOIN public.classes c ON c.id = ce.class_id
                WHERE s.user_id IS NOT NULL
                  AND (LOWER(COALESCE(c.code, '')) = LOWER(@cls) OR LOWER(COALESCE(c.name, '')) = LOWER(@cls))
                ORDER BY s.student_code ASC, s.full_name ASC
                LIMIT 60;";
            AddParam(cmd, "cls", cls);
            await using var rdr = await cmd.ExecuteReaderAsync(ct);
            while (await rdr.ReadAsync(ct))
            {
                roster.Add(new ExamRosterStudentDto
                {
                    StudentUserId = rdr.GetGuid(0),
                    StudentCode = rdr.GetString(1),
                    StudentName = rdr.GetString(2),
                    ClassName = rdr.GetString(3),
                    Status = "present"
                });
            }
        }

        if (roster.Count == 0)
        {
            await using var fbCmd = conn.CreateCommand();
            fbCmd.CommandText = @"
                SELECT s.user_id, COALESCE(s.student_code, ''), COALESCE(s.full_name, p.full_name, 'Học sinh'),
                       COALESCE(c.code, '11A1')
                FROM public.students s
                JOIN public.profiles p ON p.id = s.user_id
                LEFT JOIN public.class_enrollments ce ON ce.student_id = s.id AND ce.status = 'active'
                LEFT JOIN public.classes c ON c.id = ce.class_id
                WHERE s.user_id IS NOT NULL
                ORDER BY s.student_code ASC, s.full_name ASC
                LIMIT 40;";
            await using var rdr = await fbCmd.ExecuteReaderAsync(ct);
            while (await rdr.ReadAsync(ct))
            {
                roster.Add(new ExamRosterStudentDto
                {
                    StudentUserId = rdr.GetGuid(0),
                    StudentCode = rdr.GetString(1),
                    StudentName = rdr.GetString(2),
                    ClassName = rdr.GetString(3),
                    Status = "present"
                });
            }
        }

        // 2. Load existing attendance records for this examKey (or matching subject_name + class_name)
        var savedMap = new Dictionary<Guid, (string Status, string? Note, string RecordedBy, DateTime RecordedAt)>();
        await using (var recCmd = conn.CreateCommand())
        {
            recCmd.CommandText = @"
                SELECT student_user_id, attendance_status, note, recorded_by_name, recorded_at
                FROM public.exam_attendance_records
                WHERE exam_key = @ek
                   OR (@subj <> '' AND LOWER(subject_name) = LOWER(@subj) AND LOWER(class_name) = LOWER(@cls));";
            AddParam(recCmd, "ek", examKey.Trim());
            AddParam(recCmd, "subj", subjectName?.Trim() ?? "");
            AddParam(recCmd, "cls", cls);
            await using var rdr = await recCmd.ExecuteReaderAsync(ct);
            while (await rdr.ReadAsync(ct))
            {
                var uid = rdr.GetGuid(0);
                savedMap[uid] = (
                    rdr.GetString(1),
                    rdr.IsDBNull(2) ? null : rdr.GetString(2),
                    rdr.IsDBNull(3) ? "" : rdr.GetString(3),
                    rdr.GetDateTime(4)
                );
            }
        }

        // 3. Load approved exam postponements for this subject so teacher sees excused students
        var approvedPostponements = new Dictionary<Guid, (string? MakeupDate, string? MakeupRoom)>();
        if (!string.IsNullOrWhiteSpace(subjectName))
        {
            try
            {
                await using var postCmd = conn.CreateCommand();
                postCmd.CommandText = @"
                    SELECT student_id, makeup_exam_date, makeup_room_name
                    FROM public.student_exam_postponements
                    WHERE status = 'approved'
                      AND LOWER(subject_name) = LOWER(@subj);";
                AddParam(postCmd, "subj", subjectName.Trim());
                await using var rdr = await postCmd.ExecuteReaderAsync(ct);
                while (await rdr.ReadAsync(ct))
                {
                    approvedPostponements[rdr.GetGuid(0)] = (
                        rdr.IsDBNull(1) ? null : rdr.GetString(1),
                        rdr.IsDBNull(2) ? null : rdr.GetString(2)
                    );
                }
            }
            catch (Exception ex)
            {
                logger.LogDebug(ex, "Không tải được đơn hoãn thi.");
            }
        }

        foreach (var student in roster)
        {
            if (approvedPostponements.TryGetValue(student.StudentUserId, out var post))
            {
                student.HasApprovedPostponement = true;
                student.MakeupInfo = string.IsNullOrWhiteSpace(post.MakeupDate)
                    ? "Đã duyệt hoãn thi"
                    : $"Thi bù: {post.MakeupDate}" + (string.IsNullOrWhiteSpace(post.MakeupRoom) ? "" : $" – Phòng {post.MakeupRoom}");
            }

            if (savedMap.TryGetValue(student.StudentUserId, out var saved))
            {
                student.Status = saved.Status;
                student.Note = saved.Note;
                student.RecordedByName = saved.RecordedBy;
                student.RecordedAt = saved.RecordedAt.ToString("dd/MM/yyyy HH:mm");
                student.IsSaved = true;
            }
            else if (student.HasApprovedPostponement)
            {
                student.Status = "absent_excused";
                student.Note = student.MakeupInfo;
            }
        }

        return Ok(roster);
    }

    [HttpPost("teacher/records")]
    [Authorize(Roles = "teacher,head_of_department,academic_affairs,school_management,system_admin")]
    public async Task<IActionResult> SaveExamAttendance(
        [FromBody] SaveExamAttendanceRequest input,
        CancellationToken ct)
    {
        if (!TryGetUserId(out _)) return Unauthorized();
        if (string.IsNullOrWhiteSpace(input.ExamKey) || string.IsNullOrWhiteSpace(input.SubjectName))
            return BadRequest(new { error = "Thiếu thông tin ca kiểm tra." });
        if (input.Records == null || input.Records.Count == 0)
            return BadRequest(new { error = "Danh sách điểm danh trống." });

        await EnsureTableAsync(db, ct);
        var conn = db.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        var recorderName = GetDisplayName("Giám thị / Giáo viên");
        var allowedStatuses = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
            { "present", "absent_excused", "absent_unexcused", "suspended" };

        int savedCount = 0;
        foreach (var rec in input.Records)
        {
            var status = allowedStatuses.Contains(rec.Status) ? rec.Status.ToLowerInvariant() : "present";
            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                INSERT INTO public.exam_attendance_records
                    (id, exam_key, exam_title, subject_code, subject_name, class_name, exam_date,
                     student_user_id, student_code, student_name, attendance_status, note, recorded_by_name, recorded_at)
                VALUES
                    (@id, @ek, @etitle, @scode, @sname, @cls, @edate,
                     @uid, @stCode, @stName, @status, @note, @recBy, now())
                ON CONFLICT (exam_key, student_user_id) DO UPDATE SET
                    exam_title = EXCLUDED.exam_title,
                    subject_code = EXCLUDED.subject_code,
                    subject_name = EXCLUDED.subject_name,
                    class_name = EXCLUDED.class_name,
                    exam_date = EXCLUDED.exam_date,
                    attendance_status = EXCLUDED.attendance_status,
                    note = EXCLUDED.note,
                    recorded_by_name = EXCLUDED.recorded_by_name,
                    recorded_at = now();";
            AddParam(cmd, "id", Guid.NewGuid());
            AddParam(cmd, "ek", input.ExamKey.Trim());
            AddParam(cmd, "etitle", string.IsNullOrWhiteSpace(input.ExamTitle) ? $"Kiểm tra {input.SubjectName}" : input.ExamTitle.Trim());
            AddParam(cmd, "scode", input.SubjectCode?.Trim() ?? "");
            AddParam(cmd, "sname", input.SubjectName.Trim());
            AddParam(cmd, "cls", string.IsNullOrWhiteSpace(input.ClassName) ? "11A1" : input.ClassName.Trim());
            AddParam(cmd, "edate", input.ExamDate?.Trim() ?? "");
            AddParam(cmd, "uid", rec.StudentUserId);
            AddParam(cmd, "stCode", rec.StudentCode?.Trim() ?? "");
            AddParam(cmd, "stName", rec.StudentName?.Trim() ?? "");
            AddParam(cmd, "status", status);
            AddParam(cmd, "note", string.IsNullOrWhiteSpace(rec.Note) ? null : rec.Note.Trim());
            AddParam(cmd, "recBy", recorderName);
            await cmd.ExecuteNonQueryAsync(ct);
            savedCount++;

            if (status is "absent_unexcused" or "suspended")
            {
                var title = status == "suspended"
                    ? $"Cảnh báo: Đình chỉ thi môn {input.SubjectName}"
                    : $"Cảnh báo: Ghi nhận vắng/bỏ thi môn {input.SubjectName}";
                var body = status == "suspended"
                    ? $"Giám thị {recorderName} đã ghi nhận vi phạm quy chế phòng thi. {rec.Note}"
                    : $"Giám thị {recorderName} đã ghi nhận em vắng thi không phép. Nếu có lý do đột xuất, vui lòng gửi đơn xin hoãn/thi bù kèm minh chứng cho Phòng Giáo vụ.";
                StudentController.BroadcastStudentEvent(
                    rec.StudentUserId,
                    "exam_attendance_updated",
                    title,
                    body.Trim(),
                    "/student/exams");
            }
        }

        return Ok(new { savedCount, recordedByName = recorderName, message = $"Đã lưu điểm danh phòng thi cho {savedCount} học sinh." });
    }

    // =========================================================================
    // STUDENT ENDPOINT
    // =========================================================================

    [HttpGet("student/my-records")]
    [Authorize(Roles = "student,system_admin")]
    public async Task<IActionResult> GetMyExamAttendance(CancellationToken ct)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        await EnsureTableAsync(db, ct);

        var conn = db.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        var list = new List<StudentExamAttendanceDto>();
        await using var cmd = conn.CreateCommand();
        cmd.CommandText = @"
            SELECT id, exam_key, exam_title, subject_code, subject_name, class_name, exam_date,
                   attendance_status, note, recorded_by_name, recorded_at
            FROM public.exam_attendance_records
            WHERE student_user_id = @uid
            ORDER BY recorded_at DESC;";
        AddParam(cmd, "uid", userId);
        await using var rdr = await cmd.ExecuteReaderAsync(ct);
        while (await rdr.ReadAsync(ct))
        {
            list.Add(new StudentExamAttendanceDto
            {
                Id = rdr.GetGuid(0),
                ExamKey = rdr.GetString(1),
                ExamTitle = rdr.GetString(2),
                SubjectCode = rdr.GetString(3),
                SubjectName = rdr.GetString(4),
                ClassName = rdr.GetString(5),
                ExamDate = rdr.GetString(6),
                Status = rdr.GetString(7),
                Note = rdr.IsDBNull(8) ? null : rdr.GetString(8),
                RecordedByName = rdr.IsDBNull(9) ? "" : rdr.GetString(9),
                RecordedAt = rdr.GetDateTime(10).ToString("o")
            });
        }

        return Ok(list);
    }

    // =========================================================================
    // DTOs
    // =========================================================================

    public sealed class ExamSessionSummaryDto
    {
        public string ExamKey { get; set; } = string.Empty;
        public string ExamTitle { get; set; } = string.Empty;
        public string SubjectCode { get; set; } = string.Empty;
        public string SubjectName { get; set; } = string.Empty;
        public string ClassName { get; set; } = "11A1";
        public string ExamDate { get; set; } = string.Empty;
        public string RoomName { get; set; } = string.Empty;
        public int PresentCount { get; set; }
        public int AbsentExcusedCount { get; set; }
        public int AbsentUnexcusedCount { get; set; }
        public int SuspendedCount { get; set; }
    }

    public sealed class ExamRosterStudentDto
    {
        public Guid StudentUserId { get; set; }
        public string StudentCode { get; set; } = string.Empty;
        public string StudentName { get; set; } = string.Empty;
        public string ClassName { get; set; } = "11A1";
        public string Status { get; set; } = "present";
        public string? Note { get; set; }
        public string? RecordedByName { get; set; }
        public string? RecordedAt { get; set; }
        public bool IsSaved { get; set; }
        public bool HasApprovedPostponement { get; set; }
        public string? MakeupInfo { get; set; }
    }

    public sealed record SaveExamAttendanceItem(
        Guid StudentUserId,
        string? StudentCode,
        string? StudentName,
        string Status,
        string? Note);

    public sealed record SaveExamAttendanceRequest(
        string ExamKey,
        string? ExamTitle,
        string? SubjectCode,
        string SubjectName,
        string? ClassName,
        string? ExamDate,
        List<SaveExamAttendanceItem> Records);

    public sealed class StudentExamAttendanceDto
    {
        public Guid Id { get; set; }
        public string ExamKey { get; set; } = string.Empty;
        public string ExamTitle { get; set; } = string.Empty;
        public string SubjectCode { get; set; } = string.Empty;
        public string SubjectName { get; set; } = string.Empty;
        public string ClassName { get; set; } = string.Empty;
        public string ExamDate { get; set; } = string.Empty;
        public string Status { get; set; } = "present";
        public string? Note { get; set; }
        public string RecordedByName { get; set; } = string.Empty;
        public string RecordedAt { get; set; } = string.Empty;
    }
}
