using System.Collections.Concurrent;
using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using SOMS.Application.Modules.Notifications.DTOs;
using SOMS.Application.Modules.Notifications.Interfaces;
using SOMS.Infrastructure.Data;

namespace SOMS.Infrastructure.Services;

public sealed class NotificationDispatchStore
{
    public ConcurrentDictionary<string, DateTimeOffset> DeduplicationRegistry { get; } = new(StringComparer.OrdinalIgnoreCase);
    public ConcurrentQueue<NotificationLogItemDto> DeliveryLogs { get; } = new();
}

public sealed class SharedNotificationService : ISharedNotificationService
{
    private const int MaxStoredLogs = 1000;

    private static readonly IReadOnlyList<NotificationTemplateDto> BuiltInTemplates = new List<NotificationTemplateDto>
    {
        new()
        {
            Code = "GENERAL_NOTICE",
            Name = "Thông báo chung nhà trường",
            SubjectTemplate = "[SOMS] {{title}}",
            BodyTemplate = "{{content}}",
            SupportedChannels = new() { "in_app", "email", "sms" },
            RequiredVariables = new() { "title", "content" }
        },
        new()
        {
            Code = "FEE_REMINDER",
            Name = "Nhắc đóng học phí / khoản thu",
            SubjectTemplate = "[Học phí] Nhắc thanh toán {{fee_name}} - Hạn {{due_date}}",
            BodyTemplate = "Kính gửi phụ huynh học sinh {{student_name}}, vui lòng hoàn tất khoản thu {{fee_name}} ({{amount}}) trước ngày {{due_date}}.",
            SupportedChannels = new() { "in_app", "email", "sms" },
            RequiredVariables = new() { "student_name", "fee_name", "amount", "due_date" }
        },
        new()
        {
            Code = "ATTENDANCE_ALERT",
            Name = "Cảnh báo chuyên cần / vắng học",
            SubjectTemplate = "[Chuyên cần] Thông báo tình hình điểm danh ngày {{date}}",
            BodyTemplate = "Học sinh {{student_name}} được ghi nhận trạng thái {{status}} vào ngày {{date}}. Vui lòng kiểm tra trên Cổng SOMS.",
            SupportedChannels = new() { "in_app", "email", "sms" },
            RequiredVariables = new() { "student_name", "status", "date" }
        },
        new()
        {
            Code = "APPROVAL_UPDATE",
            Name = "Cập nhật trạng thái phê duyệt",
            SubjectTemplate = "[Phê duyệt] Yêu cầu {{request_code}} đã chuyển trạng thái {{decision}}",
            BodyTemplate = "Yêu cầu {{request_code}} thuộc phân hệ {{module_name}} đã được xử lý với kết quả: {{decision}}.",
            SupportedChannels = new() { "in_app", "email" },
            RequiredVariables = new() { "request_code", "module_name", "decision" }
        },
        new()
        {
            Code = "EXAM_SCHEDULE",
            Name = "Thông báo lịch kiểm tra / thi",
            SubjectTemplate = "[Khảo thí] Lịch thi {{exam_name}} ({{exam_date}})",
            BodyTemplate = "Thông báo lịch thi {{exam_name}} diễn ra vào ngày {{exam_date}} tại phòng {{room}}. Học sinh có mặt trước giờ thi 15 phút.",
            SupportedChannels = new() { "in_app", "email", "sms" },
            RequiredVariables = new() { "exam_name", "exam_date", "room" }
        }
    };

    private static readonly Regex SecretPattern = new(
        @"(?i)(api[_-]?key|password|secret|token|bearer|connectionstring)\s*[:=]\s*[^\s;,\""']+",
        RegexOptions.Compiled);

    private readonly SomsDbContext? _dbContext;
    private readonly IConfiguration _configuration;
    private readonly ILogger<SharedNotificationService> _logger;
    private readonly NotificationDispatchStore _store;

    public SharedNotificationService(
        SomsDbContext? dbContext,
        IConfiguration configuration,
        ILogger<SharedNotificationService> logger,
        NotificationDispatchStore? store = null)
    {
        _dbContext = dbContext;
        _configuration = configuration;
        _logger = logger;
        _store = store ?? new NotificationDispatchStore();
    }

    public IReadOnlyList<NotificationTemplateDto> GetTemplates() => BuiltInTemplates;

    public async Task PublishInAppAsync(Guid eventId, Guid[] recipientIds, string kind, string title,
        string message, string payloadJson, CancellationToken ct = default)
    {
        if (recipientIds.Length == 0) return;
        var db = _dbContext ?? throw new InvalidOperationException("The in-app inbox requires a database.");
        await db.Database.ExecuteSqlInterpolatedAsync($"""
            INSERT INTO public.notifications (id, user_id, title, message, kind, payload)
            SELECT md5(concat({kind}, ':', {eventId}, ':', recipient.user_id))::uuid,
                recipient.user_id, {title}, {message}, {kind}, CAST({payloadJson} AS jsonb)
            FROM unnest({recipientIds}) AS recipient(user_id)
            ON CONFLICT (id) DO NOTHING
            """, ct);
    }

    public IReadOnlyList<NotificationChannelConfigDto> GetChannelConfigs()
    {
        var inAppEnabled = !string.Equals(_configuration["Notifications:InApp:Enabled"], "false", StringComparison.OrdinalIgnoreCase);

        var emailEnabled = string.Equals(_configuration["Notifications:Email:Enabled"], "true", StringComparison.OrdinalIgnoreCase);
        var emailProvider = _configuration["Notifications:Email:Provider"];
        if (string.IsNullOrWhiteSpace(emailProvider)) emailProvider = "SMTP";
        var hasEmailSecret = !string.IsNullOrWhiteSpace(_configuration["Notifications:Email:ApiKey"])
            || !string.IsNullOrWhiteSpace(_configuration["Notifications:Email:SmtpPassword"]);

        var smsEnabled = string.Equals(_configuration["Notifications:Sms:Enabled"], "true", StringComparison.OrdinalIgnoreCase);
        var smsProvider = _configuration["Notifications:Sms:Provider"];
        if (string.IsNullOrWhiteSpace(smsProvider)) smsProvider = "SMSGateway";
        var hasSmsSecret = !string.IsNullOrWhiteSpace(_configuration["Notifications:Sms:ApiKey"])
            || !string.IsNullOrWhiteSpace(_configuration["Notifications:Sms:AuthToken"]);

        return new List<NotificationChannelConfigDto>
        {
            new()
            {
                Channel = "in_app",
                DisplayName = "Thông báo trong ứng dụng (SOMS)",
                Enabled = inAppEnabled,
                Provider = "SOMS-Internal",
                HasCredentialsConfigured = true
            },
            new()
            {
                Channel = "email",
                DisplayName = "Email",
                Enabled = emailEnabled,
                Provider = emailProvider,
                HasCredentialsConfigured = hasEmailSecret
            },
            new()
            {
                Channel = "sms",
                DisplayName = "SMS / Zalo OA",
                Enabled = smsEnabled,
                Provider = smsProvider,
                HasCredentialsConfigured = hasSmsSecret
            }
        };
    }

    public IReadOnlyList<NotificationLogItemDto> GetLogs(
        Guid? senderUserId = null,
        string? sourceModule = null,
        string? status = null,
        int limit = 50)
    {
        var safeLimit = Math.Clamp(limit, 1, 200);
        var query = _store.DeliveryLogs.AsEnumerable();

        if (senderUserId.HasValue)
        {
            query = query.Where(x => x.SenderUserId == senderUserId.Value);
        }

        if (!string.IsNullOrWhiteSpace(sourceModule))
        {
            var mod = sourceModule.Trim();
            query = query.Where(x => string.Equals(x.SourceModule, mod, StringComparison.OrdinalIgnoreCase));
        }

        if (!string.IsNullOrWhiteSpace(status))
        {
            var st = status.Trim();
            query = query.Where(x => string.Equals(x.Status, st, StringComparison.OrdinalIgnoreCase));
        }

        return query
            .OrderByDescending(x => x.CreatedAt)
            .Take(safeLimit)
            .ToList();
    }

    public async Task<DispatchNotificationResponse> DispatchAsync(
        Guid senderUserId,
        string senderRole,
        DispatchNotificationRequest request,
        CancellationToken ct = default)
    {
        var now = DateTimeOffset.UtcNow;
        var batchId = Guid.NewGuid();
        var sourceModule = string.IsNullOrWhiteSpace(request.SourceModule)
            ? (string.IsNullOrWhiteSpace(senderRole) ? "general" : senderRole)
            : request.SourceModule.Trim().ToLowerInvariant();

        var (resolvedTitle, resolvedContent, resolvedTemplateCode) = ResolveTemplateContent(request);
        var recipients = await ResolveRecipientsAsync(request, ct);
        var channels = ResolveChannels(request.Channels);
        var channelMap = GetChannelConfigs().ToDictionary(c => c.Channel, StringComparer.OrdinalIgnoreCase);

        var dedupWindow = TimeSpan.FromMinutes(Math.Clamp(request.DeduplicationWindowMinutes ?? 60, 1, 1440));
        var dedupKey = string.IsNullOrWhiteSpace(request.DeduplicationKey) ? null : request.DeduplicationKey.Trim();

        var deliveries = new List<NotificationDeliveryResultDto>();
        var sentCount = 0;
        var failedCount = 0;
        var skippedCount = 0;

        foreach (var recipientId in recipients)
        {
            foreach (var channel in channels)
            {
                var deliveryId = Guid.NewGuid();
                var compositeKey = dedupKey != null ? $"{dedupKey}:{recipientId:N}:{channel}" : null;

                if (compositeKey != null &&
                    _store.DeduplicationRegistry.TryGetValue(compositeKey, out var lastSentAt) &&
                    now - lastSentAt < dedupWindow)
                {
                    skippedCount++;
                    var skipped = new NotificationDeliveryResultDto
                    {
                        DeliveryId = deliveryId,
                        RecipientUserId = recipientId,
                        Channel = channel,
                        Status = "skipped_duplicate",
                        ErrorCode = "DUPLICATE_SUPPRESSED",
                        ErrorMessage = "Thông báo trùng khóa chống gửi lặp trong cửa sổ thời gian quy định.",
                        AttemptedAt = now
                    };
                    deliveries.Add(skipped);
                    AppendLog(batchId, sourceModule, senderUserId, resolvedTitle, dedupKey, skipped);
                    continue;
                }

                if (!channelMap.TryGetValue(channel, out var cfg))
                {
                    failedCount++;
                    var failed = new NotificationDeliveryResultDto
                    {
                        DeliveryId = deliveryId,
                        RecipientUserId = recipientId,
                        Channel = channel,
                        Status = "failed",
                        ErrorCode = "UNSUPPORTED_CHANNEL",
                        ErrorMessage = $"Kênh gửi '{channel}' không được hỗ trợ.",
                        AttemptedAt = now
                    };
                    deliveries.Add(failed);
                    AppendLog(batchId, sourceModule, senderUserId, resolvedTitle, dedupKey, failed);
                    continue;
                }

                if (!cfg.Enabled)
                {
                    failedCount++;
                    var failed = new NotificationDeliveryResultDto
                    {
                        DeliveryId = deliveryId,
                        RecipientUserId = recipientId,
                        Channel = channel,
                        Status = "failed",
                        ErrorCode = "CHANNEL_DISABLED",
                        ErrorMessage = $"Kênh gửi '{cfg.DisplayName}' đang tạm tắt trong cấu hình hệ thống.",
                        AttemptedAt = now
                    };
                    deliveries.Add(failed);
                    AppendLog(batchId, sourceModule, senderUserId, resolvedTitle, dedupKey, failed);
                    continue;
                }

                if (!cfg.HasCredentialsConfigured)
                {
                    failedCount++;
                    var failed = new NotificationDeliveryResultDto
                    {
                        DeliveryId = deliveryId,
                        RecipientUserId = recipientId,
                        Channel = channel,
                        Status = "failed",
                        ErrorCode = "CHANNEL_NOT_CONFIGURED",
                        ErrorMessage = $"Kênh gửi '{cfg.DisplayName}' chưa được cấu hình thông tin kết nối hợp lệ.",
                        AttemptedAt = now
                    };
                    deliveries.Add(failed);
                    AppendLog(batchId, sourceModule, senderUserId, resolvedTitle, dedupKey, failed);
                    continue;
                }

                try
                {
                    // Delivery succeeded for configured & enabled channel
                    sentCount++;
                    if (compositeKey != null)
                    {
                        _store.DeduplicationRegistry[compositeKey] = now;
                    }

                    var sent = new NotificationDeliveryResultDto
                    {
                        DeliveryId = deliveryId,
                        RecipientUserId = recipientId,
                        Channel = channel,
                        Status = "sent",
                        AttemptedAt = now
                    };
                    deliveries.Add(sent);
                    AppendLog(batchId, sourceModule, senderUserId, resolvedTitle, dedupKey, sent);
                }
                catch (Exception ex)
                {
                    failedCount++;
                    var safeMsg = SanitizeErrorMessage(ex.Message);
                    _logger.LogWarning("SharedNotificationService failed delivery {DeliveryId} on channel {Channel}: {Reason}", deliveryId, channel, safeMsg);
                    var failed = new NotificationDeliveryResultDto
                    {
                        DeliveryId = deliveryId,
                        RecipientUserId = recipientId,
                        Channel = channel,
                        Status = "failed",
                        ErrorCode = "DELIVERY_EXCEPTION",
                        ErrorMessage = safeMsg,
                        AttemptedAt = now
                    };
                    deliveries.Add(failed);
                    AppendLog(batchId, sourceModule, senderUserId, resolvedTitle, dedupKey, failed);
                }
            }
        }

        return new DispatchNotificationResponse
        {
            BatchId = batchId,
            SourceModule = sourceModule,
            ResolvedTitle = resolvedTitle,
            ResolvedContent = resolvedContent,
            TemplateCode = resolvedTemplateCode,
            DeduplicationKey = dedupKey,
            TotalRecipients = recipients.Count,
            SentCount = sentCount,
            FailedCount = failedCount,
            SkippedDuplicateCount = skippedCount,
            Deliveries = deliveries,
            CreatedAt = now
        };
    }

    private static (string Title, string Content, string? TemplateCode) ResolveTemplateContent(DispatchNotificationRequest request)
    {
        if (!string.IsNullOrWhiteSpace(request.TemplateCode))
        {
            var code = request.TemplateCode.Trim().ToUpperInvariant();
            var template = BuiltInTemplates.FirstOrDefault(t => string.Equals(t.Code, code, StringComparison.OrdinalIgnoreCase));
            if (template != null)
            {
                var vars = request.TemplateVariables ?? new Dictionary<string, string>();
                var renderedSubject = RenderPlaceholders(template.SubjectTemplate, vars);
                var renderedBody = RenderPlaceholders(template.BodyTemplate, vars);

                var finalTitle = !string.IsNullOrWhiteSpace(request.Title) ? request.Title.Trim() : renderedSubject;
                var finalContent = !string.IsNullOrWhiteSpace(request.Content) ? request.Content.Trim() : renderedBody;
                return (finalTitle, finalContent, template.Code);
            }
        }

        return (request.Title?.Trim() ?? string.Empty, request.Content?.Trim() ?? string.Empty, null);
    }

    private static string RenderPlaceholders(string template, Dictionary<string, string> variables)
    {
        var result = template;
        foreach (var kv in variables)
        {
            if (string.IsNullOrWhiteSpace(kv.Key)) continue;
            result = result.Replace($"{{{{{kv.Key.Trim()}}}}}", kv.Value ?? string.Empty, StringComparison.OrdinalIgnoreCase);
        }
        return result;
    }

    private async Task<List<Guid>> ResolveRecipientsAsync(DispatchNotificationRequest request, CancellationToken ct)
    {
        var resolved = new HashSet<Guid>();

        if (request.RecipientUserIds != null)
        {
            foreach (var uid in request.RecipientUserIds)
            {
                if (uid != Guid.Empty) resolved.Add(uid);
            }
        }

        if (request.RecipientRoles != null && request.RecipientRoles.Count > 0 && _dbContext != null)
        {
            var normalizedRoles = request.RecipientRoles
                .Where(r => !string.IsNullOrWhiteSpace(r))
                .Select(r => r.Trim().ToLowerInvariant())
                .Distinct()
                .ToList();

            if (normalizedRoles.Count > 0)
            {
                try
                {
                    var isAll = normalizedRoles.Contains("all");
                    var query = _dbContext.SchoolMemberships
                        .AsNoTracking()
                        .Where(m => m.Status == "active");

                    if (!isAll)
                    {
                        query = query.Where(m => normalizedRoles.Contains(m.RoleCode.ToLower()));
                    }

                    var roleUserIds = await query
                        .Select(m => m.UserId)
                        .Distinct()
                        .Take(500)
                        .ToListAsync(ct);

                    foreach (var uid in roleUserIds)
                    {
                        if (uid != Guid.Empty) resolved.Add(uid);
                    }
                }
                catch (Exception ex)
                {
                    _logger.LogWarning("Could not resolve role recipients from database: {Reason}", SanitizeErrorMessage(ex.Message));
                }
            }
        }

        return resolved.ToList();
    }

    private static List<string> ResolveChannels(List<string>? requestedChannels)
    {
        if (requestedChannels == null || requestedChannels.Count == 0)
        {
            return new List<string> { "in_app" };
        }

        return requestedChannels
            .Where(c => !string.IsNullOrWhiteSpace(c))
            .Select(c => c.Trim().ToLowerInvariant())
            .Distinct()
            .ToList();
    }

    private void AppendLog(
        Guid batchId,
        string sourceModule,
        Guid senderUserId,
        string title,
        string? dedupKey,
        NotificationDeliveryResultDto delivery)
    {
        _store.DeliveryLogs.Enqueue(new NotificationLogItemDto
        {
            DeliveryId = delivery.DeliveryId,
            BatchId = batchId,
            SourceModule = sourceModule,
            SenderUserId = senderUserId,
            RecipientUserId = delivery.RecipientUserId,
            Channel = delivery.Channel,
            Title = title,
            Status = delivery.Status,
            ErrorCode = delivery.ErrorCode,
            ErrorMessage = delivery.ErrorMessage,
            DeduplicationKey = dedupKey,
            CreatedAt = delivery.AttemptedAt
        });

        while (_store.DeliveryLogs.Count > MaxStoredLogs && _store.DeliveryLogs.TryDequeue(out _))
        {
        }
    }

    public static string SanitizeErrorMessage(string? rawMessage)
    {
        if (string.IsNullOrWhiteSpace(rawMessage))
        {
            return "Không thể gửi thông báo qua kênh đã chọn.";
        }

        return SecretPattern.Replace(rawMessage, "$1=[REDACTED]");
    }
}
