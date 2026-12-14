using System.Data;
using System.Security.Claims;
using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SOMS.Application.Modules.StudentPortal.DTOs;
using SOMS.Infrastructure.Data;

namespace SOMS.Api.Controllers;

[ApiController]
[Authorize(Roles = "academic_affairs,school_management,system_admin")]
[Route("api/staff/support-tickets")]
public sealed class SupportStaffController(
    SomsDbContext db,
    ILogger<SupportStaffController> logger) : ControllerBase
{
    private string GetStaffName()
        => User.FindFirstValue("full_name")
           ?? User.FindFirstValue(ClaimTypes.Name)
           ?? "Phòng Giáo vụ";

    private static void AddParam(IDbCommand cmd, string name, object? value)
    {
        var p = cmd.CreateParameter();
        p.ParameterName = name;
        p.Value = value ?? DBNull.Value;
        cmd.Parameters.Add(p);
    }

    [HttpGet]
    public async Task<IActionResult> GetAllSupportTickets(CancellationToken ct)
    {
        var studentTickets = new List<SupportRequestDto>();
        var parentTickets = new List<ParentTicketSummary>();

        var conn = db.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        // 1. Student support tickets
        try
        {
            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                SELECT payload_json
                FROM public.student_support_requests
                ORDER BY updated_at DESC
                LIMIT 100;";
            await using var rdr = await cmd.ExecuteReaderAsync(ct);
            while (await rdr.ReadAsync(ct))
            {
                var json = rdr.IsDBNull(0) ? null : rdr.GetString(0);
                if (string.IsNullOrWhiteSpace(json)) continue;
                var dto = JsonSerializer.Deserialize<SupportRequestDto>(json);
                if (dto != null) studentTickets.Add(dto);
            }
        }
        catch (Exception ex)
        {
            logger.LogDebug(ex, "Bảng public.student_support_requests chưa tồn tại.");
        }

        // 2. Parent support tickets + replies
        try
        {
            var repliesMap = new Dictionary<Guid, List<ParentTicketReplyItem>>();
            await using (var rCmd = conn.CreateCommand())
            {
                rCmd.CommandText = @"
                    SELECT id, request_id, sender_role, sender_name, content, created_at_text
                    FROM public.parent_support_replies
                    ORDER BY created_at ASC;";
                await using var rRdr = await rCmd.ExecuteReaderAsync(ct);
                while (await rRdr.ReadAsync(ct))
                {
                    var reqId = rRdr.GetGuid(1);
                    if (!repliesMap.TryGetValue(reqId, out var list))
                    {
                        list = new List<ParentTicketReplyItem>();
                        repliesMap[reqId] = list;
                    }
                    list.Add(new ParentTicketReplyItem(
                        Id: rRdr.GetGuid(0),
                        SenderRole: rRdr.GetString(2),
                        SenderName: rRdr.GetString(3),
                        Content: rRdr.GetString(4),
                        CreatedAtText: rRdr.GetString(5)
                    ));
                }
            }

            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                SELECT id, request_code, COALESCE(student_name, 'Học sinh'), request_type_text_vi,
                       subject, description, status, status_text_vi, response_note, created_at_text
                FROM public.parent_support_requests
                ORDER BY updated_at DESC
                LIMIT 100;";
            await using var rdr = await cmd.ExecuteReaderAsync(ct);
            while (await rdr.ReadAsync(ct))
            {
                var id = rdr.GetGuid(0);
                parentTickets.Add(new ParentTicketSummary(
                    Id: id,
                    RequestCode: rdr.GetString(1),
                    StudentName: rdr.GetString(2),
                    RequestTypeTextVi: rdr.GetString(3),
                    Subject: rdr.GetString(4),
                    Description: rdr.GetString(5),
                    Status: rdr.GetString(6),
                    StatusTextVi: rdr.GetString(7),
                    ResponseNote: rdr.IsDBNull(8) ? null : rdr.GetString(8),
                    CreatedAtText: rdr.GetString(9),
                    Replies: repliesMap.TryGetValue(id, out var rep) ? rep : new List<ParentTicketReplyItem>()
                ));
            }
        }
        catch (Exception ex)
        {
            logger.LogDebug(ex, "Bảng public.parent_support_requests chưa tồn tại.");
        }

        return Ok(new { studentTickets, parentTickets });
    }

    [HttpPost("student/{id:guid}/reply")]
    public async Task<IActionResult> ReplyStudentTicket(
        Guid id,
        [FromBody] StaffSupportReplyInput input,
        CancellationToken ct)
    {
        var body = input.Message?.Trim() ?? "";
        if (string.IsNullOrWhiteSpace(body))
            return BadRequest(new { error = "Vui lòng nhập nội dung phản hồi." });

        var conn = db.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        Guid? studentId = null;
        string? json = null;
        await using (var getCmd = conn.CreateCommand())
        {
            getCmd.CommandText = "SELECT student_id, payload_json FROM public.student_support_requests WHERE id = @id LIMIT 1;";
            AddParam(getCmd, "id", id);
            await using var rdr = await getCmd.ExecuteReaderAsync(ct);
            if (await rdr.ReadAsync(ct))
            {
                studentId = rdr.GetGuid(0);
                json = rdr.GetString(1);
            }
        }

        if (string.IsNullOrWhiteSpace(json))
            return NotFound(new { error = "Không tìm thấy phiếu hỗ trợ học sinh." });

        var dto = JsonSerializer.Deserialize<SupportRequestDto>(json);
        if (dto == null) return NotFound(new { error = "Dữ liệu phiếu hỗ trợ không hợp lệ." });

        var staffName = GetStaffName();
        dto.Messages ??= new List<SupportRequestMessageDto>();
        dto.Messages.Add(new SupportRequestMessageDto
        {
            Id = Guid.NewGuid().ToString(),
            SenderRole = "staff",
            SenderName = $"{staffName} (Phòng Giáo vụ)",
            Message = body,
            CreatedAt = DateTime.Now
        });

        if (input.MarkResolved)
        {
            dto.Status = "resolved";
            dto.StatusTextVi = "Đã phản hồi & Xử lý xong";
        }
        else
        {
            dto.Status = "processing";
            dto.StatusTextVi = "Đang xử lý (Đã phản hồi)";
        }

        await using (var updCmd = conn.CreateCommand())
        {
            updCmd.CommandText = "UPDATE public.student_support_requests SET payload_json = @payload, updated_at = now() WHERE id = @id;";
            AddParam(updCmd, "payload", JsonSerializer.Serialize(dto));
            AddParam(updCmd, "id", id);
            await updCmd.ExecuteNonQueryAsync(ct);
        }

        if (studentId.HasValue)
        {
            StudentController.BroadcastStudentEvent(
                studentId,
                "support_ticket_replied",
                $"Phản hồi phiếu hỗ trợ {dto.RequestCode}",
                body.Length > 120 ? body[..120] + "..." : body,
                "/student/support");
        }

        return Ok(dto);
    }

    [HttpPost("parent/{id:guid}/reply")]
    public async Task<IActionResult> ReplyParentTicket(
        Guid id,
        [FromBody] StaffSupportReplyInput input,
        CancellationToken ct)
    {
        var body = input.Message?.Trim() ?? "";
        if (string.IsNullOrWhiteSpace(body))
            return BadRequest(new { error = "Vui lòng nhập nội dung phản hồi." });

        var conn = db.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        var staffName = $"{GetStaffName()} (Phòng Giáo vụ)";
        var nowText = DateTime.Now.ToString("dd/MM/yyyy HH:mm");

        await using (var insCmd = conn.CreateCommand())
        {
            insCmd.CommandText = @"
                INSERT INTO public.parent_support_replies
                    (id, request_id, sender_role, sender_name, content, created_at_text, created_at)
                VALUES
                    (@id, @reqId, 'staff', @sender, @content, @ts, now());";
            AddParam(insCmd, "id", Guid.NewGuid());
            AddParam(insCmd, "reqId", id);
            AddParam(insCmd, "sender", staffName);
            AddParam(insCmd, "content", body);
            AddParam(insCmd, "ts", nowText);
            await insCmd.ExecuteNonQueryAsync(ct);
        }

        var status = input.MarkResolved ? "completed" : "processing";
        var statusText = input.MarkResolved ? "Đã xử lý xong" : "Đã phản hồi";
        await using (var updCmd = conn.CreateCommand())
        {
            updCmd.CommandText = @"
                UPDATE public.parent_support_requests
                SET status = @status, status_text_vi = @statusText, response_note = @note, updated_at = now()
                WHERE id = @id;";
            AddParam(updCmd, "status", status);
            AddParam(updCmd, "statusText", statusText);
            AddParam(updCmd, "note", body);
            AddParam(updCmd, "id", id);
            var affected = await updCmd.ExecuteNonQueryAsync(ct);
            if (affected == 0) return NotFound(new { error = "Không tìm thấy phiếu hỗ trợ phụ huynh." });
        }

        return Ok(new { id, status, statusTextVi = statusText, responseNote = body });
    }
}

public sealed record StaffSupportReplyInput(string Message, bool MarkResolved = false);

public sealed record ParentTicketReplyItem(
    Guid Id,
    string SenderRole,
    string SenderName,
    string Content,
    string CreatedAtText
);

public sealed record ParentTicketSummary(
    Guid Id,
    string RequestCode,
    string StudentName,
    string RequestTypeTextVi,
    string Subject,
    string Description,
    string Status,
    string StatusTextVi,
    string? ResponseNote,
    string CreatedAtText,
    List<ParentTicketReplyItem> Replies
);
