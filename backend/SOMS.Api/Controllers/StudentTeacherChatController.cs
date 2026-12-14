using System.Data;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SOMS.Infrastructure.Data;

namespace SOMS.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/student-teacher-chat")]
public sealed class StudentTeacherChatController(
    SomsDbContext db,
    ILogger<StudentTeacherChatController> logger) : ControllerBase
{
    private static volatile bool _tableReady;
    private static readonly SemaphoreSlim _initLock = new(1, 1);

    private bool TryGetUserId(out Guid userId)
    {
        userId = Guid.Empty;
        var raw = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        return User.Identity?.IsAuthenticated == true && Guid.TryParse(raw, out userId);
    }

    private async Task EnsureTableAsync(CancellationToken ct)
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
                CREATE TABLE IF NOT EXISTS public.student_teacher_messages (
                    id UUID PRIMARY KEY,
                    thread_key TEXT NOT NULL,
                    student_user_id UUID NOT NULL,
                    student_name TEXT NOT NULL,
                    class_name TEXT NOT NULL DEFAULT '11A1',
                    teacher_name TEXT NOT NULL,
                    teacher_role TEXT NOT NULL DEFAULT 'Giáo viên Bộ môn',
                    subject_name TEXT NOT NULL DEFAULT '',
                    sender_role TEXT NOT NULL,
                    sender_name TEXT NOT NULL,
                    body TEXT NOT NULL,
                    attachment_name TEXT NULL,
                    attachment_url TEXT NULL,
                    is_read_by_student BOOLEAN NOT NULL DEFAULT TRUE,
                    is_read_by_teacher BOOLEAN NOT NULL DEFAULT FALSE,
                    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
                );
                CREATE INDEX IF NOT EXISTS idx_stm_student_thread
                    ON public.student_teacher_messages(student_user_id, thread_key, created_at);";
            await cmd.ExecuteNonQueryAsync(ct);
            _tableReady = true;
        }
        finally
        {
            _initLock.Release();
        }
    }

    private async Task<(string StudentName, string ClassName, string HomeroomTeacher)> LoadStudentContextAsync(Guid userId, CancellationToken ct)
    {
        string studentName = User.FindFirstValue("full_name") ?? "Nguyễn Minh Anh";
        string className = "11A1";
        string homeroomTeacher = "Cô Phạm Minh Thư";

        try
        {
            var conn = db.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);
            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                SELECT COALESCE(p.full_name, 'Nguyễn Minh Anh'),
                       COALESCE(c.code, '11A1'),
                       COALESCE(st.full_name, 'Cô Phạm Minh Thư')
                FROM public.profiles p
                LEFT JOIN public.students s ON s.user_id = p.id
                LEFT JOIN public.class_enrollments e ON e.student_id = s.id AND e.status = 'active'
                LEFT JOIN public.classes c ON c.id = e.class_id
                LEFT JOIN public.staff st ON st.id = c.homeroom_staff_id
                WHERE p.id = @uid
                LIMIT 1;";
            var pUid = cmd.CreateParameter(); pUid.ParameterName = "uid"; pUid.Value = userId; cmd.Parameters.Add(pUid);
            await using var rdr = await cmd.ExecuteReaderAsync(ct);
            if (await rdr.ReadAsync(ct))
            {
                if (!rdr.IsDBNull(0) && !string.IsNullOrWhiteSpace(rdr.GetString(0))) studentName = rdr.GetString(0);
                if (!rdr.IsDBNull(1) && !string.IsNullOrWhiteSpace(rdr.GetString(1))) className = rdr.GetString(1);
                if (!rdr.IsDBNull(2) && !string.IsNullOrWhiteSpace(rdr.GetString(2))) homeroomTeacher = rdr.GetString(2);
            }
        }
        catch (Exception ex)
        {
            logger.LogDebug(ex, "Dùng thông tin mặc định cho ngữ cảnh chat học sinh.");
        }

        return (studentName, className, homeroomTeacher);
    }

    private async Task EnsureSeededForStudentAsync(Guid studentUserId, CancellationToken ct)
    {
        var conn = db.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        await using (var countCmd = conn.CreateCommand())
        {
            countCmd.CommandText = "SELECT COUNT(*) FROM public.student_teacher_messages WHERE student_user_id = @uid;";
            var pUid = countCmd.CreateParameter(); pUid.ParameterName = "uid"; pUid.Value = studentUserId; countCmd.Parameters.Add(pUid);
            var count = Convert.ToInt64(await countCmd.ExecuteScalarAsync(ct));
            if (count > 0) return;
        }

        var (studentName, className, homeroomTeacher) = await LoadStudentContextAsync(studentUserId, ct);
        var now = DateTime.UtcNow;

        var seeds = new[]
        {
            ("thread-gvcn", homeroomTeacher, $"GVCN Lớp {className}", "Chủ nhiệm & Tiếng Anh",
                $"Chào em! Cô nhắc lớp {className} nhớ chuẩn bị đầy đủ phiếu đăng ký chuyên đề tuần này và hoàn thành bài tập Tiếng Anh trước tối Thứ Năm nhé.",
                false, now.AddHours(-2)),
            ("thread-toan", "Thầy Trần Quốc Huy", "Giáo viên Bộ môn", "Toán học",
                "Thầy đã đăng đề cương ôn tập Chương 3 lên Kho Tài liệu. Các em xem trước phần phương trình tiếp tuyến nhé.",
                true, now.AddDays(-1)),
            ("thread-van", "Cô Lê Thị Mai", "Giáo viên Bộ môn", "Ngữ văn",
                "Bài nghị luận vừa rồi em viết rất tốt, cô đã chấm điểm và gửi nhận xét trên mục Bài tập rồi nhé.",
                true, now.AddDays(-3)),
            ("thread-ly", "Thầy Nguyễn Văn An", "Giáo viên Bộ môn", "Vật lý",
                "Nhóm thực hành nhớ mang theo máy tính cầm tay và bảng số liệu thí nghiệm giao thoa vào tiết thứ Tư nhé.",
                true, now.AddDays(-4))
        };

        foreach (var (key, teacherName, teacherRole, subject, body, readByStudent, createdAt) in seeds)
        {
            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                INSERT INTO public.student_teacher_messages
                    (id, thread_key, student_user_id, student_name, class_name, teacher_name, teacher_role, subject_name,
                     sender_role, sender_name, body, is_read_by_student, is_read_by_teacher, created_at)
                VALUES
                    (@id, @key, @uid, @sname, @cls, @tname, @trole, @subj,
                     'teacher', @tname, @body, @readStu, TRUE, @createdAt);";
            AddParam(cmd, "id", Guid.NewGuid());
            AddParam(cmd, "key", key);
            AddParam(cmd, "uid", studentUserId);
            AddParam(cmd, "sname", studentName);
            AddParam(cmd, "cls", className);
            AddParam(cmd, "tname", teacherName);
            AddParam(cmd, "trole", teacherRole);
            AddParam(cmd, "subj", subject);
            AddParam(cmd, "body", body);
            AddParam(cmd, "readStu", readByStudent);
            AddParam(cmd, "createdAt", createdAt);
            await cmd.ExecuteNonQueryAsync(ct);
        }
    }

    private static void AddParam(IDbCommand cmd, string name, object? value)
    {
        var p = cmd.CreateParameter();
        p.ParameterName = name;
        p.Value = value ?? DBNull.Value;
        cmd.Parameters.Add(p);
    }

    private static List<StudentTeacherThreadDto> GroupRowsToThreads(List<RawMessageRow> rows, bool forTeacher)
    {
        return rows
            .GroupBy(r => (r.StudentUserId, r.ThreadKey))
            .Select(g =>
            {
                var ordered = g.OrderBy(m => m.CreatedAt).ToList();
                var latest = ordered.Last();
                var unread = forTeacher
                    ? ordered.Count(m => m.SenderRole == "student" && !m.IsReadByTeacher)
                    : ordered.Count(m => m.SenderRole == "teacher" && !m.IsReadByStudent);

                return new StudentTeacherThreadDto(
                    ThreadKey: latest.ThreadKey,
                    StudentUserId: latest.StudentUserId,
                    StudentName: latest.StudentName,
                    ClassName: latest.ClassName,
                    TeacherName: latest.TeacherName,
                    TeacherRole: latest.TeacherRole,
                    SubjectName: latest.SubjectName,
                    UnreadCount: unread,
                    LastMessageAt: latest.CreatedAt,
                    Messages: ordered.Select(m => new StudentTeacherMessageDto(
                        Id: m.Id,
                        SenderRole: m.SenderRole,
                        SenderName: m.SenderName,
                        Body: m.Body,
                        AttachmentName: m.AttachmentName,
                        AttachmentUrl: m.AttachmentUrl,
                        CreatedAt: m.CreatedAt
                    )).ToList()
                );
            })
            .OrderByDescending(t => t.LastMessageAt)
            .ToList();
    }

    private async Task<List<RawMessageRow>> QueryMessagesAsync(Guid? filterStudentUserId, CancellationToken ct)
    {
        var rows = new List<RawMessageRow>();
        var conn = db.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        await using var cmd = conn.CreateCommand();
        cmd.CommandText = filterStudentUserId.HasValue
            ? @"SELECT id, thread_key, student_user_id, student_name, class_name, teacher_name, teacher_role,
                       subject_name, sender_role, sender_name, body, attachment_name, attachment_url,
                       is_read_by_student, is_read_by_teacher, created_at
                FROM public.student_teacher_messages
                WHERE student_user_id = @uid
                ORDER BY created_at ASC;"
            : @"SELECT id, thread_key, student_user_id, student_name, class_name, teacher_name, teacher_role,
                       subject_name, sender_role, sender_name, body, attachment_name, attachment_url,
                       is_read_by_student, is_read_by_teacher, created_at
                FROM public.student_teacher_messages
                ORDER BY created_at ASC;";

        if (filterStudentUserId.HasValue)
            AddParam(cmd, "uid", filterStudentUserId.Value);

        await using var rdr = await cmd.ExecuteReaderAsync(ct);
        while (await rdr.ReadAsync(ct))
        {
            rows.Add(new RawMessageRow(
                Id: rdr.GetGuid(0),
                ThreadKey: rdr.GetString(1),
                StudentUserId: rdr.GetGuid(2),
                StudentName: rdr.GetString(3),
                ClassName: rdr.GetString(4),
                TeacherName: rdr.GetString(5),
                TeacherRole: rdr.GetString(6),
                SubjectName: rdr.GetString(7),
                SenderRole: rdr.GetString(8),
                SenderName: rdr.GetString(9),
                Body: rdr.GetString(10),
                AttachmentName: rdr.IsDBNull(11) ? null : rdr.GetString(11),
                AttachmentUrl: rdr.IsDBNull(12) ? null : rdr.GetString(12),
                IsReadByStudent: rdr.GetBoolean(13),
                IsReadByTeacher: rdr.GetBoolean(14),
                CreatedAt: rdr.GetDateTime(15)
            ));
        }

        return rows;
    }

    // =========================================================================
    // STUDENT ENDPOINTS
    // =========================================================================

    [HttpGet("student/threads")]
    [Authorize(Roles = "student,system_admin")]
    public async Task<IActionResult> GetStudentThreads(CancellationToken ct)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        await EnsureTableAsync(ct);
        await EnsureSeededForStudentAsync(userId, ct);

        var rows = await QueryMessagesAsync(userId, ct);
        return Ok(GroupRowsToThreads(rows, forTeacher: false));
    }

    [HttpPost("student/threads/{threadKey}/read")]
    [Authorize(Roles = "student,system_admin")]
    public async Task<IActionResult> MarkThreadReadByStudent(string threadKey, CancellationToken ct)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        await EnsureTableAsync(ct);

        var conn = db.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);
        await using var cmd = conn.CreateCommand();
        cmd.CommandText = @"
            UPDATE public.student_teacher_messages
            SET is_read_by_student = TRUE
            WHERE student_user_id = @uid AND thread_key = @key AND is_read_by_student = FALSE;";
        AddParam(cmd, "uid", userId);
        AddParam(cmd, "key", threadKey);
        await cmd.ExecuteNonQueryAsync(ct);
        return Ok(new { ok = true });
    }

    [HttpPost("student/threads/{threadKey}/messages")]
    [Authorize(Roles = "student,system_admin")]
    public async Task<IActionResult> SendStudentMessage(
        string threadKey,
        [FromBody] SendStudentChatMessageInput input,
        CancellationToken ct)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        var body = input.Body?.Trim() ?? "";
        if (string.IsNullOrWhiteSpace(body) && string.IsNullOrWhiteSpace(input.AttachmentUrl))
            return BadRequest(new { error = "Vui lòng nhập nội dung tin nhắn hoặc đính kèm tệp." });

        await EnsureTableAsync(ct);
        await EnsureSeededForStudentAsync(userId, ct);

        var (studentName, className, homeroomTeacher) = await LoadStudentContextAsync(userId, ct);
        string teacherName = input.TeacherName?.Trim() ?? homeroomTeacher;
        string teacherRole = input.TeacherRole?.Trim() ?? "Giáo viên";
        string subjectName = input.SubjectName?.Trim() ?? "";

        var conn = db.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        // Reuse thread metadata if thread already exists
        await using (var metaCmd = conn.CreateCommand())
        {
            metaCmd.CommandText = @"
                SELECT teacher_name, teacher_role, subject_name
                FROM public.student_teacher_messages
                WHERE student_user_id = @uid AND thread_key = @key
                ORDER BY created_at DESC
                LIMIT 1;";
            AddParam(metaCmd, "uid", userId);
            AddParam(metaCmd, "key", threadKey);
            await using var rdr = await metaCmd.ExecuteReaderAsync(ct);
            if (await rdr.ReadAsync(ct))
            {
                teacherName = rdr.GetString(0);
                teacherRole = rdr.GetString(1);
                subjectName = rdr.GetString(2);
            }
        }

        var id = Guid.NewGuid();
        var now = DateTime.UtcNow;
        var finalBody = string.IsNullOrWhiteSpace(body) ? "Đã gửi tệp đính kèm" : body;

        await using (var cmd = conn.CreateCommand())
        {
            cmd.CommandText = @"
                INSERT INTO public.student_teacher_messages
                    (id, thread_key, student_user_id, student_name, class_name, teacher_name, teacher_role, subject_name,
                     sender_role, sender_name, body, attachment_name, attachment_url, is_read_by_student, is_read_by_teacher, created_at)
                VALUES
                    (@id, @key, @uid, @sname, @cls, @tname, @trole, @subj,
                     'student', @sname, @body, @attName, @attUrl, TRUE, FALSE, @createdAt);";
            AddParam(cmd, "id", id);
            AddParam(cmd, "key", threadKey);
            AddParam(cmd, "uid", userId);
            AddParam(cmd, "sname", studentName);
            AddParam(cmd, "cls", className);
            AddParam(cmd, "tname", teacherName);
            AddParam(cmd, "trole", teacherRole);
            AddParam(cmd, "subj", subjectName);
            AddParam(cmd, "body", finalBody);
            AddParam(cmd, "attName", input.AttachmentName);
            AddParam(cmd, "attUrl", input.AttachmentUrl);
            AddParam(cmd, "createdAt", now);
            await cmd.ExecuteNonQueryAsync(ct);
        }

        return Ok(new StudentTeacherMessageDto(
            Id: id,
            SenderRole: "student",
            SenderName: studentName,
            Body: finalBody,
            AttachmentName: input.AttachmentName,
            AttachmentUrl: input.AttachmentUrl,
            CreatedAt: now
        ));
    }

    // =========================================================================
    // TEACHER ENDPOINTS
    // =========================================================================

    [HttpGet("teacher/threads")]
    [Authorize(Roles = "teacher,head_of_department,academic_affairs,school_management,system_admin")]
    public async Task<IActionResult> GetTeacherThreads(CancellationToken ct)
    {
        await EnsureTableAsync(ct);
        var rows = await QueryMessagesAsync(null, ct);
        return Ok(GroupRowsToThreads(rows, forTeacher: true));
    }

    [HttpPost("teacher/threads/{studentUserId:guid}/{threadKey}/read")]
    [Authorize(Roles = "teacher,head_of_department,academic_affairs,school_management,system_admin")]
    public async Task<IActionResult> MarkThreadReadByTeacher(Guid studentUserId, string threadKey, CancellationToken ct)
    {
        await EnsureTableAsync(ct);
        var conn = db.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        await using var cmd = conn.CreateCommand();
        cmd.CommandText = @"
            UPDATE public.student_teacher_messages
            SET is_read_by_teacher = TRUE
            WHERE student_user_id = @uid AND thread_key = @key AND is_read_by_teacher = FALSE;";
        AddParam(cmd, "uid", studentUserId);
        AddParam(cmd, "key", threadKey);
        await cmd.ExecuteNonQueryAsync(ct);
        return Ok(new { ok = true });
    }

    [HttpPost("teacher/threads/{studentUserId:guid}/{threadKey}/messages")]
    [Authorize(Roles = "teacher,head_of_department,academic_affairs,school_management,system_admin")]
    public async Task<IActionResult> SendTeacherReply(
        Guid studentUserId,
        string threadKey,
        [FromBody] SendTeacherReplyInput input,
        CancellationToken ct)
    {
        var body = input.Body?.Trim() ?? "";
        if (string.IsNullOrWhiteSpace(body))
            return BadRequest(new { error = "Vui lòng nhập nội dung phản hồi." });

        await EnsureTableAsync(ct);
        var conn = db.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        string studentName = "Học sinh";
        string className = "11A1";
        string teacherName = User.FindFirstValue("full_name") ?? User.FindFirstValue(ClaimTypes.Name) ?? "Giáo viên";
        string teacherRole = "Giáo viên";
        string subjectName = "";

        await using (var metaCmd = conn.CreateCommand())
        {
            metaCmd.CommandText = @"
                SELECT student_name, class_name, teacher_name, teacher_role, subject_name
                FROM public.student_teacher_messages
                WHERE student_user_id = @uid AND thread_key = @key
                ORDER BY created_at DESC
                LIMIT 1;";
            AddParam(metaCmd, "uid", studentUserId);
            AddParam(metaCmd, "key", threadKey);
            await using var rdr = await metaCmd.ExecuteReaderAsync(ct);
            if (!await rdr.ReadAsync(ct))
                return NotFound(new { error = "Không tìm thấy cuộc trò chuyện với học sinh này." });

            studentName = rdr.GetString(0);
            className = rdr.GetString(1);
            teacherName = rdr.GetString(2);
            teacherRole = rdr.GetString(3);
            subjectName = rdr.GetString(4);
        }

        var senderDisplay = User.FindFirstValue("full_name") ?? teacherName;
        var id = Guid.NewGuid();
        var now = DateTime.UtcNow;

        await using (var cmd = conn.CreateCommand())
        {
            cmd.CommandText = @"
                INSERT INTO public.student_teacher_messages
                    (id, thread_key, student_user_id, student_name, class_name, teacher_name, teacher_role, subject_name,
                     sender_role, sender_name, body, is_read_by_student, is_read_by_teacher, created_at)
                VALUES
                    (@id, @key, @uid, @sname, @cls, @tname, @trole, @subj,
                     'teacher', @senderName, @body, FALSE, TRUE, @createdAt);";
            AddParam(cmd, "id", id);
            AddParam(cmd, "key", threadKey);
            AddParam(cmd, "uid", studentUserId);
            AddParam(cmd, "sname", studentName);
            AddParam(cmd, "cls", className);
            AddParam(cmd, "tname", teacherName);
            AddParam(cmd, "trole", teacherRole);
            AddParam(cmd, "subj", subjectName);
            AddParam(cmd, "senderName", senderDisplay);
            AddParam(cmd, "body", body);
            AddParam(cmd, "createdAt", now);
            await cmd.ExecuteNonQueryAsync(ct);
        }

        // Also mark previous student messages in this thread as read by teacher
        await using (var readCmd = conn.CreateCommand())
        {
            readCmd.CommandText = @"
                UPDATE public.student_teacher_messages
                SET is_read_by_teacher = TRUE
                WHERE student_user_id = @uid AND thread_key = @key AND is_read_by_teacher = FALSE;";
            AddParam(readCmd, "uid", studentUserId);
            AddParam(readCmd, "key", threadKey);
            await readCmd.ExecuteNonQueryAsync(ct);
        }

        StudentController.BroadcastStudentEvent(
            studentUserId,
            "teacher_message",
            $"Tin nhắn mới từ {teacherName}",
            body.Length > 120 ? body[..120] + "..." : body,
            "/student/messages");

        return Ok(new StudentTeacherMessageDto(
            Id: id,
            SenderRole: "teacher",
            SenderName: senderDisplay,
            Body: body,
            AttachmentName: null,
            AttachmentUrl: null,
            CreatedAt: now
        ));
    }

    private sealed record RawMessageRow(
        Guid Id,
        string ThreadKey,
        Guid StudentUserId,
        string StudentName,
        string ClassName,
        string TeacherName,
        string TeacherRole,
        string SubjectName,
        string SenderRole,
        string SenderName,
        string Body,
        string? AttachmentName,
        string? AttachmentUrl,
        bool IsReadByStudent,
        bool IsReadByTeacher,
        DateTime CreatedAt
    );
}

public sealed record StudentTeacherMessageDto(
    Guid Id,
    string SenderRole,
    string SenderName,
    string Body,
    string? AttachmentName,
    string? AttachmentUrl,
    DateTime CreatedAt
);

public sealed record StudentTeacherThreadDto(
    string ThreadKey,
    Guid StudentUserId,
    string StudentName,
    string ClassName,
    string TeacherName,
    string TeacherRole,
    string SubjectName,
    int UnreadCount,
    DateTime LastMessageAt,
    List<StudentTeacherMessageDto> Messages
);

public sealed record SendStudentChatMessageInput(
    string? Body,
    string? AttachmentName,
    string? AttachmentUrl,
    string? TeacherName,
    string? TeacherRole,
    string? SubjectName
);

public sealed record SendTeacherReplyInput(string Body);
