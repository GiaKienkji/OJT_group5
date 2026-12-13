namespace SOMS.Application.Modules.Notifications.DTOs;

public sealed class DispatchNotificationRequest
{
    public string SourceModule { get; set; } = "general";
    public string? Title { get; set; }
    public string? Content { get; set; }
    public string? TemplateCode { get; set; }
    public Dictionary<string, string>? TemplateVariables { get; set; }
    public List<Guid>? RecipientUserIds { get; set; }
    public List<string>? RecipientRoles { get; set; }
    public List<string>? Channels { get; set; }
    public string? DeduplicationKey { get; set; }
    public int? DeduplicationWindowMinutes { get; set; }
    public string Priority { get; set; } = "normal";
}

public sealed class NotificationDeliveryResultDto
{
    public Guid DeliveryId { get; set; }
    public Guid RecipientUserId { get; set; }
    public string Channel { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty; // sent | failed | skipped_duplicate
    public string? ErrorCode { get; set; }
    public string? ErrorMessage { get; set; }
    public DateTimeOffset AttemptedAt { get; set; }
}

public sealed class DispatchNotificationResponse
{
    public Guid BatchId { get; set; }
    public string SourceModule { get; set; } = string.Empty;
    public string ResolvedTitle { get; set; } = string.Empty;
    public string ResolvedContent { get; set; } = string.Empty;
    public string? TemplateCode { get; set; }
    public string? DeduplicationKey { get; set; }
    public int TotalRecipients { get; set; }
    public int SentCount { get; set; }
    public int FailedCount { get; set; }
    public int SkippedDuplicateCount { get; set; }
    public List<NotificationDeliveryResultDto> Deliveries { get; set; } = new();
    public DateTimeOffset CreatedAt { get; set; }
}

public sealed class NotificationTemplateDto
{
    public string Code { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string SubjectTemplate { get; set; } = string.Empty;
    public string BodyTemplate { get; set; } = string.Empty;
    public List<string> SupportedChannels { get; set; } = new();
    public List<string> RequiredVariables { get; set; } = new();
}

/// <summary>
/// Public-safe channel configuration view. Never exposes API keys, SMTP passwords, or secret tokens.
/// </summary>
public sealed class NotificationChannelConfigDto
{
    public string Channel { get; set; } = string.Empty;
    public string DisplayName { get; set; } = string.Empty;
    public bool Enabled { get; set; }
    public string Provider { get; set; } = string.Empty;
    public bool HasCredentialsConfigured { get; set; }
}

public sealed class NotificationLogItemDto
{
    public Guid DeliveryId { get; set; }
    public Guid BatchId { get; set; }
    public string SourceModule { get; set; } = string.Empty;
    public Guid SenderUserId { get; set; }
    public Guid RecipientUserId { get; set; }
    public string Channel { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public string? ErrorCode { get; set; }
    public string? ErrorMessage { get; set; }
    public string? DeduplicationKey { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
}
