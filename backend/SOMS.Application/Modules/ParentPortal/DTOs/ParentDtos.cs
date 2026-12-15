namespace SOMS.Application.Modules.ParentPortal.DTOs;

public class ParentProfileDto
{
    public Guid UserId { get; set; }
    public string FullName { get; set; } = "Trần Thị Lan";
    public string ParentTitle { get; set; } = "cô Trần Thị Lan";
    public string Email { get; set; } = "phuhuynh@soms.edu.vn";
    public string? Phone { get; set; } = "0912 345 678";
    public string? AvatarUrl { get; set; } = "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200&h=200&fit=crop&crop=face";
    public string? Address { get; set; } = "Số 15, Phố Hoàng Cầu, Ô Chợ Dừa, Đống Đa, Hà Nội";
    public string SchoolName { get; set; } = "Trường THPT Chuyên “Học Lại”";
    public int LinkedChildrenCount { get; set; } = 2;
}

public class LinkedChildDto
{
    public Guid StudentId { get; set; }
    public string StudentCode { get; set; } = "HS110045";
    public string FullName { get; set; } = "Nguyễn Minh Anh";
    public string ClassName { get; set; } = "Lớp 11A1";
    public string GradeLevel { get; set; } = "Khối 11";
    public string AcademicYear { get; set; } = "2025 – 2026";
    public string HomeroomTeacher { get; set; } = "Cô Lê Thu Hà";
    public string SchoolName { get; set; } = "Trường THPT Chuyên “Học Lại”";
    public string? AvatarUrl { get; set; } = "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&h=200&fit=crop&crop=face";
    public string Relationship { get; set; } = "Mẹ";
    public bool IsPrimaryGuardian { get; set; } = true;
    public bool CanViewFinance { get; set; }
    public string DateOfBirth { get; set; } = "18/05/2008";
    public string Gender { get; set; } = "Nữ";
    public string Status { get; set; } = "Đang học";
}

public class ChildProfileDetailDto : LinkedChildDto
{
    public string? BirthPlace { get; set; } = "Quảng Nam";
    public string? NationalId { get; set; } = "001308012345";
    public string? PermanentAddress { get; set; } = "Thôn Quế Long, xã Quế Sơn, TP. Đà Nẵng";
    public string? ContactAddress { get; set; } = "Thôn Quế Long, xã Quế Sơn, TP. Đà Nẵng";
    public string? StudentEmail { get; set; } = "minhanh.hs110045@nguyentrai.edu.vn";
    public string? Ethnicity { get; set; } = "Kinh";
    public string? Religion { get; set; } = "Không";
    public string? HealthInsuranceNo { get; set; } = "HS4012345678901";
    public string? BloodType { get; set; } = "A+";
    public string? AdmissionDate { get; set; } = "05/09/2023";
    public string? ClassRoom { get; set; } = "Phòng A203 - Tầng 2 Dãy A";
    public string ProfileStatus { get; set; } = "Đã xác thực";
    public string HealthNote { get; set; } = "Chưa có thông tin đặc biệt về sức khỏe.";
    public int Age { get; set; } = 17;
    public List<ChildGuardianDto> Guardians { get; set; } = new();
    public List<ChildAcademicHistoryDto> AcademicHistory { get; set; } = new();
}

public class ChildGuardianDto
{
    public string Relationship { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string? Email { get; set; }
    public string? Occupation { get; set; }
    public bool IsPrimaryContact { get; set; }
}

public class ChildAcademicHistoryDto
{
    public string AcademicYear { get; set; } = string.Empty;
    public string ClassName { get; set; } = string.Empty;
    public string SchoolName { get; set; } = string.Empty;
    public string Status { get; set; } = "Hoàn thành";
    public double Gpa { get; set; }
    public string AcademicRank { get; set; } = string.Empty;
    public string ConductRank { get; set; } = string.Empty;
}

public class TodayPeriodDto
{
    public int PeriodNo { get; set; }
    public string PeriodLabel { get; set; } = string.Empty; // Tiết 1, Tiết 2...
    public string TimeRange { get; set; } = string.Empty;   // 07:00 – 07:45
    public string SubjectName { get; set; } = string.Empty; // Ngữ văn
    public string RoomName { get; set; } = string.Empty;    // Phòng A203
}

public class ChildTimetableItemDto
{
    public int Weekday { get; set; }
    public int PeriodNo { get; set; }
    public string PeriodName { get; set; } = string.Empty;
    public string StartTime { get; set; } = string.Empty;
    public string EndTime { get; set; } = string.Empty;
    public string SubjectName { get; set; } = string.Empty;
    public string SubjectCode { get; set; } = string.Empty;
    public string TeacherName { get; set; } = string.Empty;
    public string RoomName { get; set; } = string.Empty;
    public string Session { get; set; } = "morning";
    public bool IsSubstitute { get; set; }
    public string? SubstituteTeacherName { get; set; }
    public string? Note { get; set; }
}

public class ChildSubjectGradeDto
{
    public string SubjectName { get; set; } = string.Empty;
    public string SubjectCode { get; set; } = string.Empty;
    public string TeacherName { get; set; } = string.Empty;
    public List<double> OralScores { get; set; } = new();
    public List<double> Quiz15MinScores { get; set; } = new();
    public List<double> Test45MinScores { get; set; } = new();
    public double? RegularScore { get; set; }
    public double? MidtermScore { get; set; }
    public double? FinalScore { get; set; }
    public double AverageScore { get; set; }
    public string Evaluation { get; set; } = "Đạt";
    public string TeacherComment { get; set; } = string.Empty;
}

public class ChildGradesSummaryDto
{
    public string AcademicYear { get; set; } = "2025 – 2026";
    public string Semester { get; set; } = "Học kỳ I";
    public double OverallGpa { get; set; } = 8.6;
    public string AcademicRank { get; set; } = "Tốt";
    public string ConductRank { get; set; } = "Tốt";
    public string HonorTitle { get; set; } = "Học sinh giỏi";
    public int ClassPosition { get; set; } = 4;
    public int TotalStudents { get; set; } = 42;
    public List<ChildSubjectGradeDto> Subjects { get; set; } = new();
}

public class ChildAttendanceSummaryDto
{
    public string AcademicYear { get; set; } = "2025 – 2026";
    public string Semester { get; set; } = "Học kỳ I";
    public int TotalSessions { get; set; } = 180;
    public int PresentCount { get; set; } = 176;
    public int ExcusedAbsenceCount { get; set; } = 4;
    public int UnexcusedAbsenceCount { get; set; } = 0;
    public int LateArrivalCount { get; set; } = 1;
    public double AttendanceRate { get; set; } = 97.8;
    public List<AttendanceRecordItemDto> RecentRecords { get; set; } = new();
}

public class AttendanceRecordItemDto
{
    public string Date { get; set; } = string.Empty;
    public string Session { get; set; } = "Sáng";
    public string Status { get; set; } = "present"; // present, excused, unexcused, late
    public string StatusTextVi { get; set; } = "Có mặt";
    public string? Subject { get; set; }
    public string? Reason { get; set; }
}

public class ChildExamItemDto
{
    public Guid Id { get; set; }
    public string SubjectName { get; set; } = string.Empty;
    public string ExamName { get; set; } = string.Empty;
    public string ExamDate { get; set; } = string.Empty;
    public string StartTime { get; set; } = string.Empty;
    public int DurationMinutes { get; set; }
    public string RoomName { get; set; } = string.Empty;
    public string SeatNumber { get; set; } = string.Empty;
    public string Status { get; set; } = "upcoming"; // upcoming, completed
}

public class ChildFeeItemDto
{
    public Guid Id { get; set; }
    public string FeeName { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public decimal Amount { get; set; }
    public decimal PaidAmount { get; set; }
    public decimal RemainingAmount { get; set; }
    public string DueDate { get; set; } = string.Empty;
    public string Status { get; set; } = "unpaid"; // paid, partially_paid, unpaid, overdue
    public string StatusTextVi { get; set; } = "Chưa thanh toán";
    public string? ReceiptNumber { get; set; }
    public string? PaidDate { get; set; }
}

public class FeePaymentHistoryItemDto
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string Date { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public decimal Amount { get; set; }
    public string ReceiptNumber { get; set; } = string.Empty;
}

public class FeeReceiptItemDto
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string ReceiptNumber { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string PaidDate { get; set; } = string.Empty;
    public decimal Amount { get; set; }
    public string PayerName { get; set; } = "Trần Thị Lan";
    public string StudentName { get; set; } = "Nguyễn Minh Anh";
    public string ClassName { get; set; } = "11A1";
    public string DownloadUrl { get; set; } = string.Empty;
}

public class ChildFeeSummaryDto
{
    public decimal TotalAssigned { get; set; } = 3250000;
    public decimal TotalPaid { get; set; } = 2900000;
    public decimal OutstandingBalance { get; set; } = 350000;
    public string NearestDueDate { get; set; } = "20/11/2026";
    public List<ChildFeeItemDto> FeeItems { get; set; } = new();
    public List<FeePaymentHistoryItemDto> PaymentHistory { get; set; } = new();
    public List<FeeReceiptItemDto> Receipts { get; set; } = new();
}

public class FamilyChildFeeSummaryDto
{
    public Guid StudentId { get; set; }
    public string StudentName { get; set; } = string.Empty;
    public string StudentCode { get; set; } = string.Empty;
    public string ClassName { get; set; } = string.Empty;
    public decimal TotalAssigned { get; set; }
    public decimal TotalPaid { get; set; }
    public decimal OutstandingBalance { get; set; }
    public string NearestDueDate { get; set; } = "Không có";
    public int OverdueCount { get; set; }
}

public class FamilyFeeOverviewDto
{
    public decimal TotalAssigned { get; set; }
    public decimal TotalPaid { get; set; }
    public decimal TotalOutstanding { get; set; }
    public int TotalOverdueCount { get; set; }
    public List<FamilyChildFeeSummaryDto> Children { get; set; } = new();
}

public class ParentPaymentTransactionDto
{
    public Guid Id { get; set; }
    public string TransactionCode { get; set; } = string.Empty;
    public long OrderCode { get; set; }
    public decimal Amount { get; set; }
    public string PaymentMethod { get; set; } = "vietqr";
    public string PaymentMethodTextVi { get; set; } = "Chuyển khoản VietQR";
    public string Status { get; set; } = "pending";
    public string StatusTextVi { get; set; } = "Chờ thanh toán";
    public string TransferContent { get; set; } = string.Empty;
    public string? ProviderTransactionId { get; set; }
    public string CreatedAtFormatted { get; set; } = string.Empty;
    public string? PaidAtFormatted { get; set; }
}

public class ParentFeeNotificationDto
{
    public string Id { get; set; } = string.Empty;
    public string Type { get; set; } = "info"; // overdue, due_soon, exemption_approved, exemption_rejected, pending_txn
    public string Title { get; set; } = string.Empty;
    public string Message { get; set; } = string.Empty;
    public string CreatedAtFormatted { get; set; } = string.Empty;
}

public class ParentProcedureTimelineStepDto
{
    public string Label { get; set; } = string.Empty;
    public string State { get; set; } = "pending"; // completed, active, rejected, pending
    public string? Timestamp { get; set; }
}

public class ParentUnifiedProcedureDto
{
    public string Id { get; set; } = string.Empty;
    public string ProcedureKey { get; set; } = string.Empty;
    public string Category { get; set; } = "leave"; // leave, early_leave, postponement, dispute, document, exemption
    public string CategoryLabel { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public Guid StudentId { get; set; }
    public string StudentName { get; set; } = string.Empty;
    public string ClassName { get; set; } = string.Empty;
    public string Status { get; set; } = "pending"; // pending, approved, rejected, completed
    public string StatusTextVi { get; set; } = string.Empty;
    public bool RequiresParentConfirm { get; set; }
    public bool IsConfirmedByParent { get; set; }
    public string? ConfirmedAt { get; set; }
    public string? ConfirmedBy { get; set; }
    public string? AttachmentUrl { get; set; }
    public string? ResponseNote { get; set; }
    public string CreatedAtFormatted { get; set; } = string.Empty;
    public DateTime SortDate { get; set; }
    public List<ParentProcedureTimelineStepDto> TimelineSteps { get; set; } = new();
}

public class CreateParentProcedureInput
{
    public string Category { get; set; } = "leave"; // leave, early_leave, document
    public string Title { get; set; } = string.Empty;
    public string? StartDate { get; set; }
    public string? EndDate { get; set; }
    public string? PeriodRange { get; set; }
    public string Reason { get; set; } = string.Empty;
    public string? DocumentType { get; set; }
    public string? AttachmentUrl { get; set; }
}

public class AnnouncementAttachmentDto
{
    public string Name { get; set; } = string.Empty;
    public string Size { get; set; } = string.Empty;
    public string Type { get; set; } = "pdf";
    public string Url { get; set; } = string.Empty;
}

public class AnnouncementScheduleItemDto
{
    public string Subject { get; set; } = string.Empty;
    public string Time { get; set; } = string.Empty;
    public string Room { get; set; } = string.Empty;
}

public class ParentAnnouncementDto
{
    public Guid Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Sender { get; set; } = "Ban Giám hiệu Nhà trường";
    public string PublishedAt { get; set; } = string.Empty;
    public string Summary { get; set; } = string.Empty;
    public string Content { get; set; } = string.Empty;
    public bool IsImportant { get; set; }
    public bool IsRead { get; set; }
    public bool IsNew { get; set; } = true;
    public bool IsStarred { get; set; }
    public bool IsAcknowledged { get; set; }
    public string? AcknowledgedAt { get; set; }
    public int ViewsCount { get; set; } = 100;
    public string IconType { get; set; } = "megaphone"; // megaphone, calendar, coins, people, book, leaf
    public string Category { get; set; } = "chung";
    public string CategoryBadge { get; set; } = "Thông báo";
    public string CategoryGroup { get; set; } = "general"; // all, general, schedule, academic, fee, activity
    public string? AttachmentName { get; set; }
    public string? AttachmentUrl { get; set; }
    public List<AnnouncementAttachmentDto> Attachments { get; set; } = new();
    public List<AnnouncementScheduleItemDto> ScheduleItems { get; set; } = new();
}

public class CreateParentAnnouncementInput
{
    public string Title { get; set; } = string.Empty;
    public string Sender { get; set; } = "Ban Giám hiệu Nhà trường";
    public string Summary { get; set; } = string.Empty;
    public string Content { get; set; } = string.Empty;
    public string CategoryGroup { get; set; } = "general";
    public bool IsImportant { get; set; }
    public Guid? StudentId { get; set; }
    public string AcademicYear { get; set; } = "2025 – 2026";
    public List<AnnouncementAttachmentDto>? Attachments { get; set; }
}

public class AnnouncementParentAckDto
{
    public string ParentName { get; set; } = string.Empty;
    public bool IsRead { get; set; }
    public string? ReadAt { get; set; }
    public bool IsAcknowledged { get; set; }
    public string? AcknowledgedAt { get; set; }
}

public class AnnouncementReadStatsDto
{
    public Guid AnnouncementId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Sender { get; set; } = string.Empty;
    public string PublishedAt { get; set; } = string.Empty;
    public bool IsImportant { get; set; }
    public int TotalTargets { get; set; }
    public int ReadCount { get; set; }
    public int AcknowledgedCount { get; set; }
    public int ReadRatePercent { get; set; }
    public int AckRatePercent { get; set; }
    public List<AnnouncementParentAckDto> ParentStates { get; set; } = new();
}

public class ParentNotificationPreferencesDto
{
    public bool ReceiveFeeAlerts { get; set; } = true;
    public bool ReceiveProcedureAlerts { get; set; } = true;
    public bool ReceiveAcademicAlerts { get; set; } = true;
    public bool ReceiveActivityAlerts { get; set; } = true;
    public bool EnableWebRealtime { get; set; } = true;
    public bool EnableEmailDigest { get; set; } = true;
    public bool EnableZaloSmsUrgent { get; set; } = false;
}

public class ImportantEventDto
{
    public Guid Id { get; set; }
    public string DateFormatted { get; set; } = string.Empty; // 15/11/2026
    public string Title { get; set; } = string.Empty;         // Họp phụ huynh học kỳ I
    public bool IsPrimary { get; set; }                       // True for current/first event
}

public class SchoolContactDto
{
    public string SchoolName { get; set; } = "Trường THPT Chuyên “Học Lại”";
    public string PhoneNumber { get; set; } = "0255 3 123 456";
    public string WorkingHours { get; set; } = "Thứ 2 – Thứ 6 (7:00 – 17:00)";
    public string Email { get; set; } = "vanphong@nguyentrai.edu.vn";
    public string Address { get; set; } = "Số 50, Phố Nam Cao, Giảng Võ, Ba Đình, Hà Nội";
}

public class ParentDashboardSummaryDto
{
    public ParentProfileDto Parent { get; set; } = new();
    public LinkedChildDto SelectedChild { get; set; } = new();
    public List<LinkedChildDto> Children { get; set; } = new();
    public string AcademicPerformance { get; set; } = "Khá";
    public string AttendanceRate { get; set; } = "97,8%";
    public string OutstandingFeeFormatted { get; set; } = "350.000đ";
    public decimal OutstandingFeeAmount { get; set; } = 350000;
    public string UpcomingExamsText { get; set; } = "2 bài sắp tới";
    public string TodayDateText { get; set; } = "Thứ Hai, 09/11/2026";
    public List<TodayPeriodDto> TodayTimetable { get; set; } = new();
    public List<ParentAnnouncementDto> RecentAnnouncements { get; set; } = new();
    public List<ImportantEventDto> ImportantEvents { get; set; } = new();
    public SchoolContactDto SchoolContact { get; set; } = new();
}

public class ParentLeaveRequestDto
{
    public Guid Id { get; set; }
    public Guid StudentId { get; set; }
    public string StudentName { get; set; } = string.Empty;
    public string ClassName { get; set; } = string.Empty;
    public string StartDate { get; set; } = string.Empty;
    public string EndDate { get; set; } = string.Empty;
    public int TotalDays { get; set; } = 1;
    public string Reason { get; set; } = string.Empty;
    public string? AttachmentUrl { get; set; }
    public string Status { get; set; } = "pending"; // pending, approved, rejected
    public string StatusTextVi { get; set; } = "Chờ duyệt";
    public string CreatedAt { get; set; } = string.Empty;
    public string? DecidedAt { get; set; }
    public string? DecidedBy { get; set; }
    public string? ResponseNote { get; set; }
    public bool? IsConfirmedByParent { get; set; } = false;
    public string? ConfirmedAt { get; set; }
}

public class CreateParentLeaveRequestDto
{
    public Guid StudentId { get; set; }
    public string StartDate { get; set; } = string.Empty;
    public string EndDate { get; set; } = string.Empty;
    public string Reason { get; set; } = string.Empty;
    public string? AttachmentUrl { get; set; }
}

public class TeacherConversationItemDto
{
    public Guid TeacherId { get; set; } = Guid.NewGuid();
    public string TeacherName { get; set; } = string.Empty;
    public string Subject { get; set; } = string.Empty;
    public string Role { get; set; } = string.Empty;
    public string AvatarUrl { get; set; } = string.Empty;
    public string LastMessage { get; set; } = string.Empty;
    public string LastMessageTime { get; set; } = string.Empty;
    public int UnreadCount { get; set; }
    public bool IsOnline { get; set; } = true;
    public string PhoneNumber { get; set; } = "0912 345 678";
    public string Email { get; set; } = "gv.lethuha@nguyentrai.edu.vn";
    public string OfficeRoom { get; set; } = "Phòng Tổ chuyên môn A201";
}

public class ParentTeacherMessageDto
{
    public Guid Id { get; set; }
    public Guid StudentId { get; set; }
    public string TeacherId { get; set; } = "t1";
    public string TeacherName { get; set; } = "Cô Lê Thu Hà";
    public string TeacherRole { get; set; } = "Giáo viên chủ nhiệm";
    public string SenderRole { get; set; } = "parent"; // parent, teacher
    public string Message { get; set; } = string.Empty;
    public string Timestamp { get; set; } = string.Empty;
    public bool IsRead { get; set; } = true;
    public string? AttachmentName { get; set; }
    public string? AttachmentSize { get; set; }
    public string? AttachmentUrl { get; set; }
}

public class SendTeacherMessageDto
{
    public Guid StudentId { get; set; }
    public string TeacherId { get; set; } = "t1";
    public string? TeacherName { get; set; }
    public string? TeacherRole { get; set; }
    public string Message { get; set; } = string.Empty;
    public string? AttachmentName { get; set; }
    public string? AttachmentSize { get; set; }
    public string? AttachmentUrl { get; set; }
}

public class TeacherAppointmentDto
{
    public Guid Id { get; set; }
    public Guid StudentId { get; set; }
    public string TeacherId { get; set; } = string.Empty;
    public string TeacherName { get; set; } = string.Empty;
    public string TeacherRole { get; set; } = string.Empty;
    public string AppointmentDate { get; set; } = string.Empty;
    public string TimeSlot { get; set; } = string.Empty;
    public string Format { get; set; } = string.Empty;
    public string Content { get; set; } = string.Empty;
    public string Status { get; set; } = "pending"; // pending, confirmed, cancelled
    public string StatusTextVi { get; set; } = "Chờ giáo viên xác nhận";
    public string CreatedAtFormatted { get; set; } = string.Empty;
}

public class CreateTeacherAppointmentInput
{
    public Guid StudentId { get; set; }
    public string TeacherId { get; set; } = "t1";
    public string? TeacherName { get; set; }
    public string? TeacherRole { get; set; }
    public string AppointmentDate { get; set; } = string.Empty;
    public string TimeSlot { get; set; } = string.Empty;
    public string Format { get; set; } = string.Empty;
    public string Content { get; set; } = string.Empty;
}

public class TeacherConversationDto
{
    public string TeacherId { get; set; } = string.Empty;
    public Guid StudentId { get; set; }
    public string TeacherName { get; set; } = string.Empty;
    public string Subject { get; set; } = string.Empty;
    public string Role { get; set; } = string.Empty;
    public string AvatarUrl { get; set; } = string.Empty;
    public string LastMessage { get; set; } = string.Empty;
    public string LastMessageTime { get; set; } = string.Empty;
    public int UnreadCount { get; set; }
    public bool IsOnline { get; set; } = true;
    public string PhoneNumber { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string OfficeRoom { get; set; } = string.Empty;
}

public class SupportProgressStepDto
{
    public string StepName { get; set; } = string.Empty;
    public string? Timestamp { get; set; }
    public string State { get; set; } = "pending"; // completed, active, pending
}

public class SupportReplyDto
{
    public Guid Id { get; set; }
    public Guid RequestId { get; set; }
    public string SenderRole { get; set; } = "parent"; // parent | school
    public string SenderName { get; set; } = string.Empty;
    public string Content { get; set; } = string.Empty;
    public string? AttachmentName { get; set; }
    public string? AttachmentUrl { get; set; }
    public string? AttachmentSize { get; set; }
    public string CreatedAt { get; set; } = string.Empty;
}

public class CreateSupportReplyDto
{
    public string Content { get; set; } = string.Empty;
    public string? SenderRole { get; set; }
    public string? SenderName { get; set; }
    public string? AttachmentName { get; set; }
    public string? AttachmentUrl { get; set; }
    public string? AttachmentSize { get; set; }
}

public class RateSupportRequestDto
{
    public int Rating { get; set; }
    public string? Comment { get; set; }
}

public class SupportFaqDto
{
    public Guid Id { get; set; }
    public string Category { get; set; } = "general";
    public string Question { get; set; } = string.Empty;
    public string Answer { get; set; } = string.Empty;
    public int SortOrder { get; set; }
}

public class ParentSupportRequestDto
{
    public Guid Id { get; set; }
    public Guid? StudentId { get; set; }
    public string? StudentName { get; set; }
    public string RequestCode { get; set; } = string.Empty;
    public string RequestType { get; set; } = string.Empty; // info, academic, fee, issue, suggestion
    public string RequestTypeTextVi { get; set; } = string.Empty;
    public string Subject { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Status { get; set; } = "processing"; // processing, responded, closed
    public string StatusTextVi { get; set; } = "Đang xử lý";
    public string CreatedAt { get; set; } = string.Empty;
    public string? ResponseNote { get; set; }
    public string? AttachmentName { get; set; }
    public string? AttachmentUrl { get; set; }
    public string? AttachmentSize { get; set; }
    public int? Rating { get; set; }
    public string? RatingComment { get; set; }
    public List<SupportProgressStepDto> ProgressSteps { get; set; } = new();
    public List<SupportReplyDto> Replies { get; set; } = new();
}

public class CreateParentSupportRequestDto
{
    public Guid? StudentId { get; set; }
    public string? StudentName { get; set; }
    public string RequestType { get; set; } = "info";
    public string Subject { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string? AttachmentName { get; set; }
    public string? AttachmentUrl { get; set; }
    public string? AttachmentSize { get; set; }
}
