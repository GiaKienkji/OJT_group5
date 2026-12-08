namespace SOMS.Application.Modules.StudentPortal.DTOs;

public class StudentProfileDto
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public string StudentCode { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public DateTime? DateOfBirth { get; set; }
    public string Gender { get; set; } = "Nữ";
    public string Status { get; set; } = "Đang học";
    public string ClassName { get; set; } = string.Empty;
    public string GradeLevel { get; set; } = string.Empty;
    public string AcademicYear { get; set; } = string.Empty;
    public string HomeroomTeacher { get; set; } = string.Empty;
    public string? Email { get; set; }
    public string? Phone { get; set; }
    public string? Address { get; set; }
    public string SchoolName { get; set; } = string.Empty;
    public string? AvatarUrl { get; set; }

    // Detailed identity & personal
    public string BirthPlace { get; set; } = "Hà Nội";
    public string NationalId { get; set; } = "001308012345";
    public string NationalIdIssueDate { get; set; } = "10/05/2023";
    public string NationalIdIssuePlace { get; set; } = "Cục Cảnh sát QLHC về TTXH";
    public string MinistryId { get; set; } = "012008014589";
    public string PermanentAddress { get; set; } = "Số 36, ngõ 105 đường Nguyễn Trãi, P. Thanh Xuân, TP. Hà Nội";
    public string ContactAddress { get; set; } = "Số 36, ngõ 105 đường Nguyễn Trãi, P. Thanh Xuân, TP. Hà Nội";
    public string StudentEmail { get; set; } = "minhanh.hs230145@nguyentrai.edu.vn";
    public string Ethnicity { get; set; } = "Kinh";
    public string Religion { get; set; } = "Không";
    public string Nationality { get; set; } = "Việt Nam";
    public string UnionMember { get; set; } = "Đoàn viên TNCS Hồ Chí Minh (Ngày vào Đoàn: 26/03/2024)";
    public string BloodType { get; set; } = "O+";
    public string HealthInsuranceNo { get; set; } = "HS4010234567890";
    public string HealthStatus { get; set; } = "Tốt, thị lực 10/10, không có bệnh lý nền";
    public string PolicyCategory { get; set; } = "Học sinh phổ thông (Không thuộc diện ưu tiên)";
    public string ScholarshipStatus { get; set; } = "Học bổng Khuyến khích học tập HK I";
    public string ClubsAndTalents { get; set; } = "CLB Tin học trẻ, Đội tuyển Toán 11";
    public string EmergencyContactName { get; set; } = "Nguyễn Văn Hùng (Cha)";
    public string EmergencyContactPhone { get; set; } = "0912 345 678";
    public string PreviousSchool { get; set; } = "Trường THCS Nguyễn Trãi – Q. Thanh Xuân";
    public string AdmissionScore { get; set; } = "42,75 / 50 điểm (Tuyển thẳng / Lớp chọn)";

    // Academic specifics
    public DateTime? AdmissionDate { get; set; } = new DateTime(2023, 9, 5);
    public string ClassRoom { get; set; } = "Phòng A203 - Tầng 2 Dãy A";
    public string Combination { get; set; } = "Khoa học Tự nhiên (Toán, Vật lý, Hóa học, Sinh học)";
    public string StudentRole { get; set; } = "Lớp phó Học tập";

    // Sub-collections
    public List<StudentGuardianDto> Guardians { get; set; } = new();
    public List<AcademicHistoryItemDto> AcademicHistory { get; set; } = new();
    public List<ProfileUpdateRequestDto> UpdateRequests { get; set; } = new();
    public List<StudentAwardDto> Awards { get; set; } = new();
    public List<StudentDocumentDto> Documents { get; set; } = new();
    public StudentAccountSecurityDto AccountSecurity { get; set; } = new();
}

public class StudentGuardianDto
{
    public string Relationship { get; set; } = string.Empty; // Cha, Mẹ, Người giám hộ
    public string FullName { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string? Email { get; set; }
    public string? Address { get; set; }
    public string? Occupation { get; set; }
    public bool IsPrimaryContact { get; set; }
}

public class AcademicHistoryItemDto
{
    public string AcademicYear { get; set; } = string.Empty;
    public string ClassName { get; set; } = string.Empty;
    public string SchoolName { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty; // Hoàn thành, Đang học
    public double? Gpa { get; set; }
    public string? AcademicRank { get; set; }
    public string? ConductRank { get; set; }
    public string? Notes { get; set; }
}

public class ProfileUpdateRequestDto
{
    public int OrderNo { get; set; }
    public string RequestContent { get; set; } = string.Empty;
    public string SubmittedAt { get; set; } = string.Empty;
    public string Status { get; set; } = "pending"; // approved, pending, rejected
    public string StatusTextVi { get; set; } = "Đang xử lý";
    public string? ReviewedBy { get; set; }
    public string? Note { get; set; }
}

public class CreateProfileUpdateRequestInput
{
    public string RequestCategory { get; set; } = "contact"; // contact, identity, personal, parent
    public string RequestContent { get; set; } = string.Empty;
    public string Reason { get; set; } = string.Empty;
}

public class ChangePasswordRequest
{
    public string CurrentPassword { get; set; } = string.Empty;
    public string NewPassword { get; set; } = string.Empty;
}

public class VerifyProfilePasswordInput
{
    public string Password { get; set; } = string.Empty;
}

public class UpdateStudentContactDto
{
    public string? Phone { get; set; }
    public string? ContactAddress { get; set; }
    public string? StudentEmail { get; set; }
}

public class StudentAwardDto
{
    public string Title { get; set; } = string.Empty;
    public string AcademicYear { get; set; } = string.Empty;
    public string Issuer { get; set; } = string.Empty;
    public string Type { get; set; } = "award"; // award, commendation
    public string DateAchieved { get; set; } = string.Empty;
}

public class StudentDocumentDto
{
    public string DocumentName { get; set; } = string.Empty;
    public string DocumentType { get; set; } = string.Empty;
    public string VerifiedDate { get; set; } = string.Empty;
    public string Status { get; set; } = "verified"; // verified, pending
    public string FileSize { get; set; } = string.Empty;
    public string FileUrl { get; set; } = string.Empty;
}

public class StudentAccountSecurityDto
{
    public string Username { get; set; } = "hs230145";
    public string LoginEmail { get; set; } = "minhanh.hs230145@nguyentrai.edu.vn";
    public bool GoogleLinked { get; set; } = true;
    public string GoogleEmail { get; set; } = "minhanh.hs230145@nguyentrai.edu.vn";
    public bool IsVerified { get; set; } = true;
    public string LastLogin { get; set; } = "Hôm nay - 07:42 (trên trình duyệt Chrome, Windows)";
    public string CurrentDevice { get; set; } = "Chrome 122 • Windows 11 (IP: 14.161.42.10)";
}

public class TimetableTestInfoDto
{
    public string TestType { get; set; } = "test_15m";
    public string TestName { get; set; } = string.Empty;
    public int DurationMinutes { get; set; } = 15;
    public string Format { get; set; } = "trac_nghiem";
    public string Scope { get; set; } = string.Empty;
    public string? MaterialsNeeded { get; set; }
}

public class TimetableMaterialDto
{
    public string Id { get; set; } = Guid.NewGuid().ToString();
    public string Title { get; set; } = string.Empty;
    public string Type { get; set; } = "pdf"; // pdf, slide, doc, video, link
    public string FileUrl { get; set; } = string.Empty;
    public string? FileSize { get; set; }
    public string? UploadedAt { get; set; }
}

public class TimetableHomeworkDto
{
    public string Id { get; set; } = Guid.NewGuid().ToString();
    public string Title { get; set; } = string.Empty;
    public string? Description { get; set; }
    public string DueDate { get; set; } = string.Empty;
    public string? DueTime { get; set; }
    public string Status { get; set; } = "pending"; // pending, submitted, graded
    public bool IsSubmitted { get; set; }
    public string SubmissionType { get; set; } = "online"; // online, in_class
    public string SubmissionMethod { get; set; } = "all"; // file, text, link, all, in_class
    public string? AttachmentUrl { get; set; }
    public string? SubmittedAt { get; set; }
    public string? SubmissionText { get; set; }
    public string? SubmissionFileName { get; set; }
    public string? SubmissionFileSize { get; set; }
    public string? SubmissionFileUrl { get; set; }
    public string? SubmissionLinkUrl { get; set; }
    public string? StudentNote { get; set; }
    public double? Grade { get; set; }
    public string? TeacherFeedback { get; set; }
}

public class SubmitHomeworkInput
{
    public string HomeworkId { get; set; } = string.Empty;
    public string SubmissionType { get; set; } = "file"; // file, text, link
    public string? TextContent { get; set; }
    public string? FileName { get; set; }
    public string? FileSize { get; set; }
    public string? FileUrl { get; set; }
    public string? LinkUrl { get; set; }
    public string? StudentNote { get; set; }
}

public class TimetableItemDto
{
    public int PeriodNo { get; set; }
    public string PeriodName { get; set; } = string.Empty;
    public string StartTime { get; set; } = string.Empty;
    public string EndTime { get; set; } = string.Empty;
    public string SubjectName { get; set; } = string.Empty;
    public string SubjectCode { get; set; } = string.Empty;
    public string TeacherName { get; set; } = string.Empty;
    public string? TeacherPhone { get; set; }
    public string? TeacherEmail { get; set; }
    public string RoomName { get; set; } = string.Empty;
    public bool IsRoomChanged { get; set; }
    public string? DefaultRoomName { get; set; }
    public int Weekday { get; set; } // 2 = Thứ 2, 7 = Thứ 7, 8 = Chủ Nhật
    public bool IsSubstitute { get; set; }
    public string? SubstituteTeacherName { get; set; }
    public string? Note { get; set; }
    public string? TeacherInstructions { get; set; }
    public string Session { get; set; } = "morning"; // morning, afternoon
    public string? LessonType { get; set; }
    public TimetableTestInfoDto? TestInfo { get; set; }
    public bool IsHolidayOrEvent { get; set; }
    public string? EventTitle { get; set; }
    public List<TimetableMaterialDto> Materials { get; set; } = new();
    public List<TimetableHomeworkDto> HomeworkList { get; set; } = new();
}

public class StudentLeaveRequestDto
{
    public string Id { get; set; } = Guid.NewGuid().ToString();
    public string StudentId { get; set; } = string.Empty;
    public string StudentName { get; set; } = "Nguyễn Minh Anh";
    public string ClassName { get; set; } = "11A1";
    public string Reason { get; set; } = string.Empty;
    public string ReasonCategory { get; set; } = "medical"; // medical, family, official, other
    public string Date { get; set; } = string.Empty;
    public string? PeriodRange { get; set; } // "Tiết 2 (07:50 - 08:35)" hoặc "Cả buổi sáng"
    public string? SubjectName { get; set; }
    public string? TeacherName { get; set; }
    public string? ParentPhone { get; set; }
    public string? Note { get; set; }
    public string Status { get; set; } = "pending"; // pending, approved, rejected
    public string StatusTextVi { get; set; } = "Chờ GVCN duyệt";
    public string CreatedAt { get; set; } = DateTime.Now.ToString("dd/MM/yyyy HH:mm");
}

public class CreateStudentLeaveRequestInput
{
    public string Reason { get; set; } = string.Empty;
    public string ReasonCategory { get; set; } = "medical";
    public string Date { get; set; } = string.Empty;
    public string? PeriodRange { get; set; }
    public string? SubjectName { get; set; }
    public string? TeacherName { get; set; }
    public string? ParentPhone { get; set; }
    public string? Note { get; set; }
}

public class StudentAttendanceDisputeDto
{
    public string Id { get; set; } = Guid.NewGuid().ToString();
    public string StudentId { get; set; } = string.Empty;
    public string AttendanceDate { get; set; } = string.Empty;
    public string PeriodRange { get; set; } = string.Empty;
    public string? SubjectList { get; set; }
    public string RecordedStatus { get; set; } = string.Empty;
    public string DisputeType { get; set; } = "marked_wrong";
    public string Reason { get; set; } = string.Empty;
    public string ContactPhone { get; set; } = string.Empty;
    public string Status { get; set; } = "pending"; // pending, approved, rejected
    public string StatusTextVi { get; set; } = "Chờ GVCN xét duyệt";
    public string? ResolutionNote { get; set; }
    public string CreatedAt { get; set; } = DateTime.Now.ToString("dd/MM/yyyy HH:mm");
}

public class CreateAttendanceDisputeInput
{
    public string AttendanceDate { get; set; } = string.Empty;
    public string PeriodRange { get; set; } = string.Empty;
    public string? SubjectList { get; set; }
    public string RecordedStatus { get; set; } = string.Empty;
    public string DisputeType { get; set; } = "marked_wrong";
    public string Reason { get; set; } = string.Empty;
    public string ContactPhone { get; set; } = string.Empty;
}

public class UpdateLeaveRequestStatusInput
{
    public bool Approve { get; set; }
    public string? Note { get; set; }
}

public class ResolveAttendanceDisputeInput
{
    public bool Approve { get; set; }
    public string? ResolutionNote { get; set; }
}

public class TimetableChangeNotificationDto
{
    public string Id { get; set; } = Guid.NewGuid().ToString();
    public string Title { get; set; } = string.Empty;
    public string Type { get; set; } = "substitute"; // substitute, room_change
    public string BadgeText { get; set; } = "Dạy thay";
    public string Description { get; set; } = string.Empty;
    public string Detail { get; set; } = string.Empty;
    public string EffectiveDate { get; set; } = string.Empty;
}

public class AttendanceSummaryDto
{
    public int TotalSessions { get; set; } = 48;
    public int PresentCount { get; set; } = 45;
    public int ExcusedAbsenceCount { get; set; } = 1;
    public int UnexcusedAbsenceCount { get; set; } = 0;
    public int LateCount { get; set; } = 2;
    public double AttendanceRate { get; set; } = 98.2;
    public string RateDelta { get; set; } = "+1.2%";
    public string Month { get; set; } = "Tháng 1/2026";
    public string AcademicYear { get; set; } = "2025 – 2026";
    public string LastUpdated { get; set; } = "09/01/2026 14:30";
    public List<AttendanceRecordItemDto> History { get; set; } = new();
    public List<AttendanceDailyDetailDto> DailyDetails { get; set; } = new();
    public List<AttendanceMonthlyTrendDto> MonthlyTrends { get; set; } = new();
    public List<AttendanceWeeklyBreakdownDto> WeeklyBreakdowns { get; set; } = new();
    public TermSummaryDto SemesterSummary { get; set; } = new();
}

public class TermSummaryDto
{
    public int TotalSessions { get; set; } = 72;
    public int PresentCount { get; set; } = 69;
    public double PresentRate { get; set; } = 95.8;
    public int LateCount { get; set; } = 2;
    public double LateRate { get; set; } = 2.8;
    public int AbsentCount { get; set; } = 1;
    public double AbsentRate { get; set; } = 1.4;
}

public class AttendanceDailyDetailDto
{
    public string DateFormatted { get; set; } = string.Empty;
    public string DayOfWeek { get; set; } = string.Empty;
    public string PeriodRange { get; set; } = "Tiết 1 – 5";
    public string SubjectList { get; set; } = string.Empty;
    public string Status { get; set; } = "present"; // present, late, excused, unexcused
    public string StatusTextVi { get; set; } = "Có mặt";
    public string? Note { get; set; } = "-";
}

public class AttendanceMonthlyTrendDto
{
    public string MonthName { get; set; } = string.Empty;
    public double PresentRate { get; set; }
    public double LateRate { get; set; }
    public double AbsentRate { get; set; }
}

public class AttendanceWeeklyBreakdownDto
{
    public string WeekName { get; set; } = string.Empty;
    public int TotalSessions { get; set; } = 5;
    public int PresentCount { get; set; } = 5;
    public int LateCount { get; set; } = 0;
    public int AbsentCount { get; set; } = 0;
    public double Rate { get; set; } = 100;
}

public class AttendanceRecordItemDto
{
    public Guid Id { get; set; }
    public DateTime Date { get; set; }
    public string SessionName { get; set; } = string.Empty;
    public string SubjectName { get; set; } = string.Empty;
    public string Status { get; set; } = "present"; // present, excused, unexcused, late
    public string StatusTextVi { get; set; } = "Có mặt";
    public string? Note { get; set; }
}

public class ExamItemDto
{
    public Guid Id { get; set; }
    public int Stt { get; set; }
    public string SubjectName { get; set; } = string.Empty;
    public string SubjectCode { get; set; } = string.Empty;
    public string ExamTitle { get; set; } = string.Empty;
    public string ExamType { get; set; } = "Cuối kỳ"; // Giữa kỳ, Cuối kỳ, Đánh giá
    public string ExamDateFormatted { get; set; } = string.Empty;
    public string DurationFormatted { get; set; } = "45 phút";
    public DateTime StartsAt { get; set; }
    public DateTime EndsAt { get; set; }
    public string RoomName { get; set; } = string.Empty;
    public int DurationMinutes { get; set; }
    public string ExamFormat { get; set; } = "Tự luận & Trắc nghiệm";
    public string Status { get; set; } = "scheduled"; // completed, upcoming, pending
    public string StatusTextVi { get; set; } = "Chưa diễn ra";
    public string Semester { get; set; } = "Học kỳ I";
    public string AcademicYear { get; set; } = "2025 – 2026";
    public string Invigilator { get; set; } = string.Empty;
    public string Invigilator1 { get; set; } = string.Empty;
    public string Invigilator2 { get; set; } = string.Empty;
    public string StudentIdNumber { get; set; } = "230145"; // SBD
    public int SeatNumber { get; set; } = 12;
    public int TotalSeats { get; set; } = 24;
    public string RoomLocation { get; set; } = "Tầng 2, Dãy nhà A";
    public string GateOpenTime { get; set; } = "07:15";
    public string StartExamTime { get; set; } = "07:30";
    public string ExamShift { get; set; } = "Ca 1 (Buổi sáng)";
    public string AllowedMaterials { get; set; } = string.Empty;
    public List<string> AllowedMaterialsList { get; set; } = new();
    public List<string> ProhibitedMaterialsList { get; set; } = new();
    public string ExamNotice { get; set; } = string.Empty;
}

public class ExamChecklistItemDto
{
    public string Id { get; set; } = Guid.NewGuid().ToString();
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public bool IsMandatory { get; set; } = true;
    public string Category { get; set; } = "dung_cu"; // dung_cu, giay_to, thoi_gian
}

public class ExamRegulationsDto
{
    public string Title { get; set; } = "Quy chế & Lưu ý phòng thi THPT";
    public string CircularRef { get; set; } = "Quy chế thi theo chuẩn Bộ Giáo dục & Đào tạo";
    public List<string> GeneralRules { get; set; } = new();
    public List<string> ApprovedCalculators { get; set; } = new();
    public List<string> ProhibitedItems { get; set; } = new();
    public List<ExamChecklistItemDto> Checklist { get; set; } = new();
}

public class ExamScheduleSummaryDto
{
    public string Semester { get; set; } = "Học kỳ I";
    public string AcademicYear { get; set; } = "2025 – 2026";
    public string CurrentExamPeriod { get; set; } = "Kiểm tra cuối kỳ I";
    public int TotalExams { get; set; } = 10;
    public int CompletedExams { get; set; } = 4;
    public int UpcomingExams { get; set; } = 3;
    public int RemainingExams { get; set; } = 3;
    public List<ExamItemDto> Exams { get; set; } = new();
    public ExamItemDto? NextExam { get; set; }
    public List<ExamItemDto> UpcomingList { get; set; } = new();
}

public class AnnouncementTableRowDto
{
    public string Col1 { get; set; } = string.Empty;
    public string Col2 { get; set; } = string.Empty;
    public string Col3 { get; set; } = string.Empty;
    public string Col4 { get; set; } = string.Empty;
}

public class AnnouncementAttachmentDto
{
    public string FileName { get; set; } = string.Empty;
    public string FileSize { get; set; } = "1.2 MB";
    public string FileType { get; set; } = "pdf";
    public string FileUrl { get; set; } = string.Empty;
}

public class AnnouncementItemDto
{
    public Guid Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Body { get; set; } = string.Empty;
    public string Audience { get; set; } = "school"; // school, class, department
    public DateTime PublishedAt { get; set; }
    public string PublishedDateFormatted { get; set; } = string.Empty;
    public string PublishedTimeFormatted { get; set; } = string.Empty;
    public string AuthorName { get; set; } = string.Empty;
    public bool IsImportant { get; set; }
    public bool IsRead { get; set; }
    public bool IsBookmarked { get; set; }
    public int ViewsCount { get; set; } = 112;
    public string Category { get; set; } = "all"; // all, important, study, exam, activity, union, other
    public string CategoryNameVi { get; set; } = "Chung";
    public string Scope { get; set; } = "school"; // school, grade, class
    public string ScopeNameVi { get; set; } = "Toàn trường";
    public string Urgency { get; set; } = "normal"; // urgent, important, normal
    public bool RequiresAcknowledgement { get; set; }
    public bool IsAcknowledged { get; set; }
    public DateTime? AcknowledgedAt { get; set; }
    public bool HasRsvp { get; set; }
    public bool IsRsvpSubmitted { get; set; }
    public AnnouncementRsvpDataDto? RsvpData { get; set; }
    public string Salutation { get; set; } = string.Empty;
    public string Intro { get; set; } = string.Empty;
    public List<AnnouncementTableRowDto> TableRows { get; set; } = new();
    public List<string> Notes { get; set; } = new();
    public List<AnnouncementAttachmentDto> Attachments { get; set; } = new();
}

public class AnnouncementRsvpDataDto
{
    public string ActivityName { get; set; } = string.Empty;
    public string ParticipationType { get; set; } = "individual";
    public string? ContactPhone { get; set; }
    public string? Notes { get; set; }
    public string SubmittedAt { get; set; } = string.Empty;
}

public class AnnouncementRsvpInput
{
    public string ActivityName { get; set; } = string.Empty;
    public string ParticipationType { get; set; } = "individual";
    public string? ContactPhone { get; set; }
    public string? Notes { get; set; }
}

public class StudentNotificationPreferencesDto
{
    public bool InAppPopupEnabled { get; set; } = true;
    public bool InAppSoundEnabled { get; set; } = true;
    public bool EmailNotificationEnabled { get; set; } = true;
    public string EmailDigestFrequency { get; set; } = "instant_urgent"; // instant_urgent, daily, weekly, off
    public bool SmsNotificationEnabled { get; set; } = false;
    public bool ZaloNotificationEnabled { get; set; } = true;
    public bool SubscribeExams { get; set; } = true;
    public bool SubscribeGrades { get; set; } = true;
    public bool SubscribeAttendance { get; set; } = true;
    public bool SubscribeFees { get; set; } = true;
    public bool SubscribeActivities { get; set; } = true;
    public bool QuietHoursEnabled { get; set; } = true;
    public string QuietHoursStart { get; set; } = "22:00";
    public string QuietHoursEnd { get; set; } = "06:00";
}

public class UpdateNotificationPreferencesInput
{
    public bool InAppPopupEnabled { get; set; } = true;
    public bool InAppSoundEnabled { get; set; } = true;
    public bool EmailNotificationEnabled { get; set; } = true;
    public string EmailDigestFrequency { get; set; } = "instant_urgent";
    public bool SmsNotificationEnabled { get; set; } = false;
    public bool ZaloNotificationEnabled { get; set; } = true;
    public bool SubscribeExams { get; set; } = true;
    public bool SubscribeGrades { get; set; } = true;
    public bool SubscribeAttendance { get; set; } = true;
    public bool SubscribeFees { get; set; } = true;
    public bool SubscribeActivities { get; set; } = true;
    public bool QuietHoursEnabled { get; set; } = true;
    public string QuietHoursStart { get; set; } = "22:00";
    public string QuietHoursEnd { get; set; } = "06:00";
}

public class AnnouncementInquiryDto
{
    public Guid Id { get; set; }
    public string AnnouncementId { get; set; } = string.Empty;
    public string StudentName { get; set; } = string.Empty;
    public string StudentClass { get; set; } = string.Empty;
    public string Question { get; set; } = string.Empty;
    public bool IsAnonymous { get; set; }
    public string AskedAt { get; set; } = string.Empty;
    public string? Answer { get; set; }
    public string? AnsweredBy { get; set; }
    public string? AnsweredAt { get; set; }
}

public class CreateAnnouncementInquiryInput
{
    public string Question { get; set; } = string.Empty;
    public bool IsAnonymous { get; set; }
}

public class SubjectGradeDto
{
    public int Stt { get; set; }
    public string SubjectName { get; set; } = string.Empty;
    public string SubjectCode { get; set; } = string.Empty;
    public string DdgTx1 { get; set; } = string.Empty;
    public string DdgTx2 { get; set; } = string.Empty;
    public string DdgTx3 { get; set; } = string.Empty;
    public string DdgGk { get; set; } = string.Empty;
    public string DdgCk { get; set; } = string.Empty;
    public string DiemTb { get; set; } = string.Empty;
    public double? ScoreNumeric { get; set; }
    public string Evaluation { get; set; } = "Giỏi";
    public string EvaluationBadge { get; set; } = "gioi"; // gioi, xuat_sac, dat
    public List<double> OralScores { get; set; } = new();       // Điểm miệng (hệ số 1)
    public List<double> QuizScores { get; set; } = new();       // Kiểm tra 15 phút (hệ số 1)
    public List<double> MidtermScores { get; set; } = new();    // Kiểm tra giữa kỳ (hệ số 2)
    public List<double> FinalScores { get; set; } = new();      // Kiểm tra cuối kỳ (hệ số 3)
    public double? AverageScore { get; set; }
    public string? TeacherFeedback { get; set; }
}

public class GpaHistoryItemDto
{
    public string TermName { get; set; } = string.Empty;
    public double Gpa { get; set; }
}

public class YearSubjectGradeDto
{
    public int Stt { get; set; }
    public string SubjectName { get; set; } = string.Empty;
    public string SubjectCode { get; set; } = string.Empty;
    public string Semester1Gpa { get; set; } = string.Empty;
    public string Semester2Gpa { get; set; } = string.Empty;
    public string YearGpa { get; set; } = string.Empty;
    public double? Semester1Numeric { get; set; }
    public double? Semester2Numeric { get; set; }
    public double? YearNumeric { get; set; }
    public string Trend { get; set; } = "stable"; // up, down, stable
    public string TrendDiff { get; set; } = "0,0";
    public string Evaluation { get; set; } = "Giỏi";
    public string EvaluationBadge { get; set; } = "gioi"; // gioi, xuat_sac, dat
}

public class YearAcademicSummaryDto
{
    public string AcademicYear { get; set; } = "2025 – 2026";
    public string ClassName { get; set; } = "11A1";
    public string GradeLevel { get; set; } = "Lớp 11";
    public string HomeroomTeacher { get; set; } = "Cô Phạm Minh Thư";
    public double OverallYearGpa { get; set; } = 8.7;
    public double Semester1Gpa { get; set; } = 8.6;
    public double Semester2Gpa { get; set; } = 8.8;
    public string ClassRank { get; set; } = "2 / 42";
    public string GradeRank { get; set; } = "15 / 320";
    public string AcademicRank { get; set; } = "Giỏi";
    public string ConductRank { get; set; } = "Tốt";
    public string TitleAward { get; set; } = "Học sinh Giỏi cấp Trường";
    public string PromotionStatus { get; set; } = "Được lên lớp thẳng";
    public int TotalSubjects { get; set; } = 10;
    public string PassRate { get; set; } = "100%";
    public string TeacherFeedback { get; set; } = "Học sinh có ý thức tự giác cao, tư duy logic tốt và luôn tích cực tham gia xây dựng bài. Hoàn thành xuất sắc nhiệm vụ Lớp phó học tập.";
    public List<YearSubjectGradeDto> Subjects { get; set; } = new();
}

public class ProgressionRecordDto
{
    public string AcademicYear { get; set; } = string.Empty;
    public string Grade { get; set; } = string.Empty;
    public string ClassName { get; set; } = string.Empty;
    public string SchoolName { get; set; } = string.Empty;
    public double? Semester1Gpa { get; set; }
    public double? Semester2Gpa { get; set; }
    public double YearGpa { get; set; }
    public string AcademicRank { get; set; } = "Giỏi";
    public string ConductRank { get; set; } = "Tốt";
    public string ClassRank { get; set; } = string.Empty;
    public string AwardTitle { get; set; } = string.Empty;
    public string HomeroomTeacher { get; set; } = string.Empty;
    public string TeacherComment { get; set; } = string.Empty;
    public string Status { get; set; } = "completed"; // completed, in_progress
}

public class StudentAcademicSummaryDto
{
    public string AcademicYear { get; set; } = "2025 – 2026";
    public string Semester { get; set; } = "Học kỳ I";
    public string ClassName { get; set; } = "11A1";
    public string GradeLevel { get; set; } = "Lớp 11";
    public string HomeroomTeacher { get; set; } = "Cô Phạm Minh Thư";
    public double? OverallGpa { get; set; } = 8.6;
    public string ClassRank { get; set; } = "3 / 42";
    public string GradeRank { get; set; } = "18 / 320";
    public int TotalSubjects { get; set; } = 10;
    public string PassRate { get; set; } = "100%";
    public string AcademicRank { get; set; } = "Giỏi"; // Xuất sắc / Giỏi / Khá / Đạt / Chưa đạt
    public string ConductRank { get; set; } = "Tốt";
    public bool IsPublished { get; set; } = true;
    public List<SubjectGradeDto> Subjects { get; set; } = new();
    public List<GpaHistoryItemDto> GpaHistory { get; set; } = new();
    public YearAcademicSummaryDto? YearSummary { get; set; }
    public List<ProgressionRecordDto> ProgressionHistory { get; set; } = new();
}

public class StudentFeeItemDto
{
    public Guid Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Category { get; set; } = "service"; // insurance, service, activity, tuition
    public string AcademicYear { get; set; } = string.Empty;
    public string Semester { get; set; } = string.Empty;
    public decimal Amount { get; set; }
    public decimal Discount { get; set; }
    public string? DiscountReason { get; set; }
    public decimal FinalAmount { get; set; }
    public decimal PaidAmount { get; set; }
    public decimal RemainingAmount { get; set; }
    public string AmountFormatted { get; set; } = string.Empty;
    public DateTime? DueDate { get; set; }
    public string DueDateFormatted { get; set; } = string.Empty;
    public string Status { get; set; } = "unpaid"; // paid, partially_paid, unpaid, pending, overdue
    public string StatusTextVi { get; set; } = "Chưa thanh toán";
    public string? ReceiptCode { get; set; }
    public DateTime? PaidAt { get; set; }
    public string? PaidAtFormatted { get; set; }
    public string? Description { get; set; }
}

public class StudentFeeSummaryDto
{
    public string AcademicYear { get; set; } = "2025 – 2026";
    public string Semester { get; set; } = "Học kỳ I";
    public decimal TotalPayable { get; set; }
    public decimal TotalPaid { get; set; }
    public decimal RemainingBalance { get; set; }
    public string TotalPayableFormatted { get; set; } = string.Empty;
    public string TotalPaidFormatted { get; set; } = string.Empty;
    public string RemainingBalanceFormatted { get; set; } = string.Empty;
    public List<StudentFeeItemDto> FeeItems { get; set; } = new();
}

public class ElectronicReceiptDto
{
    public Guid Id { get; set; }
    public string ReceiptCode { get; set; } = string.Empty;
    public string FormNumber { get; set; } = "01GTTT0/001";
    public string SerialNumber { get; set; } = "SOMS/25E";
    public string StudentName { get; set; } = string.Empty;
    public string StudentCode { get; set; } = string.Empty;
    public string ClassName { get; set; } = string.Empty;
    public string SchoolName { get; set; } = "Trường THPT Chuyên “Học Lại”";
    public string SchoolTaxCode { get; set; } = "010048293";
    public string FeeTitle { get; set; } = string.Empty;
    public decimal TotalAmount { get; set; }
    public string TotalAmountFormatted { get; set; } = string.Empty;
    public string TotalAmountInWords { get; set; } = string.Empty;
    public string PaymentMethod { get; set; } = "Chuyển khoản VietQR Napas 24/7";
    public DateTime IssuedAt { get; set; }
    public string IssuedAtFormatted { get; set; } = string.Empty;
    public bool IsDigitallySigned { get; set; } = true;
    public string SignerName { get; set; } = "Phòng Kế toán – Trường THPT Chuyên “Học Lại”";
    public string? VerificationQrUrl { get; set; }
    public string? PdfUrl { get; set; }
}

public class CreatePaymentRequestDto
{
    public List<Guid> FeeIds { get; set; } = new();
    public string PaymentMethod { get; set; } = "vietqr";
}

public class CreatePaymentResponseDto
{
    public Guid TransactionId { get; set; }
    public string TransactionCode { get; set; } = string.Empty;
    public long OrderCode { get; set; }
    public decimal Amount { get; set; }
    public string AmountFormatted { get; set; } = string.Empty;
    public string BankName { get; set; } = "Vietcombank";
    public string BankBin { get; set; } = "970436";
    public string BankAccount { get; set; } = "1029384756";
    public string AccountName { get; set; } = "TRUONG THPT CHUYEN HOC LAI - QUY THU HOC PHI";
    public string TransferContent { get; set; } = string.Empty;
    public string QrCodeUrl { get; set; } = string.Empty;
    public string QrCardUrl { get; set; } = string.Empty;
    public string? CheckoutUrl { get; set; }
    public string Provider { get; set; } = "vietqr";
    public List<string> FeeTitles { get; set; } = new();
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime ExpiresAt { get; set; } = DateTime.UtcNow.AddMinutes(15);
}

public class PaymentStatusResponseDto
{
    public Guid TransactionId { get; set; }
    public string TransactionCode { get; set; } = string.Empty;
    public long OrderCode { get; set; }
    public string Status { get; set; } = "pending"; // pending, completed, failed
    public string StatusTextVi { get; set; } = "Chờ thanh toán";
    public decimal Amount { get; set; }
    public string? ReceiptCode { get; set; }
    public DateTime? PaidAt { get; set; }
    public string? PaidAtFormatted { get; set; }
}

public class PaymentWebhookDto
{
    public long OrderCode { get; set; }
    public decimal Amount { get; set; }
    public string? Description { get; set; }
    public string? Reference { get; set; }
    public string? TransactionDateTime { get; set; }
    public string? Signature { get; set; }
}

public class StudentFeeExemptionRequestDto
{
    public Guid Id { get; set; }
    public Guid StudentId { get; set; }
    public string StudentName { get; set; } = string.Empty;
    public string StudentCode { get; set; } = string.Empty;
    public string ClassName { get; set; } = string.Empty;
    public string AcademicYear { get; set; } = "2025 – 2026";
    public string Semester { get; set; } = "Học kỳ I";
    public string CategoryCode { get; set; } = "HOC_PHI";
    public string PolicyType { get; set; } = "mien_100";
    public string PolicyTypeName { get; set; } = string.Empty;
    public decimal DiscountPercentage { get; set; } = 100;
    public string Reason { get; set; } = string.Empty;
    public string? AttachmentUrl { get; set; }
    public string? AttachmentFileName { get; set; }
    public string Status { get; set; } = "pending"; // pending, approved, rejected
    public string StatusTextVi { get; set; } = "Chờ phòng Kế toán duyệt";
    public string? ReviewedBy { get; set; }
    public DateTime? ReviewedAt { get; set; }
    public string? ReviewedAtFormatted { get; set; }
    public string? ReviewNotes { get; set; }
    public decimal ApprovedDiscountAmount { get; set; }
    public string ApprovedDiscountAmountFormatted { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
    public string CreatedAtFormatted { get; set; } = string.Empty;
}

public class CreateFeeExemptionRequestInput
{
    public string AcademicYear { get; set; } = "2025 – 2026";
    public string Semester { get; set; } = "Học kỳ I";
    public string CategoryCode { get; set; } = "HOC_PHI";
    public string PolicyType { get; set; } = "mien_100";
    public string PolicyTypeName { get; set; } = "Miễn 100% học phí (Con liệt sĩ, con thương binh nặng, khuyết tật)";
    public decimal DiscountPercentage { get; set; } = 100;
    public string Reason { get; set; } = string.Empty;
    public string? AttachmentFileName { get; set; }
    public string? AttachmentUrl { get; set; }
}

public class ReviewFeeExemptionRequestInput
{
    public bool Approve { get; set; }
    public string? ReviewerName { get; set; }
    public string? ReviewNotes { get; set; }
    public decimal? CustomDiscountAmount { get; set; }
}

public class SupportRequestMessageDto
{
    public string Id { get; set; } = Guid.NewGuid().ToString();
    public string SenderRole { get; set; } = "student"; // student, staff
    public string SenderName { get; set; } = string.Empty;
    public string Message { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; } = DateTime.Now;
    public string? AttachmentFileName { get; set; }
}

public class SupportRequestTimelineStepDto
{
    public string StepKey { get; set; } = string.Empty;
    public string StepName { get; set; } = string.Empty;
    public string? Description { get; set; }
    public DateTime? Timestamp { get; set; }
    public bool IsCompleted { get; set; }
    public bool IsCurrent { get; set; }
}

public class SupportRequestRatingDto
{
    public int RatingScore { get; set; } = 5; // 1 - 5
    public List<string> Tags { get; set; } = new();
    public string? Feedback { get; set; }
    public DateTime RatedAt { get; set; } = DateTime.Now;
}

public class SupportRequestDto
{
    public Guid Id { get; set; }
    public string RequestCode { get; set; } = string.Empty;
    public string RequestType { get; set; } = string.Empty;
    public string RequestTypeTextVi { get; set; } = string.Empty;
    public string Subject { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Status { get; set; } = "pending"; // pending, processing, resolved, completed, rejected
    public string StatusTextVi { get; set; } = "Đang chờ xử lý";
    public string Department { get; set; } = "Phòng Giáo vụ";
    public string Priority { get; set; } = "normal";
    public DateTime CreatedAt { get; set; }
    public DateTime? DecidedAt { get; set; }
    public string? ResponseNote { get; set; }
    public string? AttachmentFileName { get; set; }
    public string? AssignedOfficerName { get; set; }
    public List<SupportRequestMessageDto> Messages { get; set; } = new();
    public List<SupportRequestTimelineStepDto> Timeline { get; set; } = new();
    public SupportRequestRatingDto? Rating { get; set; }
}

public class AddSupportRequestMessageInput
{
    public string Message { get; set; } = string.Empty;
    public string? AttachmentFileName { get; set; }
}

public class CloseSupportRequestInput
{
    public int RatingScore { get; set; } = 5;
    public List<string> Tags { get; set; } = new();
    public string? Feedback { get; set; }
}

public class ReopenSupportRequestInput
{
    public string Reason { get; set; } = string.Empty;
}

public class StudentAdministrativeServiceDto
{
    public string Id { get; set; } = string.Empty;
    public string Code { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public int ProcessingDays { get; set; } = 1;
    public string Icon { get; set; } = "file-text";
    public string Department { get; set; } = "Phòng Giáo vụ";
    public List<string> CommonPurposes { get; set; } = new();
    public bool AllowsElectronicDelivery { get; set; } = true;
}

public class StudentDocumentRequestDto
{
    public string Id { get; set; } = string.Empty;
    public string RequestCode { get; set; } = string.Empty;
    public string ServiceCode { get; set; } = string.Empty;
    public string ServiceTitle { get; set; } = string.Empty;
    public string StudentName { get; set; } = string.Empty;
    public string StudentCode { get; set; } = string.Empty;
    public string ClassName { get; set; } = string.Empty;
    public string Purpose { get; set; } = string.Empty;
    public int Quantity { get; set; } = 1;
    public string DeliveryMethod { get; set; } = "electronic"; // electronic, in_person
    public DateTime? AppointmentDate { get; set; }
    public string? AppointmentTimeSlot { get; set; }
    public string Status { get; set; } = "processing"; // processing, ready, completed
    public string StatusTextVi { get; set; } = "Đang xử lý";
    public string? DocumentNumber { get; set; }
    public string? DocumentPdfContent { get; set; }
    public string? RejectionReason { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? CompletedAt { get; set; }
}

public class CreateStudentDocumentRequestInput
{
    public string ServiceCode { get; set; } = string.Empty;
    public string Purpose { get; set; } = string.Empty;
    public int Quantity { get; set; } = 1;
    public string DeliveryMethod { get; set; } = "electronic";
    public string? AppointmentDate { get; set; }
    public string? AppointmentTimeSlot { get; set; }
    public string? Notes { get; set; }
    public string? AttachmentFileName { get; set; }
}

public class AdministrativeFormTemplateDto
{
    public string Id { get; set; } = string.Empty;
    public string Code { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string FileType { get; set; } = "PDF";
    public string FileSize { get; set; } = "145 KB";
    public string Category { get; set; } = "general";
    public string DownloadFileName { get; set; } = string.Empty;
}

// ==========================================
// Phase 3: AI Assistant & Knowledge Base DTOs
// ==========================================

public class AiChatHistoryItemDto
{
    public string Role { get; set; } = "user"; // "user" | "model"
    public string Text { get; set; } = string.Empty;
}

public class AiAssistantMessageInput
{
    public string Message { get; set; } = string.Empty;
    public string? ConversationId { get; set; }
    public string? Context { get; set; }
    public List<AiChatHistoryItemDto>? History { get; set; }
}

public class AiAssistantResponseDto
{
    public Guid? ConversationId { get; set; }
    public string? ConversationTitle { get; set; }
    public string Response { get; set; } = string.Empty;
    public List<string> SuggestedQuestions { get; set; } = new();
    public string? ActionLink { get; set; }
    public string? ActionText { get; set; }
    public string? Source { get; set; }
    public DateTime Timestamp { get; set; } = DateTime.Now;
}

public class AiConversationSummaryDto
{
    public Guid Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string LastMessagePreview { get; set; } = string.Empty;
    public int MessageCount { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}

public class AiChatMessageDto
{
    public Guid Id { get; set; }
    public string Sender { get; set; } = "user"; // "user" | "ai"
    public string Text { get; set; } = string.Empty;
    public string? ActionLink { get; set; }
    public string? ActionText { get; set; }
    public List<string> SuggestedQuestions { get; set; } = new();
    public string? Source { get; set; }
    public DateTime Timestamp { get; set; }
}

public class AiConversationDetailDto
{
    public Guid Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
    public List<AiChatMessageDto> Messages { get; set; } = new();
}

public class KnowledgeBaseArticleDto
{
    public string Id { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public string Category { get; set; } = "regulations"; // regulations, exams, fees, administrative, security
    public string CategoryVi { get; set; } = "Quy chế & Đào tạo";
    public string Summary { get; set; } = string.Empty;
    public string Content { get; set; } = string.Empty;
    public List<string> Tags { get; set; } = new();
    public int ReadTimeMinutes { get; set; } = 3;
    public DateTime UpdatedAt { get; set; } = DateTime.Now;
    public int HelpfulCount { get; set; } = 0;
    public int NotHelpfulCount { get; set; } = 0;
    public string? UserVoted { get; set; }
}

public class RateKnowledgeArticleInput
{
    public bool IsHelpful { get; set; } = true;
}

public class CreateSupportRequestDto
{
    public string RequestType { get; set; } = "academic";
    public string Subject { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string? Department { get; set; }
    public string? Priority { get; set; }
    public string? AttachmentFileName { get; set; }
}

public class StudentDashboardDto
{
    public StudentProfileDto Profile { get; set; } = new();
    public int TodayLessonsCount { get; set; }
    public double AttendanceRate { get; set; }
    public int UpcomingExamsCount { get; set; }
    public int UnreadAnnouncementsCount { get; set; }
    public List<TimetableItemDto> TodayTimetable { get; set; } = new();
    public List<ExamItemDto> UpcomingExams { get; set; } = new();
    public List<AnnouncementItemDto> RecentAnnouncements { get; set; } = new();
    public StudentAcademicSummaryDto AcademicSummary { get; set; } = new();
    public AttendanceSummaryDto AttendanceSummary { get; set; } = new();
    public StudentFeeItemDto? LatestFee { get; set; }
    public decimal TotalUnpaidFeeBalance { get; set; }
    public int UnpaidFeesCount { get; set; }
    public string CurrentSchoolWeek { get; set; } = "Tuần 11 – Học kỳ I";
    public int PendingHomeworkCount { get; set; }
}

public class StudentClassDto
{
    public Guid ClassId { get; set; }
    public string ClassName { get; set; } = string.Empty;
    public string GradeLevel { get; set; } = string.Empty;
    public string AcademicYear { get; set; } = string.Empty;
    public string HomeroomTeacherName { get; set; } = string.Empty;
    public string? HomeroomTeacherPhone { get; set; }
    public string? HomeroomTeacherEmail { get; set; }
    public int TotalStudents { get; set; }
    public string RoomName { get; set; } = string.Empty;
}

public class CalculateSubjectGradeInput
{
    public string? DdgTx1 { get; set; }
    public string? DdgTx2 { get; set; }
    public string? DdgTx3 { get; set; }
    public string? DdgGk { get; set; }
    public string? DdgCk { get; set; }
    public bool IsEvaluationOnly { get; set; }
}

public class CalculateSubjectGradeResultDto
{
    public double? AverageScore { get; set; }
    public string FormattedScore { get; set; } = string.Empty;
    public string Evaluation { get; set; } = string.Empty;
    public string EvaluationBadge { get; set; } = string.Empty;
}

public class UpdateStudentGradeScoreInput
{
    public string SubjectCode { get; set; } = string.Empty;
    public string AcademicYear { get; set; } = "2025 – 2026";
    public string Semester { get; set; } = "Học kỳ I";
    public string? DdgTx1 { get; set; }
    public string? DdgTx2 { get; set; }
    public string? DdgTx3 { get; set; }
    public string? DdgGk { get; set; }
    public string? DdgCk { get; set; }
}

public class StudentGradeDisputeDto
{
    public Guid Id { get; set; }
    public Guid StudentId { get; set; }
    public string StudentName { get; set; } = string.Empty;
    public string ClassName { get; set; } = string.Empty;
    public string SubjectCode { get; set; } = string.Empty;
    public string SubjectName { get; set; } = string.Empty;
    public string AcademicYear { get; set; } = string.Empty;
    public string Semester { get; set; } = string.Empty;
    public string GradeComponent { get; set; } = string.Empty;
    public string CurrentScore { get; set; } = string.Empty;
    public string? ExpectedScore { get; set; }
    public string Reason { get; set; } = string.Empty;
    public string? AttachmentUrl { get; set; }
    public string? AttachmentFileName { get; set; }
    public string Status { get; set; } = "pending";
    public string StatusTextVi { get; set; } = "Chờ GVBM xem xét";
    public string? ResolutionNote { get; set; }
    public string? NewScore { get; set; }
    public string CreatedAt { get; set; } = string.Empty;
    public string? ResolvedAt { get; set; }
}

public class CreateGradeDisputeInput
{
    public string SubjectCode { get; set; } = string.Empty;
    public string SubjectName { get; set; } = string.Empty;
    public string AcademicYear { get; set; } = "2025 – 2026";
    public string Semester { get; set; } = "Học kỳ I";
    public string GradeComponent { get; set; } = "Cuối kỳ";
    public string CurrentScore { get; set; } = string.Empty;
    public string? ExpectedScore { get; set; }
    public string Reason { get; set; } = string.Empty;
    public string? AttachmentUrl { get; set; }
    public string? AttachmentFileName { get; set; }
}

public class SimulateGradeItemInput
{
    public string SubjectCode { get; set; } = string.Empty;
    public string GradeComponent { get; set; } = "Cuối kỳ";
    public double SimulatedScore { get; set; }
}

public class SimulateGradesInput
{
    public string AcademicYear { get; set; } = "2025 – 2026";
    public string Semester { get; set; } = "Học kỳ I";
    public string TargetRank { get; set; } = "gioi"; // xuat_sac, gioi, kha
    public List<SimulateGradeItemInput> SimulatedScores { get; set; } = new();
}

public class SimulateSubjectResultDto
{
    public string SubjectCode { get; set; } = string.Empty;
    public string SubjectName { get; set; } = string.Empty;
    public double? CurrentAverage { get; set; }
    public double? SimulatedAverage { get; set; }
    public string AverageDifference { get; set; } = "0,0";
    public string CurrentEvaluation { get; set; } = string.Empty;
    public string SimulatedEvaluation { get; set; } = string.Empty;
}

public class SimulateGradesResultDto
{
    public double? CurrentGpa { get; set; }
    public double? SimulatedGpa { get; set; }
    public string GpaDifference { get; set; } = "0,0";
    public string CurrentRank { get; set; } = string.Empty;
    public string PredictedRank { get; set; } = string.Empty;
    public string TargetRank { get; set; } = string.Empty;
    public bool IsTargetAchieved { get; set; }
    public List<SimulateSubjectResultDto> SubjectResults { get; set; } = new();
    public List<string> Recommendations { get; set; } = new();
}

public class AcademicAlertDto
{
    public string Id { get; set; } = Guid.NewGuid().ToString();
    public string Type { get; set; } = "warning"; // warning, info, success, danger
    public string Title { get; set; } = string.Empty;
    public string Message { get; set; } = string.Empty;
    public string? SubjectCode { get; set; }
    public string? SubjectName { get; set; }
    public double? CurrentScore { get; set; }
    public string ActionSuggestion { get; set; } = string.Empty;
}

public class GradeUpdateLogDto
{
    public string Id { get; set; } = Guid.NewGuid().ToString();
    public string SubjectCode { get; set; } = string.Empty;
    public string SubjectName { get; set; } = string.Empty;
    public string GradeComponent { get; set; } = string.Empty;
    public string? OldScore { get; set; }
    public string NewScore { get; set; } = string.Empty;
    public string UpdatedBy { get; set; } = "Giáo viên bộ môn";
    public string UpdatedAtFormatted { get; set; } = string.Empty;
    public string? Note { get; set; }
}

public class StudentExamPostponementDto
{
    public Guid Id { get; set; }
    public Guid StudentId { get; set; }
    public string StudentName { get; set; } = string.Empty;
    public string ClassName { get; set; } = string.Empty;
    public string ExamTitle { get; set; } = string.Empty;
    public string SubjectCode { get; set; } = string.Empty;
    public string SubjectName { get; set; } = string.Empty;
    public string OriginalExamDate { get; set; } = string.Empty;
    public string ReasonCategory { get; set; } = "medical";
    public string Reason { get; set; } = string.Empty;
    public string? ParentPhone { get; set; }
    public string? AttachmentUrl { get; set; }
    public string? AttachmentFileName { get; set; }
    public string Status { get; set; } = "pending";
    public string StatusTextVi { get; set; } = "Chờ Hội đồng thi duyệt";
    public string? MakeupExamDate { get; set; }
    public string? MakeupRoomName { get; set; }
    public string? ReviewerNote { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? ReviewedAt { get; set; }
}

public class CreateExamPostponementInput
{
    public string SubjectCode { get; set; } = string.Empty;
    public string SubjectName { get; set; } = string.Empty;
    public string ExamTitle { get; set; } = "Kiểm tra cuối kỳ I";
    public string OriginalExamDate { get; set; } = string.Empty;
    public string ReasonCategory { get; set; } = "medical";
    public string Reason { get; set; } = string.Empty;
    public string? ParentPhone { get; set; }
    public string? AttachmentUrl { get; set; }
    public string? AttachmentFileName { get; set; }
}

public class ExamTopicStudyItemDto
{
    public string Id { get; set; } = string.Empty;
    public string TopicName { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public int WeightPercent { get; set; } = 25;
    public bool IsCompleted { get; set; }
    public string? Notes { get; set; }
}

public class SubjectExamStudyPlanDto
{
    public string SubjectCode { get; set; } = string.Empty;
    public string SubjectName { get; set; } = string.Empty;
    public string ExamType { get; set; } = "Cuối kỳ";
    public string ExamDateFormatted { get; set; } = string.Empty;
    public string ExamFormat { get; set; } = string.Empty;
    public int TotalTopics { get; set; }
    public int CompletedTopics { get; set; }
    public int ReadinessPercent { get; set; }
    public string SyllabusDownloadUrl { get; set; } = string.Empty;
    public List<ExamTopicStudyItemDto> Topics { get; set; } = new();
}
