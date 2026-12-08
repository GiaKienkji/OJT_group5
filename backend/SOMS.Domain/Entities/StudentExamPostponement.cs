namespace SOMS.Domain.Entities;

public class StudentExamPostponement
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid StudentId { get; set; }
    public string StudentName { get; set; } = "Nguyễn Minh Anh";
    public string ClassName { get; set; } = "11A1";
    public string ExamTitle { get; set; } = "Kiểm tra cuối kỳ I";
    public string SubjectCode { get; set; } = string.Empty;
    public string SubjectName { get; set; } = string.Empty;
    public string OriginalExamDate { get; set; } = string.Empty;
    public string ReasonCategory { get; set; } = "medical"; // medical, family, accident, other
    public string Reason { get; set; } = string.Empty;
    public string? ParentPhone { get; set; } = "0988 123 456";
    public string? AttachmentUrl { get; set; }
    public string? AttachmentFileName { get; set; }
    public string Status { get; set; } = "pending"; // pending, approved, rejected
    public string StatusTextVi { get; set; } = "Chờ Hội đồng thi duyệt";
    public string? MakeupExamDate { get; set; }
    public string? MakeupRoomName { get; set; }
    public string? ReviewerNote { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? ReviewedAt { get; set; }
}
