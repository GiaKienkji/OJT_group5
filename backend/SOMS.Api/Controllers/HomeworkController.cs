using System.Data;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SOMS.Infrastructure.Data;

namespace SOMS.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/homework")]
public sealed class HomeworkController(SomsDbContext db, ILogger<HomeworkController> logger) : ControllerBase
{
    private static volatile bool _tablesReady;
    private static readonly SemaphoreSlim _initLock = new(1, 1);

    private bool TryGetUserId(out Guid userId)
    {
        userId = Guid.Empty;
        var raw = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        return User.Identity?.IsAuthenticated == true && Guid.TryParse(raw, out userId);
    }

    private async Task EnsureTablesAsync(CancellationToken ct)
    {
        if (_tablesReady) return;
        await _initLock.WaitAsync(ct);
        try
        {
            if (_tablesReady) return;
            var conn = db.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                CREATE TABLE IF NOT EXISTS public.student_homework_assignments (
                    id TEXT PRIMARY KEY,
                    title TEXT NOT NULL,
                    subject_name TEXT NOT NULL,
                    class_name TEXT NOT NULL DEFAULT '11A1',
                    teacher_name TEXT NOT NULL,
                    teacher_user_id UUID NULL,
                    deadline TEXT NOT NULL,
                    due_time TEXT NOT NULL DEFAULT '23:59',
                    description TEXT NOT NULL DEFAULT '',
                    submission_type TEXT NOT NULL DEFAULT 'online',
                    submission_method TEXT NOT NULL DEFAULT 'all',
                    notes TEXT NULL,
                    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
                );

                CREATE TABLE IF NOT EXISTS public.student_homework_submissions (
                    id UUID PRIMARY KEY,
                    assignment_id TEXT NOT NULL REFERENCES public.student_homework_assignments(id) ON DELETE CASCADE,
                    student_user_id UUID NOT NULL,
                    student_code TEXT NOT NULL DEFAULT '',
                    student_name TEXT NOT NULL DEFAULT '',
                    class_name TEXT NOT NULL DEFAULT '11A1',
                    submission_method TEXT NOT NULL DEFAULT 'text',
                    submission_file_name TEXT NULL,
                    submission_file_size TEXT NULL,
                    submission_file_url TEXT NULL,
                    submission_text TEXT NULL,
                    submission_link TEXT NULL,
                    student_note TEXT NULL,
                    submitted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
                    grade DOUBLE PRECISION NULL,
                    teacher_feedback TEXT NULL,
                    graded_at TIMESTAMPTZ NULL,
                    graded_by_name TEXT NULL,
                    UNIQUE (assignment_id, student_user_id)
                );";
            await cmd.ExecuteNonQueryAsync(ct);

            // Seed initial realistic assignments for Dec 2026 if empty
            await using var countCmd = conn.CreateCommand();
            countCmd.CommandText = "SELECT COUNT(*) FROM public.student_homework_assignments;";
            var count = Convert.ToInt64(await countCmd.ExecuteScalarAsync(ct) ?? 0);
            if (count == 0)
            {
                await using var seedCmd = conn.CreateCommand();
                seedCmd.CommandText = @"
                    INSERT INTO public.student_homework_assignments
                        (id, title, subject_name, class_name, teacher_name, deadline, due_time, description, submission_type, submission_method, notes)
                    VALUES
                        ('hw-toan-01', 'Bài tập Chương 3: Đạo hàm và Ứng dụng tiếp tuyến', 'Toán', '11A1', 'Thầy Trần Quốc Huy', '2026-12-18', '23:59',
                         'Hoàn thành bài 1 đến bài 6 trang 84 SGK. Chụp ảnh bài làm rõ nét hoặc nộp file PDF có trình bày đầy đủ các bước giải.', 'online', 'all',
                         'Khuyến khích làm thêm bài nâng cao số 7 để lấy điểm cộng thường xuyên.'),
                        ('hw-anh-01', 'Unit 5 Writing: Essay on Global Warming Solutions (250 words)', 'Tiếng Anh', '11A1', 'Cô Phạm Minh Thư', '2026-12-17', '21:00',
                         'Viết bài luận tiếng Anh khoảng 220–250 từ nêu 3 giải pháp thiết thực cho học sinh THPT nhằm giảm phát thải khí nhà kính.', 'online', 'all', NULL),
                        ('hw-ly-01', 'Báo cáo thực hành: Đo bước sóng ánh sáng bằng giao thoa khe Y-âng', 'Vật lý', '11A1', 'Thầy Nguyễn Văn An', '2026-12-20', '17:00',
                         'Tổng hợp bảng số liệu đo tại phòng thí nghiệm, tính sai số tuyệt đối, sai số tỉ đối và rút ra nhận xét.', 'online', 'all', NULL),
                        ('hw-van-01', 'Phân tích vẻ đẹp nhân vật Chí Phèo trong tác phẩm cùng tên', 'Ngữ văn', '11A1', 'Cô Lê Thị Mai', '2026-12-16', '22:00',
                         'Viết bài văn nghị luận văn học hoàn chỉnh, chú ý phân tích diễn biến tâm lý sau khi gặp Thị Nở.', 'online', 'all', NULL),
                        ('hw-tin-01', 'Thực hành Python: Thuật toán tìm kiếm nhị phân & sắp xếp nổi bọt', 'Tin học', '11A1', 'Cô Đặng Thu Trang', '2026-12-22', '23:59',
                         'Viết chương trình Python cài đặt tìm kiếm nhị phân và sắp xếp danh sách điểm học sinh, nộp link GitHub/Google Drive hoặc dán mã nguồn.', 'online', 'all', NULL)
                    ON CONFLICT (id) DO NOTHING;";
                await seedCmd.ExecuteNonQueryAsync(ct);
            }

            _tablesReady = true;
        }
        finally
        {
            _initLock.Release();
        }
    }

    private async Task<(string FullName, string StudentCode, string ClassName)> ResolveStudentMetaAsync(Guid userId, CancellationToken ct)
    {
        var conn = db.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        await using var cmd = conn.CreateCommand();
        cmd.CommandText = @"
            SELECT COALESCE(s.full_name, p.full_name, 'Học sinh'),
                   COALESCE(s.student_code, 'HS230145'),
                   COALESCE(c.name, '11A1')
            FROM public.profiles p
            LEFT JOIN public.students s ON s.user_id = p.id
            LEFT JOIN public.class_enrollments ce ON ce.student_id = s.id AND ce.status = 'active'
            LEFT JOIN public.classes c ON c.id = ce.class_id
            WHERE p.id = @uId
            LIMIT 1;";
        var pU = cmd.CreateParameter(); pU.ParameterName = "uId"; pU.Value = userId; cmd.Parameters.Add(pU);
        await using var rdr = await cmd.ExecuteReaderAsync(ct);
        if (await rdr.ReadAsync(ct))
        {
            return (
                rdr.IsDBNull(0) ? "Học sinh" : rdr.GetString(0),
                rdr.IsDBNull(1) ? "HS230145" : rdr.GetString(1),
                rdr.IsDBNull(2) ? "11A1" : rdr.GetString(2)
            );
        }
        return ("Nguyễn Minh Anh", "HS230145", "11A1");
    }

    private async Task<string> ResolveUserDisplayNameAsync(Guid userId, CancellationToken ct)
    {
        var conn = db.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);
        await using var cmd = conn.CreateCommand();
        cmd.CommandText = "SELECT COALESCE(full_name, 'Giáo viên') FROM public.profiles WHERE id = @uId LIMIT 1;";
        var pU = cmd.CreateParameter(); pU.ParameterName = "uId"; pU.Value = userId; cmd.Parameters.Add(pU);
        var res = await cmd.ExecuteScalarAsync(ct);
        return res?.ToString() is { Length: > 0 } name ? name : "Giáo viên";
    }

    // ==================== STUDENT ENDPOINTS ====================

    [HttpGet("student")]
    [Authorize(Roles = "student,system_admin")]
    public async Task<IActionResult> GetStudentAssignments(CancellationToken ct)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        await EnsureTablesAsync(ct);

        var conn = db.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        await using var cmd = conn.CreateCommand();
        cmd.CommandText = @"
            SELECT a.id, a.title, a.subject_name, a.class_name, a.teacher_name,
                   a.deadline, a.due_time, a.description, a.submission_type, a.submission_method, a.notes,
                   sub.id AS sub_id, sub.submission_method AS sub_method,
                   sub.submission_file_name, sub.submission_file_size, sub.submission_file_url,
                   sub.submission_text, sub.submission_link, sub.student_note, sub.submitted_at,
                   sub.grade, sub.teacher_feedback, sub.graded_at, sub.graded_by_name
            FROM public.student_homework_assignments a
            LEFT JOIN public.student_homework_submissions sub
                ON sub.assignment_id = a.id AND sub.student_user_id = @uId
            ORDER BY a.created_at DESC, a.deadline ASC;";
        var pU = cmd.CreateParameter(); pU.ParameterName = "uId"; pU.Value = userId; cmd.Parameters.Add(pU);

        var list = new List<StudentAssignmentViewDto>();
        await using var rdr = await cmd.ExecuteReaderAsync(ct);
        while (await rdr.ReadAsync(ct))
        {
            var hasSub = !rdr.IsDBNull(11);
            list.Add(new StudentAssignmentViewDto
            {
                Id = rdr.GetString(0),
                Title = rdr.GetString(1),
                SubjectName = rdr.GetString(2),
                ClassName = rdr.GetString(3),
                TeacherName = rdr.GetString(4),
                Deadline = rdr.GetString(5),
                DueTime = rdr.GetString(6),
                Description = rdr.IsDBNull(7) ? "" : rdr.GetString(7),
                SubmissionType = rdr.IsDBNull(8) ? "online" : rdr.GetString(8),
                SubmissionMethod = rdr.IsDBNull(9) ? "all" : rdr.GetString(9),
                Notes = rdr.IsDBNull(10) ? null : rdr.GetString(10),
                IsSubmitted = hasSub,
                SubmissionFileName = rdr.IsDBNull(13) ? null : rdr.GetString(13),
                SubmissionFileSize = rdr.IsDBNull(14) ? null : rdr.GetString(14),
                SubmissionFileUrl = rdr.IsDBNull(15) ? null : rdr.GetString(15),
                SubmissionText = rdr.IsDBNull(16) ? null : rdr.GetString(16),
                SubmissionLink = rdr.IsDBNull(17) ? null : rdr.GetString(17),
                StudentNote = rdr.IsDBNull(18) ? null : rdr.GetString(18),
                SubmittedAt = rdr.IsDBNull(19) ? null : rdr.GetDateTime(19).ToString("o"),
                Grade = rdr.IsDBNull(20) ? null : rdr.GetDouble(20),
                TeacherFeedback = rdr.IsDBNull(21) ? null : rdr.GetString(21),
                GradedAt = rdr.IsDBNull(22) ? null : rdr.GetDateTime(22).ToString("o"),
                GradedByName = rdr.IsDBNull(23) ? null : rdr.GetString(23)
            });
        }

        return Ok(list);
    }

    [HttpPost("student/{assignmentId}/submit")]
    [Authorize(Roles = "student,system_admin")]
    public async Task<IActionResult> SubmitAssignment(
        [FromRoute] string assignmentId,
        [FromBody] SubmitAssignmentRequest input,
        CancellationToken ct)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        await EnsureTablesAsync(ct);

        if (string.IsNullOrWhiteSpace(input.SubmissionFileUrl) &&
            string.IsNullOrWhiteSpace(input.SubmissionFileName) &&
            string.IsNullOrWhiteSpace(input.SubmissionText) &&
            string.IsNullOrWhiteSpace(input.SubmissionLink))
        {
            return BadRequest(new { message = "Vui lòng đính kèm tệp, nhập văn bản hoặc dán liên kết bài làm." });
        }

        var (fullName, studentCode, className) = await ResolveStudentMetaAsync(userId, ct);
        var conn = db.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        // Ensure assignment exists
        await using (var chk = conn.CreateCommand())
        {
            chk.CommandText = "SELECT COUNT(*) FROM public.student_homework_assignments WHERE id = @aId;";
            var pA = chk.CreateParameter(); pA.ParameterName = "aId"; pA.Value = assignmentId; chk.Parameters.Add(pA);
            if (Convert.ToInt64(await chk.ExecuteScalarAsync(ct) ?? 0) == 0)
                return NotFound(new { message = "Không tìm thấy bài tập." });
        }

        // Prevent overwriting an already-graded submission
        await using (var gradedChk = conn.CreateCommand())
        {
            gradedChk.CommandText = "SELECT grade FROM public.student_homework_submissions WHERE assignment_id = @aId AND student_user_id = @uId LIMIT 1;";
            var pA = gradedChk.CreateParameter(); pA.ParameterName = "aId"; pA.Value = assignmentId; gradedChk.Parameters.Add(pA);
            var pU = gradedChk.CreateParameter(); pU.ParameterName = "uId"; pU.Value = userId; gradedChk.Parameters.Add(pU);
            var existingGrade = await gradedChk.ExecuteScalarAsync(ct);
            if (existingGrade != null && existingGrade != DBNull.Value)
                return BadRequest(new { message = "Bài tập đã được giáo viên chấm điểm, không thể chỉnh sửa bài nộp." });
        }

        var subId = Guid.NewGuid();
        var method = string.IsNullOrWhiteSpace(input.SubmissionMethod) ? "text" : input.SubmissionMethod.Trim();

        await using var cmd = conn.CreateCommand();
        cmd.CommandText = @"
            INSERT INTO public.student_homework_submissions
                (id, assignment_id, student_user_id, student_code, student_name, class_name,
                 submission_method, submission_file_name, submission_file_size, submission_file_url,
                 submission_text, submission_link, student_note, submitted_at)
            VALUES
                (@id, @aId, @uId, @sCode, @sName, @cName,
                 @method, @fName, @fSize, @fUrl,
                 @sText, @sLink, @sNote, now())
            ON CONFLICT (assignment_id, student_user_id) DO UPDATE SET
                submission_method = EXCLUDED.submission_method,
                submission_file_name = EXCLUDED.submission_file_name,
                submission_file_size = EXCLUDED.submission_file_size,
                submission_file_url = EXCLUDED.submission_file_url,
                submission_text = EXCLUDED.submission_text,
                submission_link = EXCLUDED.submission_link,
                student_note = EXCLUDED.student_note,
                submitted_at = now();";

        void AddP(string n, object? v) { var p = cmd.CreateParameter(); p.ParameterName = n; p.Value = v ?? DBNull.Value; cmd.Parameters.Add(p); }
        AddP("id", subId);
        AddP("aId", assignmentId);
        AddP("uId", userId);
        AddP("sCode", studentCode);
        AddP("sName", fullName);
        AddP("cName", className);
        AddP("method", method);
        AddP("fName", input.SubmissionFileName);
        AddP("fSize", input.SubmissionFileSize);
        AddP("fUrl", input.SubmissionFileUrl);
        AddP("sText", input.SubmissionText);
        AddP("sLink", input.SubmissionLink);
        AddP("sNote", input.StudentNote);

        await cmd.ExecuteNonQueryAsync(ct);
        logger.LogInformation("Student {StudentCode} submitted homework {AssignmentId}.", studentCode, assignmentId);
        return Ok(new { success = true, submittedAt = DateTime.UtcNow.ToString("o") });
    }

    [HttpPost("student/{assignmentId}/unsubmit")]
    [Authorize(Roles = "student,system_admin")]
    public async Task<IActionResult> UnsubmitAssignment([FromRoute] string assignmentId, CancellationToken ct)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        await EnsureTablesAsync(ct);

        var conn = db.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        await using var cmd = conn.CreateCommand();
        cmd.CommandText = @"
            DELETE FROM public.student_homework_submissions
            WHERE assignment_id = @aId AND student_user_id = @uId AND grade IS NULL;";
        var pA = cmd.CreateParameter(); pA.ParameterName = "aId"; pA.Value = assignmentId; cmd.Parameters.Add(pA);
        var pU = cmd.CreateParameter(); pU.ParameterName = "uId"; pU.Value = userId; cmd.Parameters.Add(pU);
        var affected = await cmd.ExecuteNonQueryAsync(ct);
        if (affected == 0)
            return BadRequest(new { message = "Không thể hủy nộp (bài chưa nộp hoặc đã được giáo viên chấm điểm)." });

        return Ok(new { success = true });
    }

    // ==================== TEACHER ENDPOINTS ====================

    [HttpGet("teacher")]
    [Authorize(Roles = "teacher,head_of_department,academic_affairs,system_admin")]
    public async Task<IActionResult> GetTeacherAssignments(CancellationToken ct)
    {
        if (!TryGetUserId(out _)) return Unauthorized();
        await EnsureTablesAsync(ct);

        var conn = db.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        var assignments = new List<TeacherAssignmentViewDto>();
        var map = new Dictionary<string, TeacherAssignmentViewDto>();

        await using (var cmd = conn.CreateCommand())
        {
            cmd.CommandText = @"
                SELECT id, title, subject_name, class_name, teacher_name, deadline, due_time, description, created_at
                FROM public.student_homework_assignments
                ORDER BY created_at DESC;";
            await using var rdr = await cmd.ExecuteReaderAsync(ct);
            while (await rdr.ReadAsync(ct))
            {
                var dto = new TeacherAssignmentViewDto
                {
                    Id = rdr.GetString(0),
                    Title = rdr.GetString(1),
                    SubjectName = rdr.GetString(2),
                    ClassName = rdr.GetString(3),
                    TeacherName = rdr.GetString(4),
                    Deadline = rdr.GetString(5),
                    DueTime = rdr.GetString(6),
                    Description = rdr.IsDBNull(7) ? "" : rdr.GetString(7),
                    CreatedAt = rdr.GetDateTime(8).ToString("dd/MM/yyyy HH:mm")
                };
                assignments.Add(dto);
                map[dto.Id] = dto;
            }
        }

        await using (var subCmd = conn.CreateCommand())
        {
            subCmd.CommandText = @"
                SELECT id, assignment_id, student_code, student_name, class_name,
                       submission_method, submission_file_name, submission_file_size, submission_file_url,
                       submission_text, submission_link, student_note, submitted_at,
                       grade, teacher_feedback, graded_at, graded_by_name
                FROM public.student_homework_submissions
                ORDER BY submitted_at DESC;";
            await using var rdr = await subCmd.ExecuteReaderAsync(ct);
            while (await rdr.ReadAsync(ct))
            {
                var aId = rdr.GetString(1);
                if (!map.TryGetValue(aId, out var parent)) continue;
                parent.Submissions.Add(new TeacherSubmissionViewDto
                {
                    Id = rdr.GetGuid(0),
                    AssignmentId = aId,
                    StudentCode = rdr.GetString(2),
                    StudentName = rdr.GetString(3),
                    ClassName = rdr.GetString(4),
                    SubmissionMethod = rdr.GetString(5),
                    SubmissionFileName = rdr.IsDBNull(6) ? null : rdr.GetString(6),
                    SubmissionFileSize = rdr.IsDBNull(7) ? null : rdr.GetString(7),
                    SubmissionFileUrl = rdr.IsDBNull(8) ? null : rdr.GetString(8),
                    SubmissionText = rdr.IsDBNull(9) ? null : rdr.GetString(9),
                    SubmissionLink = rdr.IsDBNull(10) ? null : rdr.GetString(10),
                    StudentNote = rdr.IsDBNull(11) ? null : rdr.GetString(11),
                    SubmittedAt = rdr.GetDateTime(12).ToString("dd/MM/yyyy HH:mm"),
                    Grade = rdr.IsDBNull(13) ? null : rdr.GetDouble(13),
                    TeacherFeedback = rdr.IsDBNull(14) ? null : rdr.GetString(14),
                    GradedAt = rdr.IsDBNull(15) ? null : rdr.GetDateTime(15).ToString("dd/MM/yyyy HH:mm"),
                    GradedByName = rdr.IsDBNull(16) ? null : rdr.GetString(16)
                });
            }
        }

        return Ok(assignments);
    }

    [HttpPost("teacher")]
    [Authorize(Roles = "teacher,head_of_department,academic_affairs,system_admin")]
    public async Task<IActionResult> CreateAssignment([FromBody] CreateAssignmentRequest input, CancellationToken ct)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        await EnsureTablesAsync(ct);

        if (string.IsNullOrWhiteSpace(input.Title) || string.IsNullOrWhiteSpace(input.SubjectName) || string.IsNullOrWhiteSpace(input.Deadline))
        {
            return BadRequest(new { message = "Vui lòng nhập đầy đủ tiêu đề bài tập, môn học và hạn nộp." });
        }

        var teacherName = await ResolveUserDisplayNameAsync(userId, ct);
        var id = $"hw-{DateTime.UtcNow:yyyyMMddHHmmss}-{Guid.NewGuid().ToString("N")[..6]}";
        var className = string.IsNullOrWhiteSpace(input.ClassName) ? "11A1" : input.ClassName.Trim();
        var dueTime = string.IsNullOrWhiteSpace(input.DueTime) ? "23:59" : input.DueTime.Trim();

        var conn = db.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        await using var cmd = conn.CreateCommand();
        cmd.CommandText = @"
            INSERT INTO public.student_homework_assignments
                (id, title, subject_name, class_name, teacher_name, teacher_user_id, deadline, due_time, description, submission_type, submission_method, notes)
            VALUES
                (@id, @title, @subj, @cls, @tName, @tId, @deadline, @dueTime, @desc, 'online', 'all', @notes);";
        void AddP(string n, object? v) { var p = cmd.CreateParameter(); p.ParameterName = n; p.Value = v ?? DBNull.Value; cmd.Parameters.Add(p); }
        AddP("id", id);
        AddP("title", input.Title.Trim());
        AddP("subj", input.SubjectName.Trim());
        AddP("cls", className);
        AddP("tName", teacherName);
        AddP("tId", userId);
        AddP("deadline", input.Deadline.Trim());
        AddP("dueTime", dueTime);
        AddP("desc", input.Description?.Trim() ?? string.Empty);
        AddP("notes", input.Notes?.Trim());

        await cmd.ExecuteNonQueryAsync(ct);
        return StatusCode(StatusCodes.Status201Created, new { id, message = "Đã giao bài tập mới thành công." });
    }

    [HttpPost("teacher/submissions/{submissionId:guid}/grade")]
    [Authorize(Roles = "teacher,head_of_department,academic_affairs,system_admin")]
    public async Task<IActionResult> GradeSubmission(
        [FromRoute] Guid submissionId,
        [FromBody] GradeSubmissionRequest input,
        CancellationToken ct)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        await EnsureTablesAsync(ct);

        if (input.Grade < 0 || input.Grade > 10)
        {
            return BadRequest(new { message = "Điểm số phải nằm trong khoảng từ 0 đến 10." });
        }

        var graderName = await ResolveUserDisplayNameAsync(userId, ct);
        var conn = db.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        await using var cmd = conn.CreateCommand();
        cmd.CommandText = @"
            UPDATE public.student_homework_submissions
            SET grade = @grade,
                teacher_feedback = @feedback,
                graded_at = now(),
                graded_by_name = @grader
            WHERE id = @subId;";
        var pG = cmd.CreateParameter(); pG.ParameterName = "grade"; pG.Value = Math.Round(input.Grade, 2); cmd.Parameters.Add(pG);
        var pF = cmd.CreateParameter(); pF.ParameterName = "feedback"; pF.Value = (object?)input.TeacherFeedback?.Trim() ?? DBNull.Value; cmd.Parameters.Add(pF);
        var pN = cmd.CreateParameter(); pN.ParameterName = "grader"; pN.Value = graderName; cmd.Parameters.Add(pN);
        var pId = cmd.CreateParameter(); pId.ParameterName = "subId"; pId.Value = submissionId; cmd.Parameters.Add(pId);

        var affected = await cmd.ExecuteNonQueryAsync(ct);
        if (affected == 0) return NotFound(new { message = "Không tìm thấy bài nộp cần chấm." });

        return Ok(new { success = true, grade = Math.Round(input.Grade, 2), gradedByName = graderName });
    }

    // ==================== DTOs ====================

    public sealed class StudentAssignmentViewDto
    {
        public string Id { get; set; } = string.Empty;
        public string Title { get; set; } = string.Empty;
        public string SubjectName { get; set; } = string.Empty;
        public string ClassName { get; set; } = string.Empty;
        public string TeacherName { get; set; } = string.Empty;
        public string Deadline { get; set; } = string.Empty;
        public string DueTime { get; set; } = "23:59";
        public string Description { get; set; } = string.Empty;
        public string SubmissionType { get; set; } = "online";
        public string SubmissionMethod { get; set; } = "all";
        public string? Notes { get; set; }
        public bool IsSubmitted { get; set; }
        public string? SubmittedAt { get; set; }
        public string? SubmissionFileName { get; set; }
        public string? SubmissionFileSize { get; set; }
        public string? SubmissionFileUrl { get; set; }
        public string? SubmissionText { get; set; }
        public string? SubmissionLink { get; set; }
        public string? StudentNote { get; set; }
        public double? Grade { get; set; }
        public string? TeacherFeedback { get; set; }
        public string? GradedAt { get; set; }
        public string? GradedByName { get; set; }
    }

    public sealed class SubmitAssignmentRequest
    {
        public string SubmissionMethod { get; set; } = "text";
        public string? SubmissionFileName { get; set; }
        public string? SubmissionFileSize { get; set; }
        public string? SubmissionFileUrl { get; set; }
        public string? SubmissionText { get; set; }
        public string? SubmissionLink { get; set; }
        public string? StudentNote { get; set; }
    }

    public sealed class CreateAssignmentRequest
    {
        public string Title { get; set; } = string.Empty;
        public string SubjectName { get; set; } = string.Empty;
        public string? ClassName { get; set; }
        public string Deadline { get; set; } = string.Empty;
        public string? DueTime { get; set; }
        public string? Description { get; set; }
        public string? Notes { get; set; }
    }

    public sealed class GradeSubmissionRequest
    {
        public double Grade { get; set; }
        public string? TeacherFeedback { get; set; }
    }

    public sealed class TeacherAssignmentViewDto
    {
        public string Id { get; set; } = string.Empty;
        public string Title { get; set; } = string.Empty;
        public string SubjectName { get; set; } = string.Empty;
        public string ClassName { get; set; } = string.Empty;
        public string TeacherName { get; set; } = string.Empty;
        public string Deadline { get; set; } = string.Empty;
        public string DueTime { get; set; } = "23:59";
        public string Description { get; set; } = string.Empty;
        public string CreatedAt { get; set; } = string.Empty;
        public List<TeacherSubmissionViewDto> Submissions { get; set; } = new();
    }

    public sealed class TeacherSubmissionViewDto
    {
        public Guid Id { get; set; }
        public string AssignmentId { get; set; } = string.Empty;
        public string StudentCode { get; set; } = string.Empty;
        public string StudentName { get; set; } = string.Empty;
        public string ClassName { get; set; } = string.Empty;
        public string SubmissionMethod { get; set; } = string.Empty;
        public string? SubmissionFileName { get; set; }
        public string? SubmissionFileSize { get; set; }
        public string? SubmissionFileUrl { get; set; }
        public string? SubmissionText { get; set; }
        public string? SubmissionLink { get; set; }
        public string? StudentNote { get; set; }
        public string SubmittedAt { get; set; } = string.Empty;
        public double? Grade { get; set; }
        public string? TeacherFeedback { get; set; }
        public string? GradedAt { get; set; }
        public string? GradedByName { get; set; }
    }
}
