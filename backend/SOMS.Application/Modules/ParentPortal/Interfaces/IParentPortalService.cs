using SOMS.Application.Modules.ParentPortal.DTOs;

namespace SOMS.Application.Modules.ParentPortal.Interfaces;

public interface IParentPortalService
{
    Task<ParentProfileDto?> GetProfileAsync(Guid userId, CancellationToken ct = default);
    Task<ParentDashboardSummaryDto> GetDashboardSummaryAsync(Guid userId, Guid? studentId = null, CancellationToken ct = default);
    Task<List<LinkedChildDto>> GetLinkedChildrenAsync(Guid userId, CancellationToken ct = default);
    Task<ChildProfileDetailDto?> GetChildDetailAsync(Guid userId, Guid studentId, CancellationToken ct = default);
    Task<List<ChildTimetableItemDto>> GetChildTimetableAsync(Guid userId, Guid studentId, int? weekday = null, CancellationToken ct = default);
    Task<ChildGradesSummaryDto> GetChildGradesAsync(Guid userId, Guid studentId, string? semester = null, string? academicYear = null, CancellationToken ct = default);
    Task<ChildAttendanceSummaryDto> GetChildAttendanceAsync(Guid userId, Guid studentId, string? semester = null, CancellationToken ct = default);
    Task<List<ChildExamItemDto>> GetChildExamsAsync(Guid userId, Guid studentId, CancellationToken ct = default);
    Task<ChildFeeSummaryDto> GetChildFeesAsync(Guid userId, Guid studentId, string? academicYear = null, string? semester = null, CancellationToken ct = default);
    Task<string> GenerateChildReceiptPrintHtmlAsync(Guid userId, Guid studentId, string receiptCode, CancellationToken ct = default);
    Task<FamilyFeeOverviewDto> GetFamilyFeeOverviewAsync(Guid userId, string? academicYear = null, string? semester = null, CancellationToken ct = default);
    Task<List<ParentPaymentTransactionDto>> GetChildPaymentTransactionsAsync(Guid userId, Guid studentId, CancellationToken ct = default);
    Task<List<ParentFeeNotificationDto>> GetChildFeeNotificationsAsync(Guid userId, Guid studentId, CancellationToken ct = default);
    Task<(byte[] Content, string FileName)> ExportChildFeesCsvAsync(Guid userId, Guid studentId, string? academicYear = null, string? semester = null, CancellationToken ct = default);
    Task<List<ParentAnnouncementDto>> GetAnnouncementsAsync(Guid userId, Guid? studentId = null, string? academicYear = null, string? search = null, CancellationToken ct = default);
    Task<ParentAnnouncementDto?> ToggleAnnouncementReadAsync(Guid userId, Guid announcementId, bool? isRead = null, CancellationToken ct = default);
    Task<ParentAnnouncementDto?> ToggleAnnouncementStarAsync(Guid userId, Guid announcementId, bool? isStarred = null, CancellationToken ct = default);
    Task<ParentAnnouncementDto?> AcknowledgeAnnouncementAsync(Guid userId, Guid announcementId, CancellationToken ct = default);
    Task<int> MarkAllAnnouncementsReadAsync(Guid userId, CancellationToken ct = default);
    Task<ParentAnnouncementDto> CreateAnnouncementAsync(CreateParentAnnouncementInput input, CancellationToken ct = default);
    Task<bool> DeleteAnnouncementAsync(Guid announcementId, CancellationToken ct = default);
    Task<List<AnnouncementReadStatsDto>> GetAnnouncementStatsAsync(CancellationToken ct = default);
    Task<ParentNotificationPreferencesDto> GetNotificationPreferencesAsync(Guid userId, CancellationToken ct = default);
    Task<ParentNotificationPreferencesDto> UpdateNotificationPreferencesAsync(Guid userId, ParentNotificationPreferencesDto prefs, CancellationToken ct = default);
    Task<List<ParentLeaveRequestDto>> GetLeaveRequestsAsync(Guid userId, Guid? studentId = null, CancellationToken ct = default);
    Task<ParentLeaveRequestDto> CreateLeaveRequestAsync(Guid userId, CreateParentLeaveRequestDto request, CancellationToken ct = default);
    Task<ParentLeaveRequestDto> ConfirmLeaveRequestByParentAsync(Guid userId, string requestId, CancellationToken ct = default);
    Task<(bool Success, string? Error, ParentLeaveRequestDto? Request)> CancelLeaveRequestAsync(Guid userId, string requestId, CancellationToken ct = default);
    Task<List<ParentUnifiedProcedureDto>> GetChildProceduresAsync(Guid userId, Guid studentId, CancellationToken ct = default);
    Task<ParentUnifiedProcedureDto> CreateChildProcedureAsync(Guid userId, Guid studentId, CreateParentProcedureInput input, CancellationToken ct = default);
    Task<ParentUnifiedProcedureDto> ConfirmChildProcedureAsync(Guid userId, Guid studentId, string procedureKey, CancellationToken ct = default);
    Task<string> GenerateProcedureConfirmationPrintHtmlAsync(Guid userId, Guid studentId, string procedureKey, CancellationToken ct = default);
    Task<List<TeacherConversationDto>> GetTeacherConversationsAsync(Guid userId, Guid? studentId = null, CancellationToken ct = default);
    Task<List<ParentTeacherMessageDto>> GetTeacherMessagesAsync(Guid userId, Guid? studentId = null, string? teacherId = null, CancellationToken ct = default);
    Task<ParentTeacherMessageDto> SendTeacherMessageAsync(Guid userId, SendTeacherMessageDto request, CancellationToken ct = default);
    Task<ParentTeacherMessageDto> ReceiveTeacherReplyAsync(Guid userId, SendTeacherMessageDto request, CancellationToken ct = default);
    Task<int> MarkTeacherMessagesReadAsync(Guid userId, Guid studentId, string teacherId, CancellationToken ct = default);
    Task<List<TeacherAppointmentDto>> GetTeacherAppointmentsAsync(Guid userId, Guid? studentId = null, CancellationToken ct = default);
    Task<TeacherAppointmentDto> CreateTeacherAppointmentAsync(Guid userId, CreateTeacherAppointmentInput input, CancellationToken ct = default);
    Task<bool> ConfirmTeacherAppointmentAsync(Guid userId, Guid appointmentId, CancellationToken ct = default);
    Task<bool> CancelTeacherAppointmentAsync(Guid userId, Guid appointmentId, CancellationToken ct = default);
    Task<List<ParentSupportRequestDto>> GetSupportRequestsAsync(Guid userId, Guid? studentId = null, string? search = null, string? requestType = null, CancellationToken ct = default);
    Task<List<SupportFaqDto>> GetSupportFaqsAsync(CancellationToken ct = default);
    Task<ParentSupportRequestDto> CreateSupportRequestAsync(Guid userId, CreateParentSupportRequestDto request, CancellationToken ct = default);
    Task<ParentSupportRequestDto?> AddSupportReplyAsync(Guid userId, Guid requestId, CreateSupportReplyDto input, CancellationToken ct = default);
    Task<ParentSupportRequestDto?> CloseSupportRequestAsync(Guid userId, Guid requestId, CancellationToken ct = default);
    Task<ParentSupportRequestDto?> ReopenSupportRequestAsync(Guid userId, Guid requestId, CancellationToken ct = default);
    Task<ParentSupportRequestDto?> RateSupportRequestAsync(Guid userId, Guid requestId, RateSupportRequestDto input, CancellationToken ct = default);
}
