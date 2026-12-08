namespace SOMS.Domain.Entities;

public class StudentGradeDispute
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid StudentId { get; set; }
    public string StudentName { get; set; } = "Nguyễn Minh Anh";
    public string ClassName { get; set; } = "11A1";
    public string SubjectCode { get; set; } = string.Empty;
    public string SubjectName { get; set; } = string.Empty;
    public string AcademicYear { get; set; } = "2025 – 2026";
    public string Semester { get; set; } = "Học kỳ I";
    public string GradeComponent { get; set; } = "Cuối kỳ"; // Giữa kỳ, Cuối kỳ, TX1, TX2, TX3
    public string CurrentScore { get; set; } = string.Empty;
    public string? ExpectedScore { get; set; }
    public string Reason { get; set; } = string.Empty;
    public string? AttachmentUrl { get; set; }
    public string? AttachmentFileName { get; set; }
    public string Status { get; set; } = "pending"; // pending, in_review, approved, rejected
    public string StatusTextVi { get; set; } = "Chờ GVBM xem xét";
    public string? ResolutionNote { get; set; }
    public string? NewScore { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? ResolvedAt { get; set; }
}
