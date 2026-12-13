using SOMS.Application.Modules.Notifications.DTOs;

namespace SOMS.Application.Modules.Notifications.Interfaces;

public interface ISharedNotificationService
{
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
