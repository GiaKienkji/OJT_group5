using SOMS.Application.Modules.Notifications.DTOs;

namespace SOMS.Application.Modules.Notifications.Interfaces;

public interface ISharedNotificationService
{
    // Stores inbox entries in the caller's database transaction. The event ID identifies a retry.
    Task PublishInAppAsync(Guid eventId, Guid[] recipientIds, string kind, string title,
        string message, string payloadJson, CancellationToken ct = default);

    Task<DispatchNotificationResponse> DispatchAsync(
        Guid senderUserId,
        string senderRole,
        DispatchNotificationRequest request,
        CancellationToken ct = default);

    IReadOnlyList<NotificationTemplateDto> GetTemplates();

    IReadOnlyList<NotificationChannelConfigDto> GetChannelConfigs();

    IReadOnlyList<NotificationLogItemDto> GetLogs(
        Guid? senderUserId = null,
        string? sourceModule = null,
        string? status = null,
        int limit = 50);
}
