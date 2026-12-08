using SOMS.Application.Modules.StudentPortal.DTOs;

namespace SOMS.Application.Modules.StudentPortal.Interfaces;

public interface IStudentPortalService
{
    Task<StudentProfileDto?> GetProfileAsync(Guid userId, CancellationToken ct = default);
    Task<StudentDashboardDto> GetDashboardAsync(Guid userId, CancellationToken ct = default);
    Task<StudentClassDto?> GetClassInfoAsync(Guid userId, CancellationToken ct = default);
    Task<List<TimetableItemDto>> GetTimetableAsync(Guid userId, int? weekday = null, string? session = null, int? weekNo = null, string? semester = null, CancellationToken ct = default);
    Task<List<TimetableChangeNotificationDto>> GetTimetableChangesAsync(Guid userId, CancellationToken ct = default);
    Task<AttendanceSummaryDto> GetAttendanceAsync(Guid userId, string? semester = null, string? month = null, string? academicYear = null, CancellationToken ct = default);
    Task<StudentAcademicSummaryDto> GetGradesAsync(Guid userId, string? semester = null, string? academicYear = null, CancellationToken ct = default);
    Task<List<ExamItemDto>> GetExamsAsync(Guid userId, CancellationToken ct = default);
    Task<ExamScheduleSummaryDto> GetExamScheduleSummaryAsync(Guid userId, string? semester = null, string? academicYear = null, string? examPeriod = null, CancellationToken ct = default);
    Task<ExamRegulationsDto> GetExamRegulationsAsync(CancellationToken ct = default);
    Task<List<AnnouncementItemDto>> GetAnnouncementsAsync(Guid userId, CancellationToken ct = default);
    Task<bool> MarkAnnouncementAsReadAsync(Guid userId, Guid announcementId, CancellationToken ct = default);
    Task<bool> AcknowledgeAnnouncementAsync(Guid userId, Guid announcementId, CancellationToken ct = default);
    Task<bool> RsvpAnnouncementAsync(Guid userId, Guid announcementId, AnnouncementRsvpInput input, CancellationToken ct = default);
    Task<StudentNotificationPreferencesDto> GetNotificationPreferencesAsync(Guid userId, CancellationToken ct = default);
    Task<bool> UpdateNotificationPreferencesAsync(Guid userId, UpdateNotificationPreferencesInput input, CancellationToken ct = default);
    Task<List<AnnouncementInquiryDto>> GetAnnouncementInquiriesAsync(string announcementId, CancellationToken ct = default);
    Task<AnnouncementInquiryDto> CreateAnnouncementInquiryAsync(Guid userId, string announcementId, CreateAnnouncementInquiryInput input, CancellationToken ct = default);
    Task<StudentFeeSummaryDto> GetFeesAsync(Guid userId, CancellationToken ct = default);
    Task<StudentFeeSummaryDto> GetFeesAsync(Guid userId, string? academicYear, string? semester, CancellationToken ct = default);
    Task<ElectronicReceiptDto?> GetReceiptDetailAsync(Guid userId, string receiptCode, CancellationToken ct = default);
    Task<string> GenerateReceiptPrintHtmlAsync(Guid userId, string receiptCode, CancellationToken ct = default);
    Task<CreatePaymentResponseDto> CreatePaymentAsync(Guid userId, CreatePaymentRequestDto request, CancellationToken ct = default);
    Task<PaymentStatusResponseDto?> GetPaymentStatusAsync(Guid userId, Guid transactionId, CancellationToken ct = default);
    Task<bool> ProcessPaymentWebhookAsync(PaymentWebhookDto webhook, CancellationToken ct = default);
    Task<List<StudentFeeExemptionRequestDto>> GetFeeExemptionsAsync(Guid userId, CancellationToken ct = default);
    Task<StudentFeeExemptionRequestDto> CreateFeeExemptionAsync(Guid userId, CreateFeeExemptionRequestInput input, CancellationToken ct = default);
    Task<bool> ReviewFeeExemptionAsync(Guid requestId, ReviewFeeExemptionRequestInput input, CancellationToken ct = default);
    Task<List<SupportRequestDto>> GetSupportRequestsAsync(Guid userId, CancellationToken ct = default);
    Task<SupportRequestDto?> GetSupportRequestDetailAsync(Guid userId, Guid requestId, CancellationToken ct = default);
    Task<SupportRequestDto> CreateSupportRequestAsync(Guid userId, CreateSupportRequestDto request, CancellationToken ct = default);
    Task<SupportRequestMessageDto> AddSupportRequestMessageAsync(Guid userId, Guid requestId, AddSupportRequestMessageInput input, CancellationToken ct = default);
    Task<SupportRequestDto> CloseSupportRequestAsync(Guid userId, Guid requestId, CloseSupportRequestInput input, CancellationToken ct = default);
    Task<SupportRequestDto> ReopenSupportRequestAsync(Guid userId, Guid requestId, ReopenSupportRequestInput input, CancellationToken ct = default);
    Task<List<StudentAdministrativeServiceDto>> GetAdministrativeServicesAsync(CancellationToken ct = default);
    Task<List<StudentDocumentRequestDto>> GetDocumentRequestsAsync(Guid userId, CancellationToken ct = default);
    Task<StudentDocumentRequestDto> CreateDocumentRequestAsync(Guid userId, CreateStudentDocumentRequestInput input, CancellationToken ct = default);
    Task<List<AdministrativeFormTemplateDto>> GetFormTemplatesAsync(CancellationToken ct = default);
    Task<ProfileUpdateRequestDto> SubmitProfileUpdateRequestAsync(Guid userId, CreateProfileUpdateRequestInput input, CancellationToken ct = default);
    Task<bool> UpdateContactAsync(Guid userId, UpdateStudentContactDto input, CancellationToken ct = default);
    Task<string> UpdateAvatarAsync(Guid userId, string avatarUrl, CancellationToken ct = default);
    Task<bool> ChangePasswordAsync(Guid userId, ChangePasswordRequest input, CancellationToken ct = default);
    Task<bool> VerifyProfilePasswordAsync(Guid userId, string password, CancellationToken ct = default);
    Task<List<StudentLeaveRequestDto>> GetLeaveRequestsAsync(Guid userId, CancellationToken ct = default);
    Task<StudentLeaveRequestDto> CreateLeaveRequestAsync(Guid userId, CreateStudentLeaveRequestInput request, CancellationToken ct = default);
    Task<TimetableHomeworkDto> SubmitHomeworkAsync(Guid userId, SubmitHomeworkInput input, CancellationToken ct = default);
    Task<TimetableHomeworkDto> UnsubmitHomeworkAsync(Guid userId, string homeworkId, CancellationToken ct = default);
    Task<List<StudentAttendanceDisputeDto>> GetAttendanceDisputesAsync(Guid userId, CancellationToken ct = default);
    Task<StudentAttendanceDisputeDto> CreateAttendanceDisputeAsync(Guid userId, CreateAttendanceDisputeInput input, CancellationToken ct = default);
    Task<StudentLeaveRequestDto> UpdateLeaveRequestStatusAsync(Guid userId, string requestId, bool approve, string? note = null, CancellationToken ct = default);
    Task<StudentAttendanceDisputeDto> ResolveAttendanceDisputeAsync(Guid userId, string disputeId, bool approve, string? resolutionNote = null, CancellationToken ct = default);
    Task<List<StudentGradeDisputeDto>> GetGradeDisputesAsync(Guid userId, CancellationToken ct = default);
    Task<StudentGradeDisputeDto> CreateGradeDisputeAsync(Guid userId, CreateGradeDisputeInput input, CancellationToken ct = default);
    Task<bool> CancelGradeDisputeAsync(Guid userId, Guid disputeId, CancellationToken ct = default);
    Task<SimulateGradesResultDto> SimulateGradesAsync(Guid userId, SimulateGradesInput input, CancellationToken ct = default);
    Task<List<AcademicAlertDto>> GetAcademicAlertsAsync(Guid userId, string? semester = null, string? academicYear = null, CancellationToken ct = default);
    Task<List<GradeUpdateLogDto>> GetGradeUpdateHistoryAsync(Guid userId, CancellationToken ct = default);
    Task<List<StudentExamPostponementDto>> GetExamPostponementsAsync(Guid userId, CancellationToken ct = default);
    Task<StudentExamPostponementDto> CreateExamPostponementAsync(Guid userId, CreateExamPostponementInput input, CancellationToken ct = default);
    Task<bool> CancelExamPostponementAsync(Guid userId, Guid postponementId, CancellationToken ct = default);
    Task<List<SubjectExamStudyPlanDto>> GetExamStudyPlansAsync(Guid userId, string? semester = null, string? academicYear = null, CancellationToken ct = default);
    Task<bool> ToggleStudyTopicAsync(Guid userId, string topicId, bool isCompleted, CancellationToken ct = default);

    // Phase 3: AI Assistant & Knowledge Base
    Task<AiAssistantResponseDto> AskAiAssistantAsync(Guid userId, AiAssistantMessageInput input, CancellationToken ct = default);
    Task<List<AiConversationSummaryDto>> GetAiConversationsAsync(Guid userId, CancellationToken ct = default);
    Task<AiConversationDetailDto?> GetAiConversationDetailAsync(Guid userId, Guid conversationId, CancellationToken ct = default);
    Task<bool> DeleteAiConversationAsync(Guid userId, Guid conversationId, CancellationToken ct = default);
    Task<bool> ClearAiConversationsAsync(Guid userId, CancellationToken ct = default);
    Task<List<KnowledgeBaseArticleDto>> GetKnowledgeArticlesAsync(string? category = null, string? query = null, CancellationToken ct = default);
    Task<KnowledgeBaseArticleDto?> GetKnowledgeArticleDetailAsync(string idOrSlug, CancellationToken ct = default);
    Task<KnowledgeBaseArticleDto?> RateKnowledgeArticleAsync(string articleId, RateKnowledgeArticleInput input, CancellationToken ct = default);
}
