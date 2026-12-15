using System.Data;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SOMS.Infrastructure.Data;

namespace SOMS.Api.Controllers;

[ApiController]
[Authorize(Roles = "teacher,head_of_department,academic_affairs,school_management,system_admin")]
[Route("api/staff/parent-connect")]
public sealed class ParentTeacherStaffController(
    SomsDbContext db,
    ILogger<ParentTeacherStaffController> logger) : ControllerBase
{
    private Guid GetReviewerId()
    {
        var raw = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        return Guid.TryParse(raw, out var id) ? id : Guid.Empty;
    }

    private static void AddParam(IDbCommand cmd, string name, object? value)
    {
        var p = cmd.CreateParameter();
        p.ParameterName = name;
        p.Value = value ?? DBNull.Value;
        cmd.Parameters.Add(p);
    }

    [HttpGet("threads")]
    public async Task<IActionResult> GetParentThreads(CancellationToken ct)
    {
        var rows = new List<RawParentMsg>();
        try
        {
            var conn = db.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                SELECT m.id, m.user_id, m.student_id, COALESCE(s.full_name, 'Nguyễn Minh Anh'),
                       m.teacher_id, m.teacher_name, m.teacher_role, m.sender_role,
                       m.message, m.timestamp_text, m.is_read, m.attachment_name, m.attachment_url, m.created_at
                FROM public.parent_teacher_messages m
                LEFT JOIN public.students s ON s.id = m.student_id
                ORDER BY m.created_at ASC;";
            await using var rdr = await cmd.ExecuteReaderAsync(ct);
            while (await rdr.ReadAsync(ct))
            {
                rows.Add(new RawParentMsg(
                    Id: rdr.GetGuid(0),
                    UserId: rdr.GetGuid(1),
                    StudentId: rdr.GetGuid(2),
                    StudentName: rdr.IsDBNull(3) ? "Học sinh" : rdr.GetString(3),
                    TeacherId: rdr.GetString(4),
                    TeacherName: rdr.GetString(5),
                    TeacherRole: rdr.GetString(6),
                    SenderRole: rdr.GetString(7),
                    Message: rdr.GetString(8),
                    TimestampText: rdr.GetString(9),
                    IsRead: rdr.GetBoolean(10),
                    AttachmentName: rdr.IsDBNull(11) ? null : rdr.GetString(11),
                    AttachmentUrl: rdr.IsDBNull(12) ? null : rdr.GetString(12),
                    CreatedAt: rdr.GetDateTime(13)
                ));
            }
        }
        catch (Exception ex)
        {
            logger.LogDebug(ex, "Bảng public.parent_teacher_messages chưa tồn tại.");
        }

        var threads = rows
            .GroupBy(r => (r.StudentId, r.TeacherId))
            .Select(g =>
            {
                var ordered = g.OrderBy(m => m.CreatedAt).ToList();
                var last = ordered.Last();
                var unread = ordered.Count(m => m.SenderRole == "parent" && !m.IsRead);
                return new
                {
                    studentId = last.StudentId,
                    studentName = last.StudentName,
                    parentUserId = last.UserId,
                    teacherId = last.TeacherId,
                    teacherName = last.TeacherName,
                    teacherRole = last.TeacherRole,
                    unreadCount = unread,
                    lastMessageAt = last.CreatedAt,
                    messages = ordered.Select(m => new
                    {
                        id = m.Id,
                        senderRole = m.SenderRole,
                        message = m.Message,
                        timestampText = m.TimestampText,
                        attachmentName = m.AttachmentName,
                        attachmentUrl = m.AttachmentUrl,
                        createdAt = m.CreatedAt
                    }).ToList()
                };
            })
            .OrderByDescending(t => t.lastMessageAt)
            .ToList();

        return Ok(threads);
    }

    [HttpPost("threads/{studentId:guid}/{teacherId}/messages")]
    public async Task<IActionResult> ReplyToParent(
        Guid studentId,
        string teacherId,
        [FromBody] TeacherParentReplyInput input,
        CancellationToken ct)
    {
        var body = input.Message?.Trim() ?? "";
        if (string.IsNullOrWhiteSpace(body))
            return BadRequest(new { error = "Vui lòng nhập nội dung tin nhắn." });

        var conn = db.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        Guid parentUserId = GetReviewerId();
        string teacherName = User.FindFirstValue("full_name") ?? "Giáo viên chủ nhiệm";
        string teacherRole = "Giáo viên chủ nhiệm";

        await using (var metaCmd = conn.CreateCommand())
        {
            metaCmd.CommandText = @"
                SELECT user_id, teacher_name, teacher_role
                FROM public.parent_teacher_messages
                WHERE student_id = @sId AND teacher_id = @tId
                ORDER BY created_at DESC
                LIMIT 1;";
            AddParam(metaCmd, "sId", studentId);
            AddParam(metaCmd, "tId", teacherId);
            await using var rdr = await metaCmd.ExecuteReaderAsync(ct);
            if (await rdr.ReadAsync(ct))
            {
                parentUserId = rdr.GetGuid(0);
                teacherName = rdr.GetString(1);
                teacherRole = rdr.GetString(2);
            }
        }

        var id = Guid.NewGuid();
        var ts = DateTime.Now.ToString("HH:mm");

        await using (var insCmd = conn.CreateCommand())
        {
            insCmd.CommandText = @"
                INSERT INTO public.parent_teacher_messages (
                    id, user_id, student_id, teacher_id, teacher_name, teacher_role,
                    sender_role, message, timestamp_text, is_read, created_at
                ) VALUES (
                    @id, @uId, @sId, @tId, @tName, @tRole,
                    'teacher', @msg, @ts, false, now()
                );";
            AddParam(insCmd, "id", id);
            AddParam(insCmd, "uId", parentUserId);
            AddParam(insCmd, "sId", studentId);
            AddParam(insCmd, "tId", teacherId);
            AddParam(insCmd, "tName", teacherName);
            AddParam(insCmd, "tRole", teacherRole);
            AddParam(insCmd, "msg", body);
            AddParam(insCmd, "ts", ts);
            await insCmd.ExecuteNonQueryAsync(ct);
        }

        // Mark parent messages as read
        await using (var readCmd = conn.CreateCommand())
        {
            readCmd.CommandText = @"
                UPDATE public.parent_teacher_messages
                SET is_read = true
                WHERE student_id = @sId AND teacher_id = @tId AND sender_role = 'parent' AND is_read = false;";
            AddParam(readCmd, "sId", studentId);
            AddParam(readCmd, "tId", teacherId);
            await readCmd.ExecuteNonQueryAsync(ct);
        }

        return Ok(new
        {
            id,
            senderRole = "teacher",
            message = body,
            timestampText = ts,
            createdAt = DateTime.UtcNow
        });
    }

    [HttpGet("appointments")]
    public async Task<IActionResult> GetAppointments(CancellationToken ct)
    {
        var items = new List<object>();
        try
        {
            var conn = db.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                SELECT a.id, a.student_id, COALESCE(s.full_name, 'Nguyễn Minh Anh'),
                       a.teacher_id, a.teacher_name, a.teacher_role,
                       a.appointment_date, a.time_slot, a.format, a.content,
                       a.status, a.status_text_vi, a.created_at
                FROM public.parent_teacher_appointments a
                LEFT JOIN public.students s ON s.id = a.student_id
                ORDER BY
                    CASE WHEN a.status = 'pending' THEN 0 ELSE 1 END,
                    a.created_at DESC
                LIMIT 100;";
            await using var rdr = await cmd.ExecuteReaderAsync(ct);
            while (await rdr.ReadAsync(ct))
            {
                items.Add(new
                {
                    id = rdr.GetGuid(0),
                    studentId = rdr.GetGuid(1),
                    studentName = rdr.IsDBNull(2) ? "Học sinh" : rdr.GetString(2),
                    teacherId = rdr.GetString(3),
                    teacherName = rdr.GetString(4),
                    teacherRole = rdr.GetString(5),
                    appointmentDate = rdr.GetString(6),
                    timeSlot = rdr.GetString(7),
                    format = rdr.GetString(8),
                    content = rdr.GetString(9),
                    status = rdr.GetString(10),
                    statusTextVi = rdr.GetString(11),
                    createdAt = rdr.GetDateTime(12)
                });
            }
        }
        catch (Exception ex)
        {
            logger.LogDebug(ex, "Bảng public.parent_teacher_appointments chưa tồn tại.");
        }

        return Ok(items);
    }

    [HttpPost("appointments/{id:guid}/review")]
    public async Task<IActionResult> ReviewAppointment(
        Guid id,
        [FromBody] ReviewAppointmentInput input,
        CancellationToken ct)
    {
        var conn = db.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        var status = input.Confirm ? "confirmed" : "cancelled";
        var statusText = input.Confirm ? "Giáo viên đã xác nhận" : "Giáo viên không thể sắp xếp / Đã hủy";

        await using var cmd = conn.CreateCommand();
        cmd.CommandText = @"
            UPDATE public.parent_teacher_appointments
            SET status = @status, status_text_vi = @text
            WHERE id = @id;";
        AddParam(cmd, "status", status);
        AddParam(cmd, "text", statusText);
        AddParam(cmd, "id", id);
        var affected = await cmd.ExecuteNonQueryAsync(ct);
        if (affected == 0) return NotFound(new { error = "Không tìm thấy lịch hẹn." });

        return Ok(new { id, status, statusTextVi = statusText });
    }

    private sealed record RawParentMsg(
        Guid Id,
        Guid UserId,
        Guid StudentId,
        string StudentName,
        string TeacherId,
        string TeacherName,
        string TeacherRole,
        string SenderRole,
        string Message,
        string TimestampText,
        bool IsRead,
        string? AttachmentName,
        string? AttachmentUrl,
        DateTime CreatedAt
    );
}

public sealed record TeacherParentReplyInput(string Message);
public sealed record ReviewAppointmentInput(bool Confirm);
