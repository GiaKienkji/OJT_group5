using System.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SOMS.Infrastructure.Data;

namespace SOMS.Api.Controllers;

public partial class ParentController
{
    private static volatile bool _extendedTablesReady;

    private static async Task EnsureExtendedParentTablesAsync(System.Data.Common.DbConnection conn, CancellationToken ct)
    {
        if (_extendedTablesReady) return;
        await using var cmd = conn.CreateCommand();
        cmd.CommandText = @"
            CREATE TABLE IF NOT EXISTS public.parent_conduct_acks (
                parent_user_id UUID NOT NULL,
                student_id UUID NOT NULL,
                note_id UUID NOT NULL,
                acknowledged_at TIMESTAMPTZ NOT NULL DEFAULT now(),
                PRIMARY KEY (parent_user_id, student_id, note_id)
            );

            CREATE TABLE IF NOT EXISTS public.parent_homework_reminders (
                parent_user_id UUID NOT NULL,
                student_id UUID NOT NULL,
                assignment_id TEXT NOT NULL,
                reminded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
                PRIMARY KEY (parent_user_id, student_id, assignment_id)
            );

            CREATE TABLE IF NOT EXISTS public.parent_child_health_profiles (
                student_id UUID PRIMARY KEY,
                blood_type TEXT NOT NULL DEFAULT '',
                allergies TEXT NOT NULL DEFAULT '',
                medical_conditions TEXT NOT NULL DEFAULT '',
                health_insurance_code TEXT NOT NULL DEFAULT '',
                emergency_contact TEXT NOT NULL DEFAULT '',
                note TEXT NOT NULL DEFAULT '',
                updated_by UUID NOT NULL,
                updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
            );

            CREATE TABLE IF NOT EXISTS public.parent_profile_update_requests (
                id UUID PRIMARY KEY,
                code TEXT NOT NULL,
                student_id UUID NOT NULL,
                parent_user_id UUID NOT NULL,
                field_key TEXT NOT NULL,
                field_label TEXT NOT NULL,
                old_value TEXT NOT NULL DEFAULT '',
                new_value TEXT NOT NULL,
                reason TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'pending',
                created_at TIMESTAMPTZ NOT NULL DEFAULT now()
            );";
        await cmd.ExecuteNonQueryAsync(ct);
        _extendedTablesReady = true;
    }

    // ==================== 1. CONDUCT & DISCIPLINE (FROM public.student_notes) ====================

    [HttpGet("children/{studentId:guid}/conduct")]
    [Authorize(Roles = "parent,system_admin")]
    public async Task<IActionResult> GetChildConduct(
        Guid studentId,
        [FromQuery] string? academicYear,
        [FromServices] SomsDbContext db,
        CancellationToken ct)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        if (!await IsChildLinkedToParentAsync(userId, studentId, ct))
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "Bạn không có quyền xem sổ rèn luyện của học sinh này." });

        var conn = db.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);
        await EnsureExtendedParentTablesAsync(conn, ct);

        var ackedIds = new HashSet<Guid>();
        await using (var ackCmd = conn.CreateCommand())
        {
            ackCmd.CommandText = @"
                SELECT note_id
                FROM public.parent_conduct_acks
                WHERE parent_user_id = @uId AND student_id = @sId;";
            var pu = ackCmd.CreateParameter(); pu.ParameterName = "uId"; pu.Value = userId; ackCmd.Parameters.Add(pu);
            var ps = ackCmd.CreateParameter(); ps.ParameterName = "sId"; ps.Value = studentId; ackCmd.Parameters.Add(ps);
            await using var rdr = await ackCmd.ExecuteReaderAsync(ct);
            while (await rdr.ReadAsync(ct))
            {
                ackedIds.Add(rdr.GetGuid(0));
            }
        }

        var records = new List<ParentConductRecordResponse>();
        try
        {
            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                SELECT n.id, n.kind, n.body, n.created_at, COALESCE(p.full_name, 'Giáo viên chủ nhiệm') AS author_name
                FROM public.student_notes n
                LEFT JOIN public.profiles p ON p.id = n.author_id
                WHERE n.student_id = @sId
                ORDER BY n.created_at DESC
                LIMIT 100;";
            var ps = cmd.CreateParameter(); ps.ParameterName = "sId"; ps.Value = studentId; cmd.Parameters.Add(ps);
            await using var rdr = await cmd.ExecuteReaderAsync(ct);
            while (await rdr.ReadAsync(ct))
            {
                var id = rdr.GetGuid(0);
                var kind = rdr.IsDBNull(1) ? "general" : rdr.GetString(1).Trim().ToLowerInvariant();
                var body = rdr.IsDBNull(2) ? string.Empty : rdr.GetString(2);
                var createdAt = rdr.GetDateTime(3).ToLocalTime();
                var authorName = rdr.IsDBNull(4) ? "Giáo viên chủ nhiệm" : rdr.GetString(4);

                var (type, category, pointsDelta, title) = kind switch
                {
                    "achievement" => ("merit", "Khen thưởng & Thành tích", 5, "Ghi nhận thành tích & khen thưởng"),
                    "behavior" => ("demerit", "Nề nếp & Tác phong", -2, "Nhắc nhở rèn luyện & nề nếp"),
                    "support" => ("counselor", "Tư vấn & Hỗ trợ học đường", 2, "Ghi nhận theo dõi & hỗ trợ học sinh"),
                    _ => ("counselor", "Nhận xét của GVCN", 1, "Nhận xét rèn luyện định kỳ")
                };

                records.Add(new ParentConductRecordResponse(
                    Id: id.ToString(),
                    Date: createdAt.ToString("dd/MM/yyyy"),
                    Type: type,
                    Title: title,
                    Category: category,
                    PointsDelta: pointsDelta,
                    RecordedBy: authorName,
                    Detail: body,
                    ParentAcknowledged: ackedIds.Contains(id)
                ));
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Không thể truy vấn public.student_notes cho studentId={StudentId}.", studentId);
        }

        const int baseScore = 85;
        var meritPoints = records.Where(r => r.PointsDelta > 0).Sum(r => r.PointsDelta);
        var demeritPoints = records.Where(r => r.PointsDelta < 0).Sum(r => r.PointsDelta);
        var totalScore = Math.Clamp(baseScore + meritPoints + demeritPoints, 0, 100);
        var rank = records.Count == 0
            ? "Chưa có đánh giá"
            : totalScore >= 80 ? "Tốt" : totalScore >= 65 ? "Khá" : totalScore >= 50 ? "Đạt" : "Cần cố gắng";

        return Ok(new
        {
            academicYear = academicYear ?? string.Empty,
            totalScore = records.Count == 0 ? 0 : totalScore,
            rank,
            meritCount = records.Count(r => r.Type == "merit"),
            demeritCount = records.Count(r => r.Type == "demerit"),
            unackedCount = records.Count(r => !r.ParentAcknowledged),
            records
        });
    }

    [HttpPut("children/{studentId:guid}/conduct/{noteId:guid}/acknowledge")]
    [Authorize(Roles = "parent,system_admin")]
    public async Task<IActionResult> AcknowledgeChildConduct(
        Guid studentId,
        Guid noteId,
        [FromServices] SomsDbContext db,
        CancellationToken ct)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        if (!await IsChildLinkedToParentAsync(userId, studentId, ct))
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "Bạn không có quyền xác nhận sổ rèn luyện của học sinh này." });

        var conn = db.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);
        await EnsureExtendedParentTablesAsync(conn, ct);

        await using var cmd = conn.CreateCommand();
        cmd.CommandText = @"
            INSERT INTO public.parent_conduct_acks (parent_user_id, student_id, note_id, acknowledged_at)
            VALUES (@uId, @sId, @nId, now())
            ON CONFLICT (parent_user_id, student_id, note_id) DO NOTHING;";
        var pu = cmd.CreateParameter(); pu.ParameterName = "uId"; pu.Value = userId; cmd.Parameters.Add(pu);
        var ps = cmd.CreateParameter(); ps.ParameterName = "sId"; ps.Value = studentId; cmd.Parameters.Add(ps);
        var pn = cmd.CreateParameter(); pn.ParameterName = "nId"; pn.Value = noteId; cmd.Parameters.Add(pn);
        await cmd.ExecuteNonQueryAsync(ct);

        return Ok(new { success = true, noteId });
    }

    // ==================== 2. CHILD HOMEWORK (FROM public.student_homework_assignments) ====================

    [HttpGet("children/{studentId:guid}/homework")]
    [Authorize(Roles = "parent,system_admin")]
    public async Task<IActionResult> GetChildHomework(
        Guid studentId,
        [FromServices] SomsDbContext db,
        CancellationToken ct)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        if (!await IsChildLinkedToParentAsync(userId, studentId, ct))
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "Bạn không có quyền xem bài tập của học sinh này." });

        var conn = db.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);
        await EnsureExtendedParentTablesAsync(conn, ct);

        Guid? studentUserId = null;
        string className = string.Empty;
        await using (var metaCmd = conn.CreateCommand())
        {
            metaCmd.CommandText = @"
                SELECT s.user_id, COALESCE(c.name, '') AS class_name
                FROM public.students s
                LEFT JOIN public.class_enrollments ce ON ce.student_id = s.id AND ce.status = 'active'
                LEFT JOIN public.classes c ON c.id = ce.class_id
                WHERE s.id = @sId
                ORDER BY ce.enrolled_on DESC NULLS LAST
                LIMIT 1;";
            var ps = metaCmd.CreateParameter(); ps.ParameterName = "sId"; ps.Value = studentId; metaCmd.Parameters.Add(ps);
            await using var rdr = await metaCmd.ExecuteReaderAsync(ct);
            if (await rdr.ReadAsync(ct))
            {
                if (!rdr.IsDBNull(0)) studentUserId = rdr.GetGuid(0);
                className = rdr.IsDBNull(1) ? string.Empty : rdr.GetString(1);
            }
        }

        var remindedSet = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        await using (var remCmd = conn.CreateCommand())
        {
            remCmd.CommandText = @"
                SELECT assignment_id
                FROM public.parent_homework_reminders
                WHERE parent_user_id = @uId AND student_id = @sId;";
            var pu = remCmd.CreateParameter(); pu.ParameterName = "uId"; pu.Value = userId; remCmd.Parameters.Add(pu);
            var ps = remCmd.CreateParameter(); ps.ParameterName = "sId"; ps.Value = studentId; remCmd.Parameters.Add(ps);
            await using var rdr = await remCmd.ExecuteReaderAsync(ct);
            while (await rdr.ReadAsync(ct))
            {
                remindedSet.Add(rdr.GetString(0));
            }
        }

        var items = new List<object>();
        try
        {
            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                SELECT a.id, a.title, a.subject_name, a.class_name, a.teacher_name,
                       a.deadline, a.due_time, a.description,
                       sub.id AS sub_id, sub.submitted_at, sub.grade, sub.teacher_feedback
                FROM public.student_homework_assignments a
                LEFT JOIN public.homework_submissions sub
                    ON sub.assignment_id = a.id
                   AND (sub.student_user_id = @suId OR sub.student_user_id = @sId)
                WHERE (@cls = '' OR LOWER(TRIM(a.class_name)) = LOWER(TRIM(@cls)) OR LOWER(TRIM(a.class_name)) = LOWER(TRIM(REPLACE(@cls, 'Lớp ', ''))))
                ORDER BY a.deadline ASC, a.created_at DESC;";
            var pSu = cmd.CreateParameter(); pSu.ParameterName = "suId"; pSu.DbType = DbType.Guid; pSu.Value = studentUserId.HasValue ? studentUserId.Value : Guid.Empty; cmd.Parameters.Add(pSu);
            var pS = cmd.CreateParameter(); pS.ParameterName = "sId"; pS.Value = studentId; cmd.Parameters.Add(pS);
            var pCls = cmd.CreateParameter(); pCls.ParameterName = "cls"; pCls.Value = className; cmd.Parameters.Add(pCls);

            await using var rdr = await cmd.ExecuteReaderAsync(ct);
            while (await rdr.ReadAsync(ct))
            {
                var id = rdr.GetString(0);
                var hasSub = !rdr.IsDBNull(8);
                items.Add(new
                {
                    id,
                    title = rdr.GetString(1),
                    subject = rdr.GetString(2),
                    className = rdr.GetString(3),
                    teacher = rdr.GetString(4),
                    dueDate = rdr.GetString(5),
                    dueTime = rdr.IsDBNull(6) ? "23:59" : rdr.GetString(6),
                    description = rdr.IsDBNull(7) ? string.Empty : rdr.GetString(7),
                    status = hasSub ? "submitted" : "pending",
                    submittedAt = rdr.IsDBNull(9) ? (string?)null : rdr.GetDateTime(9).ToLocalTime().ToString("dd/MM/yyyy HH:mm"),
                    grade = rdr.IsDBNull(10) ? (double?)null : rdr.GetDouble(10),
                    teacherFeedback = rdr.IsDBNull(11) ? null : rdr.GetString(11),
                    isReminded = remindedSet.Contains(id)
                });
            }
        }
        catch (Exception ex)
        {
            _logger.LogDebug(ex, "Bảng student_homework_assignments chưa có dữ liệu cho studentId={StudentId}.", studentId);
        }

        return Ok(items);
    }

    [HttpPost("children/{studentId:guid}/homework/{assignmentId}/remind")]
    [Authorize(Roles = "parent,system_admin")]
    public async Task<IActionResult> RemindChildHomework(
        Guid studentId,
        string assignmentId,
        [FromBody] RemindHomeworkInput? input,
        [FromServices] SomsDbContext db,
        CancellationToken ct)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        if (!await IsChildLinkedToParentAsync(userId, studentId, ct))
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "Bạn không có quyền gửi nhắc nhở cho học sinh này." });

        var conn = db.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);
        await EnsureExtendedParentTablesAsync(conn, ct);

        await using (var cmd = conn.CreateCommand())
        {
            cmd.CommandText = @"
                INSERT INTO public.parent_homework_reminders (parent_user_id, student_id, assignment_id, reminded_at)
                VALUES (@uId, @sId, @aId, now())
                ON CONFLICT (parent_user_id, student_id, assignment_id) DO UPDATE SET reminded_at = now();";
            var pu = cmd.CreateParameter(); pu.ParameterName = "uId"; pu.Value = userId; cmd.Parameters.Add(pu);
            var ps = cmd.CreateParameter(); ps.ParameterName = "sId"; ps.Value = studentId; cmd.Parameters.Add(ps);
            var pa = cmd.CreateParameter(); pa.ParameterName = "aId"; pa.Value = assignmentId.Trim(); cmd.Parameters.Add(pa);
            await cmd.ExecuteNonQueryAsync(ct);
        }

        // Also deliver notification to student account if linked
        try
        {
            await using var nCmd = conn.CreateCommand();
            nCmd.CommandText = @"
                INSERT INTO public.notifications (id, user_id, kind, title, message, created_at)
                SELECT gen_random_uuid(), s.user_id, 'homework_reminder',
                       'Phụ huynh nhắc hoàn thành bài tập',
                       @msg, now()
                FROM public.students s
                WHERE s.id = @sId AND s.user_id IS NOT NULL;";
            var ps = nCmd.CreateParameter(); ps.ParameterName = "sId"; ps.Value = studentId; nCmd.Parameters.Add(ps);
            var pm = nCmd.CreateParameter(); pm.ParameterName = "msg";
            pm.Value = string.IsNullOrWhiteSpace(input?.Title)
                ? "Phụ huynh nhắc em kiểm tra và hoàn thành bài tập đúng hạn."
                : $"Phụ huynh nhắc em hoàn thành bài tập: {input.Title.Trim()}.";
            nCmd.Parameters.Add(pm);
            await nCmd.ExecuteNonQueryAsync(ct);
        }
        catch (Exception ex)
        {
            _logger.LogDebug(ex, "Không thể ghi thông báo nhắc bài tập vào public.notifications.");
        }

        return Ok(new { success = true, assignmentId });
    }

    // ==================== 3. CHILD HEALTH PROFILE (DB PERSISTED) ====================

    [HttpGet("children/{studentId:guid}/health-profile")]
    [Authorize(Roles = "parent,system_admin")]
    public async Task<IActionResult> GetChildHealthProfile(
        Guid studentId,
        [FromServices] SomsDbContext db,
        CancellationToken ct)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        if (!await IsChildLinkedToParentAsync(userId, studentId, ct))
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "Bạn không có quyền xem hồ sơ y tế của học sinh này." });

        var conn = db.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);
        await EnsureExtendedParentTablesAsync(conn, ct);

        await using var cmd = conn.CreateCommand();
        cmd.CommandText = @"
            SELECT blood_type, allergies, medical_conditions, health_insurance_code, emergency_contact, note
            FROM public.parent_child_health_profiles
            WHERE student_id = @sId
            LIMIT 1;";
        var ps = cmd.CreateParameter(); ps.ParameterName = "sId"; ps.Value = studentId; cmd.Parameters.Add(ps);
        await using var rdr = await cmd.ExecuteReaderAsync(ct);
        if (await rdr.ReadAsync(ct))
        {
            return Ok(new ChildHealthProfileInput(
                BloodType: rdr.IsDBNull(0) ? "" : rdr.GetString(0),
                Allergies: rdr.IsDBNull(1) ? "" : rdr.GetString(1),
                MedicalConditions: rdr.IsDBNull(2) ? "" : rdr.GetString(2),
                HealthInsuranceCode: rdr.IsDBNull(3) ? "" : rdr.GetString(3),
                EmergencyContact: rdr.IsDBNull(4) ? "" : rdr.GetString(4),
                Note: rdr.IsDBNull(5) ? "" : rdr.GetString(5)
            ));
        }

        return Ok(new ChildHealthProfileInput("Chưa cập nhật", "Không có", "Không có", "", "", "Chưa có thông tin đặc biệt về sức khỏe."));
    }

    [HttpPut("children/{studentId:guid}/health-profile")]
    [Authorize(Roles = "parent,system_admin")]
    public async Task<IActionResult> UpdateChildHealthProfile(
        Guid studentId,
        [FromBody] ChildHealthProfileInput input,
        [FromServices] SomsDbContext db,
        CancellationToken ct)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        if (!await IsChildLinkedToParentAsync(userId, studentId, ct))
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "Bạn không có quyền cập nhật hồ sơ y tế của học sinh này." });

        var conn = db.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);
        await EnsureExtendedParentTablesAsync(conn, ct);

        await using var cmd = conn.CreateCommand();
        cmd.CommandText = @"
            INSERT INTO public.parent_child_health_profiles
                (student_id, blood_type, allergies, medical_conditions, health_insurance_code, emergency_contact, note, updated_by, updated_at)
            VALUES
                (@sId, @blood, @allergy, @cond, @bhyt, @emg, @note, @uId, now())
            ON CONFLICT (student_id) DO UPDATE SET
                blood_type = EXCLUDED.blood_type,
                allergies = EXCLUDED.allergies,
                medical_conditions = EXCLUDED.medical_conditions,
                health_insurance_code = EXCLUDED.health_insurance_code,
                emergency_contact = EXCLUDED.emergency_contact,
                note = EXCLUDED.note,
                updated_by = EXCLUDED.updated_by,
                updated_at = now();";
        var p1 = cmd.CreateParameter(); p1.ParameterName = "sId"; p1.Value = studentId; cmd.Parameters.Add(p1);
        var p2 = cmd.CreateParameter(); p2.ParameterName = "blood"; p2.Value = input.BloodType?.Trim() ?? ""; cmd.Parameters.Add(p2);
        var p3 = cmd.CreateParameter(); p3.ParameterName = "allergy"; p3.Value = input.Allergies?.Trim() ?? ""; cmd.Parameters.Add(p3);
        var p4 = cmd.CreateParameter(); p4.ParameterName = "cond"; p4.Value = input.MedicalConditions?.Trim() ?? ""; cmd.Parameters.Add(p4);
        var p5 = cmd.CreateParameter(); p5.ParameterName = "bhyt"; p5.Value = input.HealthInsuranceCode?.Trim() ?? ""; cmd.Parameters.Add(p5);
        var p6 = cmd.CreateParameter(); p6.ParameterName = "emg"; p6.Value = input.EmergencyContact?.Trim() ?? ""; cmd.Parameters.Add(p6);
        var p7 = cmd.CreateParameter(); p7.ParameterName = "note"; p7.Value = input.Note?.Trim() ?? ""; cmd.Parameters.Add(p7);
        var p8 = cmd.CreateParameter(); p8.ParameterName = "uId"; p8.Value = userId; cmd.Parameters.Add(p8);
        await cmd.ExecuteNonQueryAsync(ct);

        return Ok(input);
    }

    // ==================== 4. PROFILE UPDATE REQUESTS (DB PERSISTED) ====================

    [HttpGet("children/{studentId:guid}/profile-updates")]
    [Authorize(Roles = "parent,system_admin")]
    public async Task<IActionResult> GetChildProfileUpdateRequests(
        Guid studentId,
        [FromServices] SomsDbContext db,
        CancellationToken ct)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        if (!await IsChildLinkedToParentAsync(userId, studentId, ct))
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "Bạn không có quyền xem yêu cầu cập nhật hồ sơ của học sinh này." });

        var conn = db.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);
        await EnsureExtendedParentTablesAsync(conn, ct);

        var list = new List<object>();
        await using var cmd = conn.CreateCommand();
        cmd.CommandText = @"
            SELECT id, code, field_label, old_value, new_value, reason, status, created_at
            FROM public.parent_profile_update_requests
            WHERE student_id = @sId
            ORDER BY created_at DESC;";
        var ps = cmd.CreateParameter(); ps.ParameterName = "sId"; ps.Value = studentId; cmd.Parameters.Add(ps);
        await using var rdr = await cmd.ExecuteReaderAsync(ct);
        while (await rdr.ReadAsync(ct))
        {
            list.Add(new
            {
                id = rdr.GetGuid(0).ToString(),
                code = rdr.GetString(1),
                fieldLabel = rdr.GetString(2),
                oldValue = rdr.GetString(3),
                newValue = rdr.GetString(4),
                reason = rdr.GetString(5),
                status = rdr.GetString(6),
                createdAt = rdr.GetDateTime(7).ToLocalTime().ToString("dd/MM/yyyy")
            });
        }

        return Ok(list);
    }

    [HttpPost("children/{studentId:guid}/profile-updates")]
    [Authorize(Roles = "parent,system_admin")]
    public async Task<IActionResult> CreateChildProfileUpdateRequest(
        Guid studentId,
        [FromBody] CreateProfileUpdateRequestInput input,
        [FromServices] SomsDbContext db,
        CancellationToken ct)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        if (!await IsChildLinkedToParentAsync(userId, studentId, ct))
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "Bạn không có quyền gửi yêu cầu cập nhật hồ sơ của học sinh này." });
        if (input == null || string.IsNullOrWhiteSpace(input.NewValue) || string.IsNullOrWhiteSpace(input.Reason))
            return BadRequest(new { message = "Vui lòng nhập đầy đủ giá trị mới và lý do điều chỉnh." });

        var conn = db.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);
        await EnsureExtendedParentTablesAsync(conn, ct);

        var id = Guid.NewGuid();
        var code = $"YC-{DateTime.Now:yyyy}-{Random.Shared.Next(100, 999)}";
        await using var cmd = conn.CreateCommand();
        cmd.CommandText = @"
            INSERT INTO public.parent_profile_update_requests
                (id, code, student_id, parent_user_id, field_key, field_label, old_value, new_value, reason, status, created_at)
            VALUES
                (@id, @code, @sId, @uId, @fKey, @fLabel, @oldVal, @newVal, @reason, 'pending', now());";
        var p1 = cmd.CreateParameter(); p1.ParameterName = "id"; p1.Value = id; cmd.Parameters.Add(p1);
        var p2 = cmd.CreateParameter(); p2.ParameterName = "code"; p2.Value = code; cmd.Parameters.Add(p2);
        var p3 = cmd.CreateParameter(); p3.ParameterName = "sId"; p3.Value = studentId; cmd.Parameters.Add(p3);
        var p4 = cmd.CreateParameter(); p4.ParameterName = "uId"; p4.Value = userId; cmd.Parameters.Add(p4);
        var p5 = cmd.CreateParameter(); p5.ParameterName = "fKey"; p5.Value = input.FieldKey?.Trim() ?? "other"; cmd.Parameters.Add(p5);
        var p6 = cmd.CreateParameter(); p6.ParameterName = "fLabel"; p6.Value = input.FieldLabel?.Trim() ?? "Thông tin hồ sơ"; cmd.Parameters.Add(p6);
        var p7 = cmd.CreateParameter(); p7.ParameterName = "oldVal"; p7.Value = input.OldValue?.Trim() ?? ""; cmd.Parameters.Add(p7);
        var p8 = cmd.CreateParameter(); p8.ParameterName = "newVal"; p8.Value = input.NewValue.Trim(); cmd.Parameters.Add(p8);
        var p9 = cmd.CreateParameter(); p9.ParameterName = "reason"; p9.Value = input.Reason.Trim(); cmd.Parameters.Add(p9);
        await cmd.ExecuteNonQueryAsync(ct);

        return Ok(new
        {
            id = id.ToString(),
            code,
            fieldLabel = input.FieldLabel?.Trim() ?? "Thông tin hồ sơ",
            oldValue = input.OldValue?.Trim() ?? "",
            newValue = input.NewValue.Trim(),
            reason = input.Reason.Trim(),
            status = "pending",
            createdAt = DateTime.Now.ToString("dd/MM/yyyy")
        });
    }

    public sealed record ParentConductRecordResponse(
        string Id,
        string Date,
        string Type,
        string Title,
        string Category,
        int PointsDelta,
        string RecordedBy,
        string Detail,
        bool ParentAcknowledged);

    public sealed record RemindHomeworkInput(string? Title);

    public sealed record ChildHealthProfileInput(
        string BloodType,
        string Allergies,
        string MedicalConditions,
        string HealthInsuranceCode,
        string EmergencyContact,
        string Note);

    public sealed record CreateProfileUpdateRequestInput(
        string? FieldKey,
        string? FieldLabel,
        string? OldValue,
        string NewValue,
        string Reason);
}
