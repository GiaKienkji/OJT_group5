using Microsoft.EntityFrameworkCore;
using System.ComponentModel.DataAnnotations;
using System.Data;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Npgsql;
using SOMS.Api.Authorization;
using SOMS.Application.Common.Security;
using SOMS.Application.Modules.Admin.Interfaces;
using SOMS.Infrastructure.Data;

namespace SOMS.Api.Controllers;

[ApiController]
[Route("api/management/announcements")]
[Authorize]
public class ManagementAnnouncementsController : SchoolScopedController
{
    private readonly SomsDbContext _dbContext;
    private readonly IAuditLogService _auditLogService;

    public ManagementAnnouncementsController(SomsDbContext dbContext, IAuditLogService auditLogService)
    {
        _dbContext = dbContext;
        _auditLogService = auditLogService;
    }

    [HttpGet]
    [RequirePermission(PermissionCodes.OperationsView)]
    public async Task<IActionResult> GetAnnouncements([FromQuery] Guid schoolId, CancellationToken cancellationToken)
    {
        await EnsureTableAsync(cancellationToken);

        var items = new List<AnnouncementItemResponse>();
        var conn = _dbContext.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open)
        {
            await conn.OpenAsync(cancellationToken);
        }

        await using (var cmd = conn.CreateCommand())
        {
            cmd.CommandText = """
                SELECT a.id,
                       a.school_id,
                       a.title,
                       a.content,
                       a.priority,
                       a.target_audience,
                       a.target_audience_name_vi,
                       a.sender_name,
                       a.sender_role,
                       a.status,
                       a.created_at,
                       COALESCE((
                           SELECT COUNT(DISTINCT n.user_id) FROM public.notifications n
                           WHERE n.kind = 'announcement' AND n.payload ->> 'announcementId' = a.id::text
                       ), a.total_target_count) AS real_target_count,
                       COALESCE((
                           SELECT COUNT(DISTINCT n.user_id) FROM public.notifications n
                           WHERE n.kind = 'announcement' AND n.payload ->> 'announcementId' = a.id::text AND n.read_at IS NOT NULL
                       ), 0) AS real_read_count, a.sender_id
                FROM public.school_announcements a
                WHERE a.school_id = @schoolId
                ORDER BY a.created_at DESC
                """;
            cmd.Parameters.Add(new NpgsqlParameter("@schoolId", schoolId));

            await using var reader = await cmd.ExecuteReaderAsync(cancellationToken);
            while (await reader.ReadAsync(cancellationToken))
            {
                items.Add(new AnnouncementItemResponse
                {
                    CanManage = !reader.IsDBNull(13) && reader.GetGuid(13) == ActorId,
                    Id = reader.GetGuid(0).ToString(),
                    SchoolId = reader.GetGuid(1).ToString(),
                    Title = reader.GetString(2),
                    Content = reader.GetString(3),
                    Priority = reader.GetString(4),
                    TargetAudience = reader.GetString(5),
                    TargetAudienceNameVi = reader.GetString(6),
                    SenderName = reader.GetString(7),
                    SenderRole = reader.GetString(8),
                    Status = reader.GetString(9),
                    CreatedAt = reader.GetFieldValue<DateTimeOffset>(10).ToString("O"),
                    TotalTargetCount = Convert.ToInt32(reader.GetValue(11)),
                    ReadCount = Convert.ToInt32(reader.GetValue(12)),
                    RecentReaders = new List<AnnouncementReaderDto>()
                });
            }
        }

        if (items.Count > 0)
        {
            var ids = items.Select(x => x.Id).ToArray();
            await using var readerCmd = conn.CreateCommand();
            readerCmd.CommandText = """
                SELECT n.payload ->> 'announcementId' AS announcement_id,
                       COALESCE(p.full_name, 'Người dùng SOMS') AS full_name,
                       COALESCE(n.kind, 'system') AS channel,
                       n.read_at
                FROM public.notifications n
                LEFT JOIN public.profiles p ON p.id = n.user_id
                WHERE n.kind = 'announcement' AND (n.payload ->> 'announcementId') = ANY(@ids)
                  AND n.read_at IS NOT NULL
                ORDER BY n.read_at DESC

                """;
            readerCmd.Parameters.Add(new NpgsqlParameter("@ids", ids));

            await using var rdr = await readerCmd.ExecuteReaderAsync(cancellationToken);
            var lookup = items.ToDictionary(x => x.Id);
            while (await rdr.ReadAsync(cancellationToken))
            {
                var annId = rdr.IsDBNull(0) ? null : rdr.GetString(0);
                if (annId != null && lookup.TryGetValue(annId, out var ann) && ann.RecentReaders.Count < 5)
                {
                    ann.RecentReaders.Add(new AnnouncementReaderDto
                    {
                        FullName = rdr.GetString(1),
                        Channel = rdr.GetString(2),
                        ReadAt = rdr.GetFieldValue<DateTimeOffset>(3).ToString("O")
                    });
                }
            }
        }

        return Ok(items);
    }

    [HttpPost]
    [RequirePermission(PermissionCodes.AnnouncementsPublishSchool)]
    public async Task<IActionResult> CreateAnnouncement([FromBody] CreateAnnouncementInput input, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(input.Title) || string.IsNullOrWhiteSpace(input.Content))
        {
            return BadRequest(new { message = "Tiêu đề và nội dung thông báo không được để trống." });
        }

        await EnsureTableAsync(cancellationToken);

        var id = Guid.NewGuid();
        if (input.SchoolId != SchoolId) return Forbid();
        var schoolId = SchoolId;
        var priority = string.IsNullOrWhiteSpace(input.Priority) ? "normal" : input.Priority.Trim().ToLowerInvariant();
        var audience = string.IsNullOrWhiteSpace(input.TargetAudience) ? "all" : input.TargetAudience.Trim().ToLowerInvariant();

        if (audience is not ("teachers" or "students" or "parents" or "all") ||
            priority is not ("normal" or "important" or "urgent")) return BadRequest();

        var (audienceNameVi, roleFilter) = audience switch
        {
            "teachers" => ("Đội ngũ Giáo viên & Cán bộ", new[] { "teacher", "head_of_department", "academic_affairs", "accountant", "facility_staff" }),
            "students" => ("Học sinh toàn trường", new[] { "student" }),
            "parents" => ("Phụ huynh học sinh", new[] { "parent" }),
            _ => ("Toàn trường (CB, GV, HS, PH)", new[] { "system_admin", "school_management", "academic_affairs", "head_of_department", "teacher", "accountant", "facility_staff", "student", "parent" })
        };

        var currentUserId = ActorId;
        var senderName = await Db.Profiles.Where(p => p.Id == ActorId).Select(p => p.FullName).SingleAsync(cancellationToken);
        var senderRole = await Db.SchoolMemberships.Where(m => m.UserId == ActorId && m.SchoolId == SchoolId &&
            m.Status == "active" && m.Role.RolePermissions.Any(p => p.PermissionCode == PermissionCodes.AnnouncementsPublishSchool))
            .Select(m => m.Role.NameVi).FirstAsync(cancellationToken);

        var conn = _dbContext.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open)
        {
            await conn.OpenAsync(cancellationToken);
        }

        await using (var insertCmd = conn.CreateCommand())
        {
            insertCmd.CommandText = """
                INSERT INTO public.school_announcements
                    (id, school_id, title, content, priority, target_audience, target_audience_name_vi, sender_id, sender_name, sender_role, total_target_count, status)
                VALUES
                    (@id, @schoolId, @title, @content, @priority, @audience, @audienceNameVi, @senderId, @senderName, @senderRole, 0, 'published')
                """;
            insertCmd.Parameters.Add(new NpgsqlParameter("@id", id));
            insertCmd.Parameters.Add(new NpgsqlParameter("@schoolId", schoolId));
            insertCmd.Parameters.Add(new NpgsqlParameter("@title", input.Title.Trim()));
            insertCmd.Parameters.Add(new NpgsqlParameter("@content", input.Content.Trim()));
            insertCmd.Parameters.Add(new NpgsqlParameter("@priority", priority));
            insertCmd.Parameters.Add(new NpgsqlParameter("@audience", audience));
            insertCmd.Parameters.Add(new NpgsqlParameter("@audienceNameVi", audienceNameVi));
            insertCmd.Parameters.Add(new NpgsqlParameter("@senderId", (object?)currentUserId ?? DBNull.Value));
            insertCmd.Parameters.Add(new NpgsqlParameter("@senderName", senderName));
            insertCmd.Parameters.Add(new NpgsqlParameter("@senderRole", senderRole));
            await insertCmd.ExecuteNonQueryAsync(cancellationToken);
        }

        var recipientCount = 0;
        await using (var notifyCmd = conn.CreateCommand())
        {
            notifyCmd.CommandText = """
                INSERT INTO public.notifications (user_id, title, message, kind, payload)
                SELECT DISTINCT sm.user_id,
                       @title,
                       @content,
                       'announcement',
                       jsonb_build_object('announcementId', @annId, 'priority', @priority, 'targetAudience', @audience)
                FROM public.school_memberships sm
                JOIN public.profiles p ON p.id = sm.user_id AND p.status = 'active'
                WHERE sm.school_id = @schoolId
                  AND sm.status = 'active'
                  AND (sm.valid_from IS NULL OR sm.valid_from <= CURRENT_DATE)
                  AND (sm.valid_to IS NULL OR sm.valid_to >= CURRENT_DATE)
                  AND sm.role_code = ANY(@roles)
                """;
            notifyCmd.Parameters.Add(new NpgsqlParameter("@title", input.Title.Trim()));
            notifyCmd.Parameters.Add(new NpgsqlParameter("@content", input.Content.Trim()));
            notifyCmd.Parameters.Add(new NpgsqlParameter("@annId", id.ToString()));
            notifyCmd.Parameters.Add(new NpgsqlParameter("@priority", priority));
            notifyCmd.Parameters.Add(new NpgsqlParameter("@audience", audience));
            notifyCmd.Parameters.Add(new NpgsqlParameter("@schoolId", schoolId));
            notifyCmd.Parameters.Add(new NpgsqlParameter("@roles", roleFilter));
            recipientCount = await notifyCmd.ExecuteNonQueryAsync(cancellationToken);
        }

        await using (var updateCmd = conn.CreateCommand())
        {
            updateCmd.CommandText = "UPDATE public.school_announcements SET total_target_count = @cnt WHERE id = @id";
            updateCmd.Parameters.Add(new NpgsqlParameter("@cnt", recipientCount));
            updateCmd.Parameters.Add(new NpgsqlParameter("@id", id));
            await updateCmd.ExecuteNonQueryAsync(cancellationToken);
        }

        await _auditLogService.LogAsync(
            action: "CREATE_ANNOUNCEMENT",
            entityName: "SchoolAnnouncement",
            entityId: id.ToString(),
            details: $"Ban Giám Hiệu phát hành thông báo \"{input.Title.Trim()}\" tới {recipientCount} tài khoản ({audienceNameVi})",
            userId: currentUserId,
            schoolId: schoolId,
            ipAddress: HttpContext.Connection.RemoteIpAddress?.ToString(),
            cancellationToken: cancellationToken
        );

        return Ok(new AnnouncementItemResponse
        {
            Id = id.ToString(),
            SchoolId = schoolId.ToString(),
            Title = input.Title.Trim(),
            Content = input.Content.Trim(),
            Priority = priority,
            TargetAudience = audience,
            TargetAudienceNameVi = audienceNameVi,
            SenderName = senderName,
            SenderRole = senderRole,
            TotalTargetCount = recipientCount,
            ReadCount = 0,
            Status = "published",
            CreatedAt = DateTimeOffset.UtcNow.ToString("O"),
            RecentReaders = new List<AnnouncementReaderDto>()
        });
    }

    [HttpDelete("{id:guid}")]
    [RequirePermission(PermissionCodes.AnnouncementsPublishSchool)]
    public async Task<IActionResult> DeleteAnnouncement(Guid id, CancellationToken cancellationToken)
    {
        await EnsureTableAsync(cancellationToken);

        var conn = _dbContext.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open)
        {
            await conn.OpenAsync(cancellationToken);
        }

        await using var cmd = conn.CreateCommand();
        cmd.CommandText = "DELETE FROM public.school_announcements WHERE id = @id AND school_id = @school AND sender_id = @actor";
        cmd.Parameters.Add(new NpgsqlParameter("id", id));
        cmd.Parameters.Add(new NpgsqlParameter("school", SchoolId));
        cmd.Parameters.Add(new NpgsqlParameter("actor", ActorId));
        var affected = await cmd.ExecuteNonQueryAsync(cancellationToken);
        if (affected == 0)
        {
            return NotFound(new { message = "Không tìm thấy thông báo." });
        }

        await Db.Database.ExecuteSqlInterpolatedAsync($"""
            DELETE FROM public.notifications WHERE kind IN ('announcement','announcement_reminder')
            AND payload->>'announcementId' = {id.ToString()}
            """, cancellationToken);
        return Ok(new { message = "Đã xóa thông báo." });
    }

    [HttpPost("{id:guid}/remind")]
    [RequirePermission(PermissionCodes.AnnouncementsPublishSchool)]
    public async Task<IActionResult> RemindUnread(Guid id, CancellationToken cancellationToken)
    {
        await EnsureTableAsync(cancellationToken);

        var conn = _dbContext.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open)
        {
            await conn.OpenAsync(cancellationToken);
        }

        var owned = await Db.Database.SqlQuery<Guid>($"""
            SELECT id AS "Value" FROM public.school_announcements
            WHERE id = {id} AND sender_id = {ActorId} AND school_id = {SchoolId} FOR UPDATE
            """).ToListAsync(cancellationToken);
        if (owned.Count == 0) return NotFound();

        await using var cmd = conn.CreateCommand();
        cmd.CommandText = """
            INSERT INTO public.notifications (user_id, title, message, kind, payload)
            SELECT DISTINCT n.user_id,
                   'Nhắc đọc thông báo: ' || a.title,
                   'Ban Giám Hiệu nhắc bạn vui lòng xem thông báo quan trọng: ' || a.title,
                   'announcement_reminder',
                   jsonb_build_object('announcementId', a.id::text, 'reminder', true)
            FROM public.notifications n
            JOIN public.school_announcements a ON a.id = @id
            WHERE n.kind = 'announcement' AND n.payload ->> 'announcementId' = @idStr
              AND EXISTS (SELECT 1 FROM public.school_memberships m JOIN public.profiles p ON p.id=m.user_id
                  WHERE m.school_id=a.school_id AND m.user_id=n.user_id AND m.status='active' AND p.status='active'
                  AND (m.valid_from IS NULL OR m.valid_from<=CURRENT_DATE)
                  AND (m.valid_to IS NULL OR m.valid_to>=CURRENT_DATE))
              AND NOT EXISTS (SELECT 1 FROM public.notifications prior
                  WHERE prior.user_id=n.user_id AND prior.payload->>'announcementId'=@idStr
                    AND ((prior.kind='announcement_reminder' AND prior.read_at IS NULL)
                         OR (prior.kind='announcement' AND prior.read_at IS NOT NULL)))
              AND n.read_at IS NULL
            """;
        cmd.Parameters.Add(new NpgsqlParameter("@id", id));
        cmd.Parameters.Add(new NpgsqlParameter("@idStr", id.ToString()));
        var remindedCount = await cmd.ExecuteNonQueryAsync(cancellationToken);

        return Ok(new { remindedCount, message = $"Đã gửi thông báo nhắc tới {remindedCount} người chưa đọc." });
    }

    private async Task EnsureTableAsync(CancellationToken cancellationToken)
    {
        await _dbContext.Database.ExecuteSqlRawAsync("""
            CREATE TABLE IF NOT EXISTS public.school_announcements (
                id uuid PRIMARY KEY,
                school_id uuid NOT NULL,
                title text NOT NULL,
                content text NOT NULL,
                priority text NOT NULL DEFAULT 'normal',
                target_audience text NOT NULL DEFAULT 'all',
                target_audience_name_vi text NOT NULL DEFAULT 'Toàn trường',
                sender_id uuid NULL,
                sender_name text NOT NULL DEFAULT 'Ban Giám Hiệu',
                sender_role text NOT NULL DEFAULT 'Ban Giám Hiệu',
                total_target_count integer NOT NULL DEFAULT 0,
                status text NOT NULL DEFAULT 'published',
                created_at timestamptz NOT NULL DEFAULT now()
            );
            """, cancellationToken);
    }

}

public class CreateAnnouncementInput
{
    public Guid SchoolId { get; set; }
    [Required]
    public string Title { get; set; } = string.Empty;
    [Required]
    public string Content { get; set; } = string.Empty;
    public string Priority { get; set; } = "normal";
    public string TargetAudience { get; set; } = "all";
    public string? SenderName { get; set; }
    public string? SenderRole { get; set; }
}

public class AnnouncementItemResponse
{
    public string Id { get; set; } = string.Empty;
    public string SchoolId { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Content { get; set; } = string.Empty;
    public string Priority { get; set; } = "normal";
    public string TargetAudience { get; set; } = "all";
    public string TargetAudienceNameVi { get; set; } = string.Empty;
    public string SenderName { get; set; } = string.Empty;
    public string SenderRole { get; set; } = string.Empty;
    public bool CanManage { get; set; }
    public int TotalTargetCount { get; set; }
    public int ReadCount { get; set; }
    public string Status { get; set; } = "published";
    public string CreatedAt { get; set; } = string.Empty;
    public List<AnnouncementReaderDto> RecentReaders { get; set; } = new();
}

public class AnnouncementReaderDto
{
    public string FullName { get; set; } = string.Empty;
    public string Channel { get; set; } = string.Empty;
    public string ReadAt { get; set; } = string.Empty;
}
